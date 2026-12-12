/**
 * Clinical Findings Engine
 * 
 * Generates structured clinical findings from questionnaire data.
 * Provides barrier→solution pairs for the LLM to personalize.
 */

import { QuestionnaireData } from "@/lib/schema";

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface PatientProfile {
  name: string;
  age: number;
  gender: string;
  residence: string;
  education: string;
  occupation: string;
  bmi: number;
  bmiCategory: string;
  diabetesDuration: string;
  onMedications: string;
  medicationSource: string;
  followsDiet: string;
  physicalActivity: string;
  lastBloodTest: string;
}

export interface InertiaFactors {
  patientRelated: string[];
  providerRelated: string[];
  healthcareRelated: string[];
}

export interface InertiaScores {
  paRTI: number;
  proTI: number;
  hcTI: number;
  total: number;
}

/** A barrier identified from questionnaire data, paired with a recommended solution. */
export interface BarrierSolution {
  barrier: string;
  solution: string;
}

// ============================================================================
// CLINICAL FINDINGS (structured output for LLM)
// ============================================================================

export interface ClinicalFindings {
  patient: {
    name: string;
    age: number;
    gender: string;
    occupation: string;
    education: string;
    bmi: number;
    bmiCategory: string;
    diabetesDuration: string;
    onMedications: string;
    medicationSource: string;
    lastBloodTest: string;
  };
  barrierSolutions: {
    patient: BarrierSolution[];
    provider: BarrierSolution[];
    healthcare: BarrierSolution[];
  };
  strengths: string[];
}

// ============================================================================
// BARRIER → SOLUTION MAPPING
// ============================================================================

/**
 * Maps each barrier string (as generated in actions.ts) to a clinical solution.
 * The LLM's job is to personalize these solutions for the patient's context.
 */
