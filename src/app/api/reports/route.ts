import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { query } from "@/lib/db";
import { decryptReport, decryptSensitiveFields } from "@/lib/encryption";

/**
 * GET /api/reports
 * Retrieve user's past reports with automatic decryption
 */
export async function GET(request: NextRequest) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions);
    
    if (!session || !session.user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Fetch user's reports (only their own data)
    const { rows: reports } = await query(
      'SELECT * FROM reports WHERE user_id = $1 ORDER BY created_at DESC LIMIT 10',
      [session.user.id]
    );

    // Decrypt sensitive fields for display
    const decryptedReports = reports.map(report => {
      // Map postgres snake_case back to camelCase
      const mappedReport = {
        summary: report.summary,
        recommendations: report.recommendations,
        generatedAt: report.generated_at
      };
      
      const mappedInertiaFactors = {
        patientRelated: report.patient_related_factors || [],
        providerRelated: report.provider_related_factors || [],
        healthcareRelated: report.healthcare_related_factors || []
      };

      try {
        const decryptedFormData = decryptSensitiveFields(report.form_data);
        const decryptedReport = decryptReport(mappedReport);
        const reconstructedReport = reconstructNamesInReport(decryptedReport, decryptedFormData.q1a_name);

        return {
          id: report.id,
          patientId: report.patient_id,
          formData: decryptedFormData,
          report: reconstructedReport,
          bmi: report.bmi,
          bmiCategory: report.bmi_category,
          inertiaFactors: mappedInertiaFactors,
          createdAt: report.created_at,
        };
      } catch (error) {
        console.error('Error decrypting report:', error);
        // Return with masked data if decryption fails
        return {
          id: report.id,
          patientId: report.patient_id,
          formData: { ...report.form_data, q1a_name: '[Encrypted]' },
          report: { summary: '[Encrypted]', recommendations: '[Encrypted]' },
          bmi: report.bmi,
          bmiCategory: report.bmi_category,
          inertiaFactors: mappedInertiaFactors,
          createdAt: report.created_at,
        };
      }
    });

    return NextResponse.json({
      success: true,
      reports: decryptedReports,
    });

  } catch (error: any) {
    console.error("Error fetching reports:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to fetch reports" },
      { status: 500 }
    );
  }
}

function maskName(name: string): string {
  if (!name) return '';
  return name.trim().replace(/\s+/g, ' ').split(' ').map(part => {
    if (part.length <= 2) return part;
    const first = part[0].toUpperCase();
    const last = part[part.length - 1].toUpperCase();
    const middle = 'x'.repeat(part.length - 2);
    return first + middle + last;
  }).join(' ');
}

function reconstructNamesInReport(
  reportText: { summary: string; recommendations: string },
  realName: string
): { summary: string; recommendations: string } {
  if (!realName) return reportText;

  let summary = reportText.summary || '';
  let recommendations = reportText.recommendations || '';

  const cleanRealName = realName.trim().replace(/\s+/g, ' ');
  const cleanMaskedName = maskName(cleanRealName);

  if (cleanMaskedName && cleanRealName) {
    // 1. Replace the full masked name (e.g. "AxxxxD MxxxxN" -> "Arvind Madhan")
    summary = summary.replace(new RegExp(cleanMaskedName, 'gi'), cleanRealName);
    recommendations = recommendations.replace(new RegExp(cleanMaskedName, 'gi'), cleanRealName);

    // 2. Also replace individual parts (e.g. "AxxxxD" -> "Arvind")
    const realParts = cleanRealName.split(' ');
    const maskedParts = cleanMaskedName.split(' ');

    for (let i = 0; i < maskedParts.length; i++) {
      const mPart = maskedParts[i];
      const rPart = realParts[i];
      if (mPart && rPart && mPart.length > 2) {
        summary = summary.replace(new RegExp(mPart, 'gi'), rPart);
        recommendations = recommendations.replace(new RegExp(mPart, 'gi'), rPart);
      }
    }
  }

  return { summary, recommendations };
}
