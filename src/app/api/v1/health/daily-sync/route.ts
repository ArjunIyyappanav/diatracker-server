import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import pool from '@/lib/db';
import { verifyMobileToken } from '@/lib/mobile-auth';
import { formatMemberDisplayName, normalizeMemberKey } from '@/lib/wearable-types';

const exerciseSessionSchema = z.object({
  activity_type: z.string().min(1),
  start_time_iso: z.string().min(1),
  end_time_iso: z.string().min(1),
  duration_minutes: z.coerce.number().int().min(0),
  source_package: z.string().default('unknown'),
});

const heartRateSampleSchema = z.object({
  recorded_at_iso: z.string().min(1),
  beats_per_minute: z.coerce.number().int().min(0),
});

const dailySyncPayloadSchema = z.object({
  user_id: z.string().optional(),
  user_email: z.string().optional(),
  device_id: z.string().max(128).optional(),
  member_name: z.string().max(255).nullable().optional(),
  sync_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'sync_date must be YYYY-MM-DD'),
  device_source: z.string().min(1).default('Health Connect'),
  total_steps: z.coerce.number().int().min(0),
  total_exercise_minutes: z.coerce.number().int().min(0).default(0),
  exercise_session_count: z.coerce.number().int().min(0).default(0),
  avg_heart_rate_bpm: z.coerce.number().nullable().optional(),
  max_heart_rate_bpm: z.coerce.number().int().nullable().optional(),
  min_heart_rate_bpm: z.coerce.number().int().nullable().optional(),
  exercise_sessions: z.array(exerciseSessionSchema).default([]),
  heart_rate_samples: z.array(heartRateSampleSchema).default([]),
  captured_at_iso: z.string().min(1),
});

/**
 * POST /api/v1/health/daily-sync
 * Upserts a daily wearable health summary from the ICMR Android app into PostgreSQL.
 */
