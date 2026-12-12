"use server";

import { z } from "zod";
import { questionnaireSchema } from "@/lib/schema";
import { generateClinicalFindings, calculateInertiaScores } from "@/lib/decision-tree";
import { generateReport } from "@/lib/report-generator";
import { encryptSensitiveFields, encryptReport, generatePatientId } from "@/lib/encryption";
import { query } from "@/lib/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

type FormData = z.infer<typeof questionnaireSchema>;

function getPaRTIResponses(data: FormData): string[] {
    const responses: string[] = [];
    if (data.q3_1 === 'No/Partly follow') responses.push("Doesn't follow or partially follows a diet for Diabetes.");
    if (data.q3_2 === 'No/Partly follow') responses.push("Doesn't walk or partially follows walking recommendations.");
    if (data.q3_2 === 'Unable to walk') responses.push("Is unable to walk.");
    if (data.q3_3 === 'No/Partly follow') responses.push("Doesn't take all Diabetes related medications regularly.");
    if (data.q3_4 === 'No/Partly follow') responses.push("Doesn't take insulin injections regularly.");
    // Only count as inertia if "No/Partly follow", not if "Not applicable"
    if (data.q3_5 === 'No/Partly follow') responses.push("Doesn't take medicines for other conditions regularly.");
    if (data.q3_61 === 'Yes') responses.push("Has fear of side effects of Diabetes tablets.");
    if (data.q3_62 === 'Yes') responses.push("Has fear of low blood sugars.");
    // Only count as inertia if "Yes", not if "Not applicable"
    if (data.q3_63 === 'Yes') responses.push("Has fear of needles/injection.");
    if (data.q3_64 === 'Yes') responses.push("Believes fear contributes to non-adherence.");
    if (data.q3_71 === 'Yes') responses.push("Long duration of Diabetes is a reason for poor adherence.");
    if (data.q3_72 === 'Yes') responses.push("Multiple associated illnesses are a reason for poor adherence.");
    if (data.q3_73 === 'Yes') responses.push("Multiple medications are a reason for poor adherence.");
    if (data.q3_74 === 'Yes') responses.push("Long-standing treatment is a reason for poor adherence.");
    if (data.q7_1 === 'Yes') responses.push("Didn't follow provider's suggestion for lifestyle modification.");
    if (data.q7_2 === 'Yes') responses.push("Didn't follow provider's suggestion for good medication compliance.");
    if (data.q7_3 === 'Yes') responses.push("Didn't follow provider's suggestion for treatment modifications.");
    if (data.q7_4 === 'Yes') responses.push("Didn't follow provider's suggestion for frequent monitoring.");
    return responses;
}

function getProTIResponses(data: FormData): string[] {
    const responses: string[] = [];
    if (data.q4_1 === 'No') responses.push("Care provider did not discuss high or low blood sugar levels.");
    if (data.q4_2 === 'No') responses.push("Care provider did not advise on a strict Diabetes diet.");
    if (data.q4_3 === 'No') responses.push("Care provider did not advise on regular walking.");
    if (data.q4_4 === 'No') responses.push("Care provider did not discuss treatment intensification for high blood sugars.");
    if (data.q4_5 === 'No') responses.push("Care provider did not discuss treatment reduction for low blood sugars.");
    if (data.q4_6 === 'Yes') responses.push("Care provider discussed but did not intensify treatment due to risk of other complications.");
    if (data.q4_7 === 'Yes') responses.push("Care provider suggested repeating blood sugar tests due to doubtful values.");
    if (data.q4_8 === 'No') responses.push("Care provider did not motivate patient on diet, walking, and medication before modifying treatment.");
    if (data.q4_9 === 'No') responses.push("Care provider did not suggest regular follow-ups before modifying treatment.");
    if (data.q4_101 === 'No') responses.push("Provider did not increase strength of existing medication despite high blood sugar.");
    if (data.q4_102 === 'No') responses.push("Provider did not increase frequency of existing medication despite high blood sugar.");
    if (data.q4_103 === 'No') responses.push("Provider did not add any new drug despite high blood sugar.");
    if (data.q4_111 === 'No') responses.push("Provider did not decrease dose of medication despite low blood sugar episodes.");
    if (data.q4_112 === 'No') responses.push("Provider did not decrease frequency of medication despite low blood sugar episodes.");
    if (data.q4_113 === 'No') responses.push("Provider did not stop any medication despite low blood sugar episodes.");
    if (data.q5_1 === 'No') responses.push("Provider did not suggest annual HbA1C test.");
    if (data.q5_2 === 'No') responses.push("Provider did not suggest annual Serum Lipid Profile.");
    if (data.q5_3 === 'No') responses.push("Provider did not suggest annual Kidney Function Test.");
    if (data.q5_4 === 'No') responses.push("Provider did not suggest annual Urine routine and Albumin test.");
    if (data.q5_5 === 'No') responses.push("Provider did not suggest annual Eye examination.");
    if (data.q5_6 === 'No') responses.push("Provider did not suggest annual ECG.");
    if (data.q5_7 === 'No') responses.push("Provider did not suggest annual Mono-filament test for neuropathy.");
    return responses;
}

