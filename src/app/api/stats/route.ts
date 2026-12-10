import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    // Query active user count
    const { rows: userRows } = await query('SELECT COUNT(*) FROM users WHERE is_active = true');
    const activeUsers = parseInt(userRows[0].count, 10);
    
    // Query total reports count
    const { rows: reportRows } = await query('SELECT COUNT(*) FROM reports');
    const reportsGenerated = parseInt(reportRows[0].count, 10);

    return NextResponse.json(
      {
        success: true,
        stats: {
          activeUsers: activeUsers,
          reportsGenerated: reportsGenerated
        }
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Error fetching statistics:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch statistics.' },
      { status: 500 }
    );
  }
}