const BARRIER_SOLUTION_MAP: Record<string, string> = {
  // ── PATIENT-RELATED BARRIERS ──

  "Doesn't follow or partially follows a diet for Diabetes.":
    "Work with a dietitian or your doctor to create a simple, practical meal plan suited to your daily routine, local foods, and budget. Focus on reducing sugar, refined carbs, and fried foods while increasing vegetables and whole grains.",

  "Doesn't walk or partially follows walking recommendations.":
    "Start with a 10-minute walk after one meal daily and gradually increase to 30 minutes most days. Choose a comfortable time and route — even walking inside your home counts.",

  "Is unable to walk.":
    "Consult your doctor or a physiotherapist for seated or chair-based exercises that can help with blood sugar control. Arm movements, stretches, and breathing exercises can all be beneficial.",

  "Doesn't take all Diabetes related medications regularly.":
    "Set daily reminders (phone alarm or family member) to take your diabetes medicines at the same time every day. If you're having trouble, tell your doctor — they may simplify your regimen.",

  "Doesn't take insulin injections regularly.":
    "Talk to your doctor about any difficulties with insulin — timing, storage, or injection technique. Consider using a pen device if syringes are uncomfortable. Consistent insulin use is critical for blood sugar control.",

  "Doesn't take medicines for other conditions regularly.":
    "Managing all your health conditions together is important. Ask your doctor if your medications can be simplified or combined. Use a pill organizer to keep track of all your daily medicines.",

  "Has fear of side effects of Diabetes tablets.":
    "Discuss your specific fears with your doctor. Most side effects are manageable and your doctor can adjust doses or switch to alternatives. The risks of uncontrolled diabetes are far greater than medication side effects.",

  "Has fear of low blood sugars.":
    "Learn to recognize early signs of low blood sugar (shakiness, sweating, confusion) and always carry glucose tablets or candy. Your doctor can adjust your treatment to reduce hypoglycemia risk.",

  "Has fear of needles/injection.":
    "Modern insulin pens use very fine, short needles that cause minimal pain. Ask your doctor or nurse for a demonstration. With practice, the fear usually reduces significantly.",

  "Believes fear contributes to non-adherence.":
    "Acknowledging fear is the first step. Discuss your concerns openly with your doctor — they can address each fear specifically and adjust your treatment plan to help you feel more comfortable.",

  "Long duration of Diabetes is a reason for poor adherence.":
    "Managing a long-term condition can feel tiring, but staying on track prevents serious complications like kidney damage, vision loss, and nerve problems. Celebrate small wins and seek support from family or patient groups.",

  "Multiple associated illnesses are a reason for poor adherence.":
    "When managing multiple conditions feels overwhelming, ask your doctor to prioritize which treatments matter most. A coordinated care plan can simplify your routine.",

  "Multiple medications are a reason for poor adherence.":
    "Ask your doctor if any of your medications can be combined into single pills or if the schedule can be simplified. Using a pill organizer or a family member as a reminder can also help.",

  "Long-standing treatment is a reason for poor adherence.":
    "Treatment fatigue is very common. Try to focus on why you take each medicine — to prevent complications and maintain quality of life. Set small, achievable goals rather than trying to be perfect.",

  "Didn't follow provider's suggestion for lifestyle modification.":
    "Start with one small change at a time — perhaps adding one walk per day or removing one sugary drink. Small consistent steps lead to lasting improvement.",

  "Didn't follow provider's suggestion for good medication compliance.":
    "Missing medications leads to uncontrolled blood sugar which causes silent damage to your organs. Set up a system — alarms, a pill box, or a family member — to help you stay consistent.",

  "Didn't follow provider's suggestion for treatment modifications.":
    "When your doctor suggests changing your treatment, it's because your current plan isn't working well enough. Trust their guidance and discuss any concerns before deciding not to follow through.",

  "Didn't follow provider's suggestion for frequent monitoring.":
    "Regular blood sugar checks help you and your doctor see how well your treatment is working. Without monitoring, problems can go undetected for months. Try to get tested at least every 3 months.",

  // ── PROVIDER-RELATED BARRIERS ──

  "Care provider did not discuss high or low blood sugar levels.":
    "Request your provider to explain your blood sugar numbers at each visit — what they mean, what's normal, and what needs attention. Understanding your numbers empowers you to manage better.",

  "Care provider did not advise on a strict Diabetes diet.":
    "Ask your doctor or a dietitian for specific dietary guidance tailored to your condition. A proper diabetes diet is one of the most effective tools for blood sugar control.",

  "Care provider did not advise on regular walking.":
    "Discuss with your provider about a safe exercise plan. Even 30 minutes of walking most days can significantly improve blood sugar levels and overall health.",

  "Care provider did not discuss treatment intensification for high blood sugars.":
    "If your blood sugar remains high despite medication, your treatment may need to be intensified. Discuss this proactively with your doctor at your next visit.",

  "Care provider did not discuss treatment reduction for low blood sugars.":
    "Frequent low blood sugar episodes are dangerous. Inform your doctor about every episode so they can reduce medication doses appropriately.",

  "Care provider discussed but did not intensify treatment due to risk of other complications.":
    "While your provider may have valid concerns, uncontrolled blood sugar also increases complication risks. Ask for a second opinion or referral to a diabetes specialist.",

  "Care provider suggested repeating blood sugar tests due to doubtful values.":
    "Repeat testing ensures accuracy. Make sure to follow fasting instructions properly before the test, and get the test done at a reliable laboratory.",

  "Care provider did not motivate patient on diet, walking, and medication before modifying treatment.":
    "Ask your provider to help you set specific, realistic goals for diet, exercise, and medication adherence before changing your treatment plan.",

  "Care provider did not suggest regular follow-ups before modifying treatment.":
    "Request a clear follow-up schedule from your doctor. Regular visits (every 1-3 months) are essential to track progress and adjust treatment on time.",

  "Provider did not increase strength of existing medication despite high blood sugar.":
    "If your blood sugar is consistently high, ask your doctor whether increasing the dose of your current medication would help.",

  "Provider did not increase frequency of existing medication despite high blood sugar.":
    "Discuss with your doctor whether taking your current medication more frequently could help bring your blood sugar under control.",

  "Provider did not add any new drug despite high blood sugar.":
    "If your current medications aren't controlling your sugar, ask your doctor if an additional medication should be added to your regimen.",

  "Provider did not decrease dose of medication despite low blood sugar episodes.":
    "Tell your doctor about every low blood sugar episode. They may need to lower your medication dose to keep you safe.",

  "Provider did not decrease frequency of medication despite low blood sugar episodes.":
    "Report your low sugar episodes clearly to your provider. They may reduce how often you take certain medications.",

  "Provider did not stop any medication despite low blood sugar episodes.":
    "If you're experiencing frequent lows, insist that your doctor reviews all your medications. Some may need to be stopped or replaced.",

  "Provider did not suggest annual HbA1C test.":
    "Ask your doctor to check your HbA1C level — it shows your average blood sugar over 3 months and is the best measure of long-term diabetes control.",

  "Provider did not suggest annual Serum Lipid Profile.":
    "Request a lipid profile test. Diabetes increases the risk of heart disease, and monitoring cholesterol levels helps prevent complications.",

  "Provider did not suggest annual Kidney Function Test.":
    "Ask for a kidney function test (serum creatinine). Diabetes can silently damage your kidneys over time, and early detection allows for prevention.",

  "Provider did not suggest annual Urine routine and Albumin test.":
    "Request a urine albumin test. Protein in urine is an early sign of kidney damage from diabetes and can be treated if caught early.",

  "Provider did not suggest annual Eye examination.":
    "Get a comprehensive eye exam annually. Diabetes can damage the blood vessels in your eyes (diabetic retinopathy) and early treatment can prevent vision loss.",

  "Provider did not suggest annual ECG.":
    "Request an annual ECG. Diabetes significantly increases heart disease risk, and an ECG can detect heart problems early.",

  "Provider did not suggest annual Mono-filament test for neuropathy.":
    "Ask for a foot sensation test (monofilament test). Diabetes can cause nerve damage in your feet, leading to injuries you may not feel. Early detection prevents serious complications.",

  // ── HEALTHCARE SYSTEM BARRIERS ──

  "Facility is not equipped with required providers, labs, and pharmacy.":
    "Look into whether there is a better-equipped hospital, diabetes clinic, or government health center nearby that has a laboratory, pharmacy, and diabetes specialist.",

  "Does not get prescribed medicine regularly from the facility.":
    "If your facility runs out of medicines, ask your doctor for a 3-month prescription and identify backup pharmacies. Consider keeping a one-month extra supply at home.",

  "Has faced an interruption in medication supply.":
    "Keep a one-month buffer stock of essential medications at home. Ask your doctor about generic alternatives that are more widely available.",

  "Has faced an interruption in laboratory services.":
    "Identify 2-3 nearby laboratories as backups. Some government programs offer free or subsidized testing at certain centers.",

  "Is unable to purchase medicines without financial constraints.":
    "Explore government health schemes (like Ayushman Bharat), NGO-run clinics, or hospital social workers who can connect you with subsidized medicine programs and financial assistance.",

  "Discussed financial constraints with provider, but no alternate options were suggested.":
    "Ask specifically about generic medications, government schemes, and patient assistance programs. If your current provider cannot help, seek out a government hospital or charitable clinic.",

  "Has not discussed financial constraints with the care provider.":
    "Tell your doctor about your financial difficulties — they may not know unless you speak up. Many doctors can prescribe affordable generic alternatives or connect you with assistance programs.",
};

