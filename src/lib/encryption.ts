/**
 * Data Encryption and Privacy Utilities
 * Implements field-level encryption for sensitive patient data
 */

import crypto from 'crypto';

// Get encryption key from environment variable
// In production, this should be a strong, randomly generated key stored securely
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'default-key-change-in-production-32b';
const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const SALT_LENGTH = 64;
const TAG_LENGTH = 16;
const TAG_POSITION = SALT_LENGTH + IV_LENGTH;
const ENCRYPTED_POSITION = TAG_POSITION + TAG_LENGTH;

/**
 * Generate a proper 32-byte encryption key from the environment variable
 */
function getKey(): Buffer {
  return crypto.createHash('sha256').update(ENCRYPTION_KEY).digest();
}

/**
 * Encrypt sensitive data
 */
export function encrypt(text: string): string {
  const iv = crypto.randomBytes(IV_LENGTH);
  const salt = crypto.randomBytes(SALT_LENGTH);
  const key = getKey();

  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();

  return Buffer.concat([salt, iv, tag, encrypted]).toString('base64');
}

/**
 * Decrypt sensitive data
 */
export function decrypt(encryptedData: string): string {
  const buffer = Buffer.from(encryptedData, 'base64');
  const salt = buffer.subarray(0, SALT_LENGTH);
  const iv = buffer.subarray(SALT_LENGTH, TAG_POSITION);
  const tag = buffer.subarray(TAG_POSITION, ENCRYPTED_POSITION);
  const encrypted = buffer.subarray(ENCRYPTED_POSITION);

  const key = getKey();
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);

  return decipher.update(encrypted) + decipher.final('utf8');
}

/**
 * Hash data (one-way, for non-reversible masking)
 */
export function hash(text: string): string {
  return crypto.createHash('sha256').update(text).digest('hex');
}

/**
 * Mask name (show first letter and last letter only)
 */
export function maskName(name: string): string {
  if (!name || name.length <= 2) return '***';
  return `${name[0]}${'*'.repeat(name.length - 2)}${name[name.length - 1]}`;
}

/**
 * Mask email (show first 2 chars and domain)
 */
export function maskEmail(email: string): string {
  if (!email || !email.includes('@')) return '***@***.com';
  const [local, domain] = email.split('@');
  if (local.length <= 2) return `${local[0]}*@${domain}`;
  return `${local.substring(0, 2)}${'*'.repeat(local.length - 2)}@${domain}`;
}

/**
 * Mask residence (show only city/state, not full address)
 */
export function maskResidence(residence: string): string {
  if (!residence) return '***';
  // If it looks like a full address, show only last part (city)
  const parts = residence.split(',');
  if (parts.length > 1) {
    return `***${parts[parts.length - 1].trim()}`;
  }
  return residence; // If it's already just city/state, keep it
}

/**
 * Generate unique patient ID (pseudonymization)
 */
export function generatePatientId(userId: string, timestamp: Date): string {
  const data = `${userId}-${timestamp.getTime()}`;
  return `PT-${hash(data).substring(0, 12).toUpperCase()}`;
}

/**
 * Anonymize patient data for research/analytics
 * Removes all personally identifiable information
 */
export function anonymizePatientData(data: any): any {
  return {
    // Replace identifiable info with anonymous values
    patientId: generatePatientId(data.userId?.toString() || 'unknown', new Date()),
    ageGroup: getAgeGroup(data.formData?.q1b_age),
    gender: data.formData?.q1b_gender,
    educationLevel: getEducationLevel(data.formData?.q1d_education),
    occupationType: getOccupationType(data.formData?.q1e_occupation),
    bmi: data.bmi,
    bmiCategory: data.bmiCategory,
    diabetesDuration: data.formData?.q2b_duration,
    
    // Keep only non-identifiable questionnaire responses
    questionnaireResponses: {
      ...data.formData,
      q1a_name: undefined, // Remove name
      q1c_residence: undefined, // Remove residence
      q1d_education: getEducationLevel(data.formData?.q1d_education), // Generalize
      q1e_occupation: getOccupationType(data.formData?.q1e_occupation), // Generalize
    },
    
    // Keep inertia factors and scores
    inertiaFactors: data.inertiaFactors,
    
    // Remove report (may contain name)
    report: undefined,
    
    // Keep timestamps for analysis
    createdAt: data.createdAt,
  };
}

