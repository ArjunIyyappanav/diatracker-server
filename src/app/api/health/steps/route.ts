import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { query } from '@/lib/db';
import {
  DailyStepEntry,
  WearableDeviceSummary,
  WearableStepStats,
  normalizeMemberKey,
} from '@/lib/wearable-types';

function emptyStats(): WearableStepStats {
  return {
    hasWearableData: false,
    assignedMemberKey: null,
    assignedMemberName: null,
    latestSteps: 0,
    latestSyncDate: null,
    latestSyncedAt: null,
    deviceSource: null,
    cumulativeSteps: 0,
    totalDaysTracked: 0,
    averageDailySteps: 0,
    last7DaysSteps: 0,
    last7DaysAverage: 0,
    totalExerciseMinutes: 0,
    avgHeartRateBpm: null,
    recentDays: [],
  };
}

function formatDateOnly(val: unknown): string {
  if (val instanceof Date) {
    return val.toISOString().split('T')[0];
  }
  const str = String(val || '');
  return str.includes('T') ? str.split('T')[0] : str.slice(0, 10);
}

/**
 * GET /api/health/steps
 * Session-authenticated endpoint for Dashboard & PDF reports.
 * Optional query params:
 *   - member: patient name (strictly matches member_key; returns hasWearableData=false if not linked)
 *   - device_id: filter stats to a specific synced device
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;
    const rawMember = request.nextUrl.searchParams.get('member');
    const memberFilterKey = rawMember ? normalizeMemberKey(rawMember) : null;
    const deviceIdFilter = request.nextUrl.searchParams.get('device_id')?.trim() || null;

    // 1. Fetch all wearable devices linked under this account with aggregate metrics
    const { rows: deviceRows } = await query(
      `SELECT
         w.device_id,
         w.device_label,
         w.member_key,
         w.member_name,
         COUNT(d.id)::int AS total_days_tracked,
         COALESCE(SUM(d.total_steps), 0)::bigint AS cumulative_steps,
         MAX(d.sync_date) AS latest_sync_date,
         MAX(d.synced_at) AS last_synced_at,
         (
           SELECT d2.total_steps
           FROM daily_health_summaries d2
           WHERE d2.user_id = w.user_id AND d2.device_id = w.device_id
           ORDER BY d2.sync_date DESC
           LIMIT 1
         ) AS latest_steps
       FROM wearable_member_links w
       LEFT JOIN daily_health_summaries d
         ON d.user_id = w.user_id AND d.device_id = w.device_id
       WHERE w.user_id = $1
       GROUP BY w.user_id, w.device_id, w.device_label, w.member_key, w.member_name, w.created_at
       ORDER BY MAX(d.synced_at) DESC NULLS LAST, w.created_at DESC`,
      [userId]
    );

    const devices: WearableDeviceSummary[] = deviceRows.map((row) => ({
      deviceId: row.device_id,
      deviceLabel: row.device_label || 'Health Connect Wearable',
      memberKey: row.member_key || '',
      memberName: row.member_name || '',
      totalDaysTracked: Number(row.total_days_tracked) || 0,
      cumulativeSteps: Number(row.cumulative_steps) || 0,
      latestSteps: Number(row.latest_steps) || 0,
      latestSyncDate: row.latest_sync_date ? formatDateOnly(row.latest_sync_date) : null,
      lastSyncedAt: row.last_synced_at ? new Date(row.last_synced_at).toISOString() : null,
    }));

    // 2. Build filtered query for daily summaries
    const whereClauses: string[] = ['user_id = $1'];
    const params: any[] = [userId];

    if (memberFilterKey !== null) {
      // Strict member filter: only match rows explicitly linked to this member
      if (!memberFilterKey) {
        return NextResponse.json({
          success: true,
          devices,
          stats: emptyStats(),
          summaries: [],
        });
      }
      params.push(memberFilterKey);
      whereClauses.push(`member_key = $${params.length}`);
    } else if (deviceIdFilter) {
      params.push(deviceIdFilter);
      whereClauses.push(`device_id = $${params.length}`);
    } else if (devices.length > 0) {
      // In account-wide dashboard view with no explicit device selected, default to most recently active device
      params.push(devices[0].deviceId);
      whereClauses.push(`device_id = $${params.length}`);
    }

    const whereSql = whereClauses.join(' AND ');

    // Aggregate per sync_date so even if a member synced two devices, each date is cleanly combined
    const { rows: dailyRows } = await query(
      `SELECT
         sync_date,
         SUM(total_steps)::bigint AS total_steps,
         SUM(total_exercise_minutes)::bigint AS total_exercise_minutes,
         SUM(exercise_session_count)::int AS exercise_session_count,
         AVG(avg_heart_rate_bpm) AS avg_heart_rate_bpm,
         MAX(max_heart_rate_bpm)::bigint AS max_heart_rate_bpm,
         MIN(min_heart_rate_bpm)::bigint AS min_heart_rate_bpm,
         MAX(device_source) AS device_source,
         MAX(synced_at) AS synced_at,
         MAX(member_key) AS member_key,
         MAX(member_name) AS member_name
       FROM daily_health_summaries
       WHERE ${whereSql}
       GROUP BY sync_date
       ORDER BY sync_date DESC`,
      params
    );

    if (dailyRows.length === 0) {
      const matchedDevice = memberFilterKey
        ? devices.find((d) => d.memberKey === memberFilterKey)
        : deviceIdFilter
        ? devices.find((d) => d.deviceId === deviceIdFilter)
        : devices[0];

      return NextResponse.json({
        success: true,
        devices,
        stats: {
          ...emptyStats(),
          assignedMemberKey: matchedDevice?.memberKey || null,
          assignedMemberName: matchedDevice?.memberName || null,
        },
        summaries: [],
      });
    }

    const allSummaries: DailyStepEntry[] = dailyRows.map((row) => ({
      syncDate: formatDateOnly(row.sync_date),
      totalSteps: Number(row.total_steps) || 0,
      totalExerciseMinutes: Number(row.total_exercise_minutes) || 0,
      exerciseSessionCount: Number(row.exercise_session_count) || 0,
      avgHeartRateBpm:
        row.avg_heart_rate_bpm !== null && row.avg_heart_rate_bpm !== undefined
          ? Math.round(Number(row.avg_heart_rate_bpm) * 10) / 10
          : null,
      maxHeartRateBpm:
        row.max_heart_rate_bpm !== null && row.max_heart_rate_bpm !== undefined
          ? Number(row.max_heart_rate_bpm)
          : null,
      minHeartRateBpm:
        row.min_heart_rate_bpm !== null && row.min_heart_rate_bpm !== undefined
          ? Number(row.min_heart_rate_bpm)
          : null,
      deviceSource: row.device_source || 'Health Connect',
      syncedAt: new Date(row.synced_at).toISOString(),
    }));

    const totalDaysTracked = allSummaries.length;
    const cumulativeSteps = allSummaries.reduce((acc, d) => acc + d.totalSteps, 0);
    const totalExerciseMinutes = allSummaries.reduce((acc, d) => acc + d.totalExerciseMinutes, 0);
    const averageDailySteps = Math.round(cumulativeSteps / totalDaysTracked);

    const hrValues = allSummaries
      .map((d) => d.avgHeartRateBpm)
      .filter((v): v is number => v !== null && v > 0);
    const avgHeartRateBpm =
      hrValues.length > 0
        ? Math.round((hrValues.reduce((a, b) => a + b, 0) / hrValues.length) * 10) / 10
        : null;

    // Recent 7 synced days in chronological order (oldest -> newest) for charts/PDF
    const last7Desc = allSummaries.slice(0, 7);
    const last7DaysSteps = last7Desc.reduce((acc, d) => acc + d.totalSteps, 0);
    const last7DaysAverage = Math.round(last7DaysSteps / last7Desc.length);
    const recentDays = [...last7Desc].reverse();

    const latest = allSummaries[0];
    const assignedMemberKey = dailyRows[0]?.member_key || null;
    const assignedMemberName = dailyRows[0]?.member_name || null;

    const stats: WearableStepStats = {
      hasWearableData: true,
      assignedMemberKey: assignedMemberKey || null,
      assignedMemberName: assignedMemberName || null,
      latestSteps: latest.totalSteps,
      latestSyncDate: latest.syncDate,
      latestSyncedAt: latest.syncedAt,
      deviceSource: latest.deviceSource,
      cumulativeSteps,
      totalDaysTracked,
      averageDailySteps,
      last7DaysSteps,
      last7DaysAverage,
      totalExerciseMinutes,
      avgHeartRateBpm,
      recentDays,
    };

    return NextResponse.json({
      success: true,
      devices,
      stats,
      summaries: allSummaries.slice(0, 30),
    });
  } catch (error: any) {
    // Gracefully handle missing tables before migration is executed
    if (error?.code === '42P01') {
      return NextResponse.json({
        success: true,
        migrationRequired: true,
        devices: [],
        stats: emptyStats(),
        summaries: [],
      });
    }
    console.error('Error fetching wearable steps:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to fetch wearable step data.' },
      { status: 500 }
    );
  }
}