// ============================================================================
// CLINICAL FINDINGS GENERATOR
// ============================================================================

/**
 * Generate structured clinical findings from questionnaire data.
 * Pairs each barrier with a recommended solution for the LLM.
 */
export function generateClinicalFindings(
  profile: PatientProfile,
  factors: InertiaFactors,
  data: QuestionnaireData
): ClinicalFindings {
  const strengths = identifyStrengths(data);

  return {
    patient: {
      name: maskName(profile.name),
      age: profile.age,
      gender: profile.gender,
      occupation: profile.occupation,
      education: profile.education,
      bmi: profile.bmi,
      bmiCategory: profile.bmiCategory,
      diabetesDuration: profile.diabetesDuration,
      onMedications: profile.onMedications,
      medicationSource: profile.medicationSource,
      lastBloodTest: profile.lastBloodTest,
    },
    barrierSolutions: {
      patient: mapBarriersToSolutions(factors.patientRelated),
      provider: mapBarriersToSolutions(factors.providerRelated),
      healthcare: mapBarriersToSolutions(factors.healthcareRelated),
    },
    strengths,
  };
}

/**
 * Mask patient name for LLM privacy: "Arvind" → "AxxxxD"
 */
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

/**
 * Map a list of barrier strings to barrier→solution pairs.
 * Falls back to a generic solution if a barrier is not in the map.
 */
