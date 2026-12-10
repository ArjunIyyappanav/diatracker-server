import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getAccountMembers, verifyMobileToken } from '@/lib/mobile-auth';

/**
 * GET /api/v1/health/members?device_id=<deviceId>
 * Returns known member names for this DiaTracker account and the member currently linked to device_id.
 */
export async function GET(request: NextRequest) {
  const token = verifyMobileToken(request.headers.get('authorization'));
  if (!token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const deviceId = request.nextUrl.searchParams.get('device_id')?.trim() || 'default';
    const members = await getAccountMembers(token.userId);

    let linkedMember: string | null = null;
    try {
      const { rows } = await query(
        'SELECT member_name FROM wearable_member_links WHERE user_id = $1 AND device_id = $2',
        [token.userId, deviceId]
      );
      if (rows[0]?.member_name) {
        linkedMember = rows[0].member_name;
      }
    } catch {
      // ignore if table not created yet
    }

    return NextResponse.json({
      members,
      linked_member: linkedMember,
    });
  } catch (error: any) {
    console.error('Error fetching members:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to fetch members.' },
      { status: 500 }
    );
  }
}
