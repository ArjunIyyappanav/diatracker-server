import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { query } from '@/lib/db';
import { getAccountMembers, signMobileToken } from '@/lib/mobile-auth';

/**
 * POST /api/v1/auth/login
 * Authenticates the ICMR Wearable Sync Android app against DiaTracker's PostgreSQL users table.
 * Accepts either email or 10-digit phone number in the "email" (or "identifier") field.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const rawIdentifier = (body?.email || body?.identifier || '').toString().trim().toLowerCase();
    const password = (body?.password || '').toString();

    if (!rawIdentifier || !password) {
      return NextResponse.json(
        { error: 'Please provide both email/phone and password.' },
        { status: 400 }
      );
    }

    const isEmail = /^\S+@\S+\.\S+$/.test(rawIdentifier);
    const isPhone = /^\d{10}$/.test(rawIdentifier);

    if (!isEmail && !isPhone) {
      return NextResponse.json(
        { error: 'Please enter a valid email address or 10-digit phone number.' },
        { status: 400 }
      );
    }

    const sql = isEmail
      ? 'SELECT id, email, phone, password, name, role, is_active FROM users WHERE LOWER(email) = $1'
      : 'SELECT id, email, phone, password, name, role, is_active FROM users WHERE phone = $1';

    const { rows } = await query(sql, [rawIdentifier]);
    const user = rows[0];

    if (!user) {
      return NextResponse.json(
        { error: 'No DiaTracker account found with this email/phone.' },
        { status: 401 }
      );
    }

    if (user.is_active === false) {
      return NextResponse.json(
        { error: 'Your account has been deactivated. Please contact support.' },
        { status: 403 }
      );
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return NextResponse.json(
        { error: 'Invalid password.' },
        { status: 401 }
      );
    }

    const accountIdentifier = user.email || user.phone || rawIdentifier;
    const accessToken = signMobileToken({
      userId: user.id.toString(),
      email: accountIdentifier,
      name: user.name || '',
      role: user.role || 'user',
    });

    const members = await getAccountMembers(user.id.toString());

    return NextResponse.json({
      user_id: user.id.toString(),
      email: accountIdentifier,
      name: user.name || '',
      access_token: accessToken,
      members,
      message: 'Authenticated with DiaTracker',
    });
  } catch (error: any) {
    console.error('Mobile login error:', error);
    return NextResponse.json(
      { error: error?.message || 'Authentication failed.' },
      { status: 500 }
    );
  }
}