function getHcTIResponses(data: FormData): string[] {
    const responses: string[] = [];
    if (data.q6_1 === 'No') responses.push("Facility is not equipped with required providers, labs, and pharmacy.");
    if (data.q6_2 === 'No') responses.push("Does not get prescribed medicine regularly from the facility.");
    if (data.q6_3 === 'Yes') responses.push("Has faced an interruption in medication supply.");
    if (data.q6_4 === 'Yes') responses.push("Has faced an interruption in laboratory services.");
    if (data.q6_6 === 'No') responses.push("Is unable to purchase medicines without financial constraints.");
    if (data.q6_7 === 'Yes, but did not suggest any.') responses.push("Discussed financial constraints with provider, but no alternate options were suggested.");
    if (data.q6_7 === 'No, not discussed.') responses.push("Has not discussed financial constraints with the care provider.");
    return responses;
}

export async function submitQuestionnaire(values: unknown) {
  // Get the current user session
  const session = await getServerSession(authOptions);
  
  if (!session || !session.user) {
    return { success: false, error: "You must be logged in to submit the questionnaire." };
  }

  const parsed = questionnaireSchema.safeParse(values);

  if (!parsed.success) {
    return { success: false, error: "Invalid form data.", issues: parsed.error.issues };
  }
  
  const data = parsed.data;

  // Clean patient name (remove leading/trailing spaces and collapse extra spaces)
  if (data.q1a_name) {
    data.q1a_name = data.q1a_name.trim().replace(/\s+/g, ' ');
  }

  try {
    const patientRelated = getPaRTIResponses(data);
    const providerRelated = getProTIResponses(data);
    const healthcareRelated = getHcTIResponses(data);

    // Calculate BMI
    const bmi = data.q1g_weight / Math.pow(data.q1f_height / 100, 2);
    const bmiCategory = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Overweight' : 'Obese';

    // Prepare comprehensive patient profile
    const patientProfile = {
        name: data.q1a_name,
        age: data.q1b_age,
        gender: data.q1b_gender,
        residence: data.q1c_residence,
        education: data.q1d_education,
        occupation: data.q1e_occupation,
        bmi: Math.round(bmi * 10) / 10,
        bmiCategory: bmiCategory,
        diabetesDuration: data.q2b_duration,
        onMedications: data.q2c_on_medicines,
        medicationSource: data.q2c_i_med_source || 'Not specified',
        followsDiet: data.q2d_i_diet || 'Not specified',
        physicalActivity: data.q2d_ii_activities || 'Not specified',
        lastBloodTest: data.q2e_last_test
    };

    const factors = { patientRelated, providerRelated, healthcareRelated };

    // Step 1: Generate structured clinical findings (decision tree)
    const findings = generateClinicalFindings(patientProfile, factors, data);

    // Step 2: Generate personalized report via LLM (with rule-based fallback)
    const report = await generateReport(findings, patientProfile, factors, data);
    console.log(`📝 Report generated by: ${report.generatedBy}`);

    // Encrypt sensitive fields before saving to database
    const encryptedFormData = encryptSensitiveFields(data);
    
    // Encrypt report (contains patient name and personal details)
    const encryptedReport = encryptReport(report);
    
    // Generate pseudonymized patient ID
    const patientId = generatePatientId(session.user.id, new Date());
    
    // Save to PostgreSQL with encrypted data
    
    await query(
      `INSERT INTO reports (
         user_id, 
         user_email, 
         patient_id, 
         form_data, 
         summary, 
         recommendations, 
         generated_at,
         bmi, 
         bmi_category, 
         patient_related_factors, 
         provider_related_factors, 
         healthcare_related_factors
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
      [
        session.user.id,
        session.user.email,
        patientId,
        JSON.stringify(encryptedFormData), // JSONB
        encryptedReport.summary,
        encryptedReport.recommendations,
        new Date(), // generated_at
        Math.round(bmi * 10) / 10,
        bmiCategory,
        factors.patientRelated, // TEXT[]
        factors.providerRelated, // TEXT[]
        factors.healthcareRelated // TEXT[]
      ]
    );

    console.log('✅ Questionnaire response saved to PostgreSQL (encrypted)');

    const scores = calculateInertiaScores(factors);

    return {
      success: true,
      results: {
        summary: report.summary,
        recommendations: report.recommendations,
        inertiaFactors: factors,
        visualData: {
          bmi: Math.round(bmi * 10) / 10,
          bmiCategory,
          scores: {
            paRTI: scores.paRTI,
            proTI: scores.proTI,
            hcTI: scores.hcTI,
            total: scores.total,
          },
          patientName: data.q1a_name,
          age: data.q1b_age,
          diabetesDuration: data.q2b_duration,
        },
      },
    };
  } catch (e: any) {
    console.error("Error processing questionnaire:", e);
    return { success: false, error: e.message || "An error occurred during processing." };
  }
}