/**
 * Helper: Convert age to age group (de-identification)
 */
function getAgeGroup(age: number): string {
  if (age < 30) return '18-29';
  if (age < 40) return '30-39';
  if (age < 50) return '40-49';
  if (age < 60) return '50-59';
  if (age < 70) return '60-69';
  return '70+';
}

/**
 * Helper: Generalize education level
 */
function getEducationLevel(education: string): string {
  if (!education) return 'Not specified';
  const lower = education.toLowerCase();
  if (lower.includes('phd') || lower.includes('doctorate')) return 'Doctorate';
  if (lower.includes('master') || lower.includes('m.')) return 'Masters';
  if (lower.includes('bachelor') || lower.includes('b.')) return 'Bachelors';
  if (lower.includes('diploma') || lower.includes('12th') || lower.includes('high school')) return 'High School/Diploma';
  if (lower.includes('10th') || lower.includes('middle')) return 'Middle School';
  return 'Other';
}

/**
 * Helper: Generalize occupation type
 */
function getOccupationType(occupation: string): string {
  if (!occupation) return 'Not specified';
  const lower = occupation.toLowerCase();
  if (lower.includes('engineer') || lower.includes('developer') || lower.includes('it')) return 'Technology';
  if (lower.includes('doctor') || lower.includes('nurse') || lower.includes('medical')) return 'Healthcare';
  if (lower.includes('teacher') || lower.includes('professor') || lower.includes('education')) return 'Education';
  if (lower.includes('business') || lower.includes('manager') || lower.includes('executive')) return 'Business';
  if (lower.includes('retired')) return 'Retired';
  if (lower.includes('student')) return 'Student';
  if (lower.includes('homemaker') || lower.includes('housewife')) return 'Homemaker';
  return 'Other';
}

/**
 * Encrypt sensitive fields in form data
 */
export function encryptSensitiveFields(formData: any): any {
  return {
    ...formData,
    q1a_name: encrypt(formData.q1a_name),
    q1c_residence: encrypt(formData.q1c_residence),
    q1d_education: encrypt(formData.q1d_education),
    q1e_occupation: encrypt(formData.q1e_occupation),
  };
}

/**
 * Decrypt sensitive fields in form data
 */
export function decryptSensitiveFields(formData: any): any {
  try {
    return {
      ...formData,
      q1a_name: decrypt(formData.q1a_name),
      q1c_residence: decrypt(formData.q1c_residence),
      q1d_education: decrypt(formData.q1d_education),
      q1e_occupation: decrypt(formData.q1e_occupation),
    };
  } catch (error) {
    console.error('Decryption error:', error);
    return formData; // Return as-is if decryption fails (backward compatibility)
  }
}

/**
 * Mask sensitive fields for display/logs
 */
export function maskSensitiveFields(formData: any): any {
  return {
    ...formData,
    q1a_name: maskName(formData.q1a_name),
    q1c_residence: maskResidence(formData.q1c_residence),
    q1d_education: '***',
    q1e_occupation: '***',
  };
}

/**
 * Encrypt report data (summary and recommendations)
 */
export function encryptReport(report: { summary: string; recommendations: string }): { summary: string; recommendations: string } {
  return {
    summary: encrypt(report.summary),
    recommendations: encrypt(report.recommendations),
  };
}

/**
 * Decrypt report data (summary and recommendations)
 */
export function decryptReport(report: { summary: string; recommendations: string }): { summary: string; recommendations: string } {
  try {
    return {
      summary: decrypt(report.summary),
      recommendations: decrypt(report.recommendations),
    };
  } catch (error) {
    console.error('Report decryption error:', error);
    return report; // Return as-is if decryption fails (backward compatibility)
  }
}
