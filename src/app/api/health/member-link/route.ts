import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import pool from '@/lib/db';
import { formatMemberDisplayName, normalizeMemberKey } from '@/lib/wearable-types';

/**
 * PUT /api/health/member-link
 * Links (or unlinks) a synced wearable device under the logged-in account to a specific family member.
 * Updates both wearable_member_links and all daily_health_summaries for that device.
 */
export async function PUT(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: 'Invalid JSON body.' }, { status: 400 });
  }

  const deviceId = (body?.deviceId || 'default').toString().trim() || 'default';
  const rawMemberName = (body?.memberName ?? '').toString();
  const memberKey = normalizeMemberKey(rawMemberName);
  const memberName = memberKey ? formatMemberDisplayName(rawMemberName) : '';

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    await client.query(
      `INSERT INTO wearable_member_links (user_id, device_id, member_key, member_name)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, device_id) DO UPDATE SET
         member_key = EXCLUDED.member_key,
         member_name = EXCLUDED.member_name,
         updated_at = NOW()`,
      [session.user.id, deviceId, memberKey, memberName]
    );

    await client.query(
      `UPDATE daily_health_summaries
       SET member_key = $3, member_name = $4
       WHERE user_id = $1 AND device_id = $2`,
      [session.user.id, deviceId, memberKey, memberName]
    );

    await client.query('COMMIT');

    return NextResponse.json({
      success: true,
      deviceId,
      memberKey,
      memberName,
    });
  } catch (error: any) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Error linking wearable member:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to update wearable member assignment.' },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
