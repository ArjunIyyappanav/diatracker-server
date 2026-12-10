import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { query } from '@/lib/db';
export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        identifier: { label: 'Email or Phone', type: 'text' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.identifier || !credentials?.password) {
          throw new Error('Please enter your email/phone and password');
        }

        const identifier = credentials.identifier.trim().toLowerCase();

        // Determine if identifier is email or phone
        const isEmail = /^\S+@\S+\.\S+$/.test(identifier);
        const isPhone = /^\d{10}$/.test(identifier);

        if (!isEmail && !isPhone) {
          throw new Error('Please enter a valid email address or 10-digit phone number');
        }

        const sqlQuery = isEmail ? 'SELECT * FROM users WHERE email = $1' : 'SELECT * FROM users WHERE phone = $1';
        const { rows } = await query(sqlQuery, [identifier]);
        const user = rows[0];

        if (!user) {
          throw new Error('No account found with this email/phone number');
        }

        if (user.is_active === false) {
          throw new Error('Your account has been deactivated. Please contact support.');
        }

        const isPasswordValid = await bcrypt.compare(credentials.password, user.password);

        if (!isPasswordValid) {
          throw new Error('Invalid password');
        }

        return {
          id: user.id.toString(),
          email: user.email || user.phone || '',
          name: user.name,
          role: user.role,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as any).role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.id;
        (session.user as any).role = token.role;
      }
      return session;
    },
  },
  pages: {
    signIn: '/login',
    error: '/login',
  },
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  secret: process.env.NEXTAUTH_SECRET,
};