function mapBarriersToSolutions(barriers: string[]): BarrierSolution[] {
  return barriers.map(barrier => ({
    barrier,
    solution: BARRIER_SOLUTION_MAP[barrier] || "Discuss this specific issue with your healthcare provider for personalized guidance.",
  }));
}

// ============================================================================
// STRENGTHS IDENTIFICATION
// ============================================================================

function identifyStrengths(data: QuestionnaireData): string[] {
  const strengths: string[] = [];

  // Lifestyle
  if (data.q3_1 === 'Yes') strengths.push('Follows a recommended diet for diabetes.');
  if (data.q3_2 === 'Yes') strengths.push('Engages in regular physical activity (walking).');

  // Medication adherence
  if (data.q3_3 === 'Yes') strengths.push('Takes oral diabetes medications regularly.');
  if (data.q3_4 === 'Yes') strengths.push('Takes insulin injections regularly.');
  if (data.q3_4 === 'Not on Insulin') strengths.push('Not on insulin (may not require it currently).');
  if (data.q3_5 === 'Yes') strengths.push('Takes other prescribed medications regularly.');

  // No fears
  if (data.q3_61 === 'No' && data.q3_62 === 'No') strengths.push('No fears related to medication side effects or low blood sugar.');
  if (data.q3_63 === 'No' && data.q3_4 !== 'Not on Insulin') strengths.push('No fear of needles/injections.');

  // No treatment fatigue
  if (data.q3_71 === 'No' && data.q3_72 === 'No' && data.q3_73 === 'No' && data.q3_74 === 'No') {
    strengths.push('No treatment fatigue — coping well with long-term diabetes management.');
  }

  // Follows provider advice
  if (data.q7_1 === 'No' && data.q7_2 === 'No' && data.q7_3 === 'No' && data.q7_4 === 'No') {
    strengths.push('Follows all provider suggestions for lifestyle, medication, treatment, and monitoring.');
  }

  // Good provider communication
  if (data.q4_1 === 'Yes' && data.q4_2 === 'Yes' && data.q4_3 === 'Yes' && data.q4_8 === 'Yes' && data.q4_9 === 'Yes') {
    strengths.push('Healthcare provider communicates well — discusses blood sugar, diet, exercise, and follow-ups.');
  }

  // Annual screenings
  const completedScreenings: string[] = [];
  if (data.q5_1 === 'Yes') completedScreenings.push('HbA1C');
  if (data.q5_2 === 'Yes') completedScreenings.push('Lipid Profile');
  if (data.q5_3 === 'Yes') completedScreenings.push('Kidney Function');
  if (data.q5_4 === 'Yes') completedScreenings.push('Urine Test');
  if (data.q5_5 === 'Yes') completedScreenings.push('Eye Exam');
  if (data.q5_6 === 'Yes') completedScreenings.push('ECG');
  if (data.q5_7 === 'Yes') completedScreenings.push('Neuropathy Test');
  if (completedScreenings.length === 7) {
    strengths.push('All 7 annual screenings completed (HbA1C, Lipid, Kidney, Urine, Eye, ECG, Neuropathy).');
  } else if (completedScreenings.length > 0) {
    strengths.push(`Annual screenings completed: ${completedScreenings.join(', ')}.`);
  }

  // Blood sugar monitoring
  if (data.q2e_last_test === 'Preceding 3 months') strengths.push('Blood sugar tested within the last 3 months.');

  // Healthcare access
  if (data.q6_1 === 'Yes') strengths.push('Has access to a well-equipped healthcare facility.');
  if (data.q6_2 === 'Yes' && data.q6_3 === 'No') strengths.push('Gets medicines regularly with no supply interruptions.');
  if (data.q6_6 === 'Yes') strengths.push('Can afford medications without financial constraints.');

  return strengths;
}

