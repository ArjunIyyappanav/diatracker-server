import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { query } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const { name, email, phone, password } = await req.json();

    // Validate required fields
    if (!name || !password) {
      return NextResponse.json(
        { error: 'Name and password are required.' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters long.' },
        { status: 400 }
      );
    }

    // Require at least one contact method
    const trimmedEmail = email?.trim().toLowerCase() || '';
    const trimmedPhone = phone?.trim() || '';

    if (!trimmedEmail && !trimmedPhone) {
      return NextResponse.json(
        { error: 'Please provide either an email address or a phone number.' },
        { status: 400 }
      );
    }

    // Validate email format if provided
    if (trimmedEmail && !/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      return NextResponse.json(
        { error: 'Please enter a valid email address.' },
        { status: 400 }
      );
    }

    // Validate phone format if provided
    if (trimmedPhone && !/^\d{10}$/.test(trimmedPhone)) {
      return NextResponse.json(
        { error: 'Please enter a valid 10-digit phone number.' },
        { status: 400 }
      );
    }


    // Check if a user with the same email or phone already exists
    if (trimmedEmail) {
      const { rows } = await query('SELECT id FROM users WHERE email = $1', [trimmedEmail]);
      if (rows.length > 0) {
        return NextResponse.json(
          { error: 'An account with this email already exists.' },
          { status: 409 }
        );
      }
    }

    if (trimmedPhone) {
      const { rows } = await query('SELECT id FROM users WHERE phone = $1', [trimmedPhone]);
      if (rows.length > 0) {
        return NextResponse.json(
          { error: 'An account with this phone number already exists.' },
          { status: 409 }
        );
      }
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user
    const emailVal = trimmedEmail || null;
    const phoneVal = trimmedPhone || null;

    await query(
      `INSERT INTO users (name, email, phone, password, role, is_active) 
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [name.trim(), emailVal, phoneVal, hashedPassword, 'user', true]
    );

    console.log(`✅ New user registered: ${trimmedEmail || trimmedPhone}`);

    return NextResponse.json(
      { success: true, message: 'Account created successfully.' },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Registration error:', error);

    // Handle Postgres duplicate key errors (23505 = unique_violation)
    if (error.code === '23505') {
      const displayField = error.constraint?.includes('phone') ? 'phone number' : 'email';
      return NextResponse.json(
        { error: `An account with this ${displayField} already exists.` },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: error.message || 'Registration failed. Please try again.' },
      { status: 500 }
    );
  }
}
