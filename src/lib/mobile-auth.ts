import crypto from 'crypto';
import { query } from '@/lib/db';
import { decryptSensitiveFields } from '@/lib/encryption';
import { formatMemberDisplayName, normalizeMemberKey } from '@/lib/wearable-types';

export interface MobileTokenPayload {
  userId: string;
  email: string;
  name: string;
  role: string;
}

interface JwtBody extends MobileTokenPayload {
  iat: number;
  exp: number;
}

const TOKEN_TTL_SECONDS = 90 * 24 * 60 * 60; // 90 days for background daily sync

function getJwtSecret(): string {
  const secret = process.env.NEXTAUTH_SECRET || process.env.ENCRYPTION_KEY;
  if (!secret) {
    throw new Error('NEXTAUTH_SECRET is not configured on the server.');
  }
  return secret;
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLength = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLength), 'base64').toString('utf8');
}

export function signMobileToken(payload: MobileTokenPayload): string {
  const secret = getJwtSecret();
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1000);
  const bodyObj: JwtBody = {
    ...payload,
    iat: now,
    exp: now + TOKEN_TTL_SECONDS,
  };
  const body = base64UrlEncode(JSON.stringify(bodyObj));
  const data = `${header}.${body}`;
  const signature = base64UrlEncode(
    crypto.createHmac('sha256', secret).update(data).digest()
  );
  return `${data}.${signature}`;
}

export function verifyMobileToken(authHeader: string | null): MobileTokenPayload | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  const parts = token.split('.');
  if (parts.length !== 3) {
    return null;
  }

  try {
    const secret = getJwtSecret();
    const [header, body, sig] = parts;
    const data = `${header}.${body}`;
    const expectedSig = base64UrlEncode(
      crypto.createHmac('sha256', secret).update(data).digest()
    );

    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }

    const decoded = JSON.parse(base64UrlDecode(body)) as JwtBody;
    const now = Math.floor(Date.now() / 1000);
    if (!decoded.userId || !decoded.exp || decoded.exp < now) {
      return null;
    }

    return {
      userId: decoded.userId,
      email: decoded.email || '',
      name: decoded.name || '',
      role: decoded.role || 'user',
    };
  } catch {
    return null;
  }
}

/**
 * Returns distinct formatted member names associated with an account
 * (from decrypted reports, linked wearables, and the account owner's name).
 */
export async function getAccountMembers(userId: string): Promise<string[]> {
  const membersMap = new Map<string, string>();

  try {
    const { rows: userRows } = await query('SELECT name FROM users WHERE id = $1', [userId]);
    if (userRows[0]?.name) {
      const key = normalizeMemberKey(userRows[0].name);
      if (key) membersMap.set(key, formatMemberDisplayName(userRows[0].name));
    }
  } catch {
    // ignore
  }

  try {
    const { rows: reportRows } = await query(
      'SELECT form_data FROM reports WHERE user_id = $1 ORDER BY created_at DESC LIMIT 100',
      [userId]
    );
    for (const row of reportRows) {
      try {
        const decrypted = decryptSensitiveFields(row.form_data);
        const rawName = decrypted?.q1a_name;
        const key = normalizeMemberKey(rawName);
        if (key && !membersMap.has(key)) {
          membersMap.set(key, formatMemberDisplayName(rawName));
        }
      } catch {
        // skip undecryptable report
      }
    }
  } catch {
    // ignore
  }

  try {
    const { rows: linkRows } = await query(
      'SELECT member_key, member_name FROM wearable_member_links WHERE user_id = $1',
      [userId]
    );
    for (const row of linkRows) {
      const key = normalizeMemberKey(row.member_key || row.member_name);
      if (key && !membersMap.has(key)) {
        membersMap.set(key, formatMemberDisplayName(row.member_name || row.member_key));
      }
    }
  } catch {
    // table may not exist before migration
  }

  return Array.from(membersMap.values()).sort((a, b) => a.localeCompare(b));
}