// ============================================================================
// WEIGHTED THERAPEUTIC INERTIA SCORING (imported from ICMR_project)
// ============================================================================

const CLINICAL_WEIGHTS: Record<string, number> = {
  // PATIENT-RELATED FACTORS (PaRTI)
  irregular_diabetes_medication: 3,
  irregular_insulin: 3,
  no_blood_sugar_monitoring: 3,
  last_test_over_1_year: 3,
  poor_dietary_adherence: 2,
  no_physical_activity: 2,
  irregular_other_medications: 2,
  last_test_6_to_12_months: 2,
  no_self_monitoring: 2,
  partial_dietary_adherence: 1,
  limited_physical_activity: 1,
  last_test_3_to_6_months: 1,

  // PROVIDER-RELATED FACTORS (ProTI)
  no_treatment_intensification_discussion: 3,
  no_medication_adjustment_despite_high_sugar: 3,
  no_hypoglycemia_discussion: 3,
  inadequate_patient_education: 2,
  infrequent_follow_ups: 2,
  no_complication_screening: 2,
  no_lifestyle_counseling: 2,
  limited_communication: 1,
  no_goal_setting: 1,

  // HEALTHCARE SYSTEM FACTORS (HcTI)
  cannot_afford_medications: 3,
  no_access_to_healthcare: 3,
  medication_cost_barrier: 2,
  limited_facility_access: 2,
  no_specialist_available: 2,
  distance_to_facility: 1,
  limited_pharmacy_access: 1,
};

function calculateWeightedScore(factors: string[]): number {
  return (factors || []).reduce((sum, factor) => {
    const normalizedFactor = factor
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');
    const weight = CLINICAL_WEIGHTS[normalizedFactor] ?? 1;
    return sum + weight;
  }, 0);
}

/**
 * Calculate weighted therapeutic inertia scores (PaRTI, ProTI, HcTI, Total)
 * from identified inertia factors.
 */
export function calculateInertiaScores(factors: InertiaFactors): InertiaScores {
  const paRTI = calculateWeightedScore(factors?.patientRelated || []);
  const proTI = calculateWeightedScore(factors?.providerRelated || []);
  const hcTI = calculateWeightedScore(factors?.healthcareRelated || []);
  const total = paRTI + proTI + hcTI;
  return { paRTI, proTI, hcTI, total };
}

export function interpretScore(score: number, type: 'total' | 'individual'): {
  level: string;
  description: string;
} {
  if (type === 'total') {
    if (score === 0) return { level: 'Excellent', description: 'No therapeutic inertia detected' };
    if (score <= 5) return { level: 'Minimal', description: 'Few barriers to optimal diabetes control' };
    if (score <= 12) return { level: 'Moderate', description: 'Several barriers present requiring systematic intervention' };
    if (score <= 20) return { level: 'Significant', description: 'Multiple barriers present requiring comprehensive intervention' };
    return { level: 'Critical', description: 'Severe inertia requiring immediate comprehensive intervention' };
  } else {
    if (score === 0) return { level: 'None', description: 'No issues in this category' };
    if (score <= 3) return { level: 'Low', description: 'Minor issues present' };
    if (score <= 6) return { level: 'Moderate', description: 'Notable concerns requiring attention' };
    if (score <= 10) return { level: 'High', description: 'Significant issues requiring priority intervention' };
    return { level: 'Critical', description: 'Severe issues requiring urgent action' };
  }
}