export async function POST(request: NextRequest) {
  const token = verifyMobileToken(request.headers.get('authorization'));
  if (!token) {
    return NextResponse.json(
      { error: 'Unauthorized. Please sign in again in the wearable app.' },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = dailySyncPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid sync payload.', issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const deviceId = (data.device_id || 'default').trim() || 'default';
  const incomingMemberKey = normalizeMemberKey(data.member_name);
  const incomingMemberName = incomingMemberKey ? formatMemberDisplayName(data.member_name) : '';

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Resolve member link for this (user_id, device_id)
    let resolvedMemberKey = incomingMemberKey;
    let resolvedMemberName = incomingMemberName;

    const existingLinkRes = await client.query(
      'SELECT member_key, member_name FROM wearable_member_links WHERE user_id = $1 AND device_id = $2',
      [token.userId, deviceId]
    );

    if (resolvedMemberKey) {
      // Android app explicitly chose a member -> persist link and align historical rows for this device
      await client.query(
        `INSERT INTO wearable_member_links (user_id, device_id, device_label, member_key, member_name)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (user_id, device_id) DO UPDATE SET
           device_label = EXCLUDED.device_label,
           member_key = EXCLUDED.member_key,
           member_name = EXCLUDED.member_name,
           updated_at = NOW()`,
        [token.userId, deviceId, data.device_source, resolvedMemberKey, resolvedMemberName]
      );
      await client.query(
        `UPDATE daily_health_summaries
         SET member_key = $3, member_name = $4
         WHERE user_id = $1 AND device_id = $2 AND (member_key = '' OR member_key IS NULL)`,
        [token.userId, deviceId, resolvedMemberKey, resolvedMemberName]
      );
    } else if (existingLinkRes.rows[0]) {
      // Reuse whatever member was already assigned on the DiaTracker web dashboard
      resolvedMemberKey = existingLinkRes.rows[0].member_key || '';
      resolvedMemberName = existingLinkRes.rows[0].member_name || '';
      await client.query(
        `UPDATE wearable_member_links
         SET device_label = $3, updated_at = NOW()
         WHERE user_id = $1 AND device_id = $2`,
        [token.userId, deviceId, data.device_source]
      );
    } else {
      // First sync from this device without an explicit member -> register unassigned link
      await client.query(
        `INSERT INTO wearable_member_links (user_id, device_id, device_label, member_key, member_name)
         VALUES ($1, $2, $3, '', '')
         ON CONFLICT (user_id, device_id) DO NOTHING`,
        [token.userId, deviceId, data.device_source]
      );
    }

    // Upsert daily summary
    const summaryRes = await client.query(
      `INSERT INTO daily_health_summaries (
         user_id,
         user_email,
         device_id,
         member_key,
         member_name,
         sync_date,
         device_source,
         total_steps,
         total_exercise_minutes,
         exercise_session_count,
         avg_heart_rate_bpm,
         max_heart_rate_bpm,
         min_heart_rate_bpm,
         captured_at,
         synced_at
       ) VALUES ($1, $2, $3, $4, $5, $6::date, $7, $8, $9, $10, $11, $12, $13, $14::timestamptz, NOW())
       ON CONFLICT (user_id, device_id, sync_date) DO UPDATE SET
         user_email = EXCLUDED.user_email,
         member_key = EXCLUDED.member_key,
         member_name = EXCLUDED.member_name,
         device_source = EXCLUDED.device_source,
         total_steps = EXCLUDED.total_steps,
         total_exercise_minutes = EXCLUDED.total_exercise_minutes,
         exercise_session_count = EXCLUDED.exercise_session_count,
         avg_heart_rate_bpm = EXCLUDED.avg_heart_rate_bpm,
         max_heart_rate_bpm = EXCLUDED.max_heart_rate_bpm,
         min_heart_rate_bpm = EXCLUDED.min_heart_rate_bpm,
         captured_at = EXCLUDED.captured_at,
         synced_at = NOW()
       RETURNING id, synced_at`,
      [
        token.userId,
        token.email || data.user_email || '',
        deviceId,
        resolvedMemberKey,
        resolvedMemberName,
        data.sync_date,
        data.device_source,
        data.total_steps,
        data.total_exercise_minutes,
        data.exercise_session_count,
        data.avg_heart_rate_bpm ?? null,
        data.max_heart_rate_bpm ?? null,
        data.min_heart_rate_bpm ?? null,
        data.captured_at_iso,
      ]
    );

    const summaryId: string = summaryRes.rows[0].id;
    const syncedAtIso: string = new Date(summaryRes.rows[0].synced_at).toISOString();

    // Replace exercise sessions for this summary
    await client.query('DELETE FROM exercise_sessions WHERE summary_id = $1', [summaryId]);
    for (const s of data.exercise_sessions) {
      await client.query(
        `INSERT INTO exercise_sessions (
           summary_id, activity_type, start_time, end_time, duration_minutes, source_package
         ) VALUES ($1, $2, $3::timestamptz, $4::timestamptz, $5, $6)`,
        [summaryId, s.activity_type, s.start_time_iso, s.end_time_iso, s.duration_minutes, s.source_package]
      );
    }

    // Replace heart rate samples for this summary (cap at 5000 samples per day for safety)
    await client.query('DELETE FROM heart_rate_samples WHERE summary_id = $1', [summaryId]);
    const samples = data.heart_rate_samples.slice(0, 5000);
    if (samples.length > 0) {
      const recordedAts = samples.map((s) => s.recorded_at_iso);
      const bpms = samples.map((s) => s.beats_per_minute);
      await client.query(
        `INSERT INTO heart_rate_samples (summary_id, recorded_at, beats_per_minute)
         SELECT $1, UNNEST($2::timestamptz[]), UNNEST($3::bigint[])`,
        [summaryId, recordedAts, bpms]
      );
    }

    await client.query('COMMIT');

    const memberSuffix = resolvedMemberName ? ` for ${resolvedMemberName}` : '';
    return NextResponse.json({
      status: 'ok',
      record_id: summaryId,
      synced_at_iso: syncedAtIso,
      member_name: resolvedMemberName,
      message: `Synced ${data.total_steps.toLocaleString()} steps${memberSuffix} to DiaTracker`,
    });
  } catch (error: any) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Daily health sync error:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to save daily health summary.' },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
