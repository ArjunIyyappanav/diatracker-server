import { ClinicalFindings, type PatientProfile, type InertiaFactors } from "./decision-tree";
import { QuestionnaireData } from "./schema";
import { callLlm, resolveLlmConfig } from "./llm-config";

const SYSTEM_PROMPT = `You are a clinical report writer for the DiaTracker Insights diabetes management application (co-developed by ICMR-NIE & VIT).

You will receive:
1. Complete patient profile (age, gender, residence, education, occupation, height, weight, BMI & category)
2. Full structured questionnaire answers across ALL 7 sections
3. Identified therapeutic inertia barriers (with clinical solutions) and patient strengths

YOUR TASK:
Write a comprehensive, warm, empathetic 1-page Personalized Recommendations report that addresses ALL 7 sections of the questionnaire — even when the patient has few or zero barriers.

OUTPUT FORMAT (strictly follow):
---RECOMMENDATIONS---
• [Bullet 1 — Greeting, Profile & BMI (Section 1): Greet the patient by name once, acknowledge their age/occupation context, and give tailored weight/BMI guidance.]
• [Bullet 2 — Diabetes History, Medicines & Blood Sugar Testing (Section 2): Address diabetes duration, medication source, and how recently blood sugar was tested.]
• [Bullet 3 — Diet & Physical Activity (Sections 2 & 3): Address diabetes diet adherence and walking/exercise habits with practical advice.]
• [Bullet 4 — Oral Medicines, Insulin & Other Conditions (Section 3): Address regularity of oral diabetes tablets, insulin injections (or note if not on insulin), and medicines for other illnesses.]
• [Bullet 5 — Medication Fears & Long-Term Adherence (Section 3): Address fears (side effects, low blood sugar, needles) and treatment fatigue/duration/multiple pills.]
• [Bullet 6 — Care Provider Discussions & Treatment Adjustments (Section 4): Address provider counseling on high/low sugars, diet/walking motivation, dose intensification/reduction, and follow-up visits.]
• [Bullet 7 — Annual Complication Screenings (Section 5): Explicitly cover all 7 annual tests — HbA1c, Serum Lipid Profile, Kidney Function, Urine Routine/Albumin, Eye Exam, ECG, and Mono-filament Foot Neuropathy test — praising completed tests and flagging any missed ones.]
• [Bullet 8 — Healthcare Facility, Supply & Financial Access (Section 6): Address facility equipment, medicine/lab continuity, and financial affordability or discussion with the provider.]
• [Bullet 9 — Follow-Through & Action Plan (Section 7): Address following provider suggestions for lifestyle, medication compliance, treatment changes, and frequent monitoring, ending with a clear encouraging 3-month next step.]

STRICT RULES:
- Produce EXACTLY 9 concise bullets (one per area above) totaling roughly 320–400 words so the recommendations fit cleanly on ONE page.
- Each bullet must be 2–3 tight, clear sentences.
- ALWAYS write in second person ("you", "your doctor").
- Use the patient's name ONLY in Bullet 1 as a greeting. Do NOT repeat the name in later bullets.
- Never invent specific drug names or dosages.
- Adapt tone and language clarity to the patient's education level and daily work/life context.
- Every barrier in barrierSolutions MUST be addressed in its corresponding section bullet, and every positive habit/strength MUST be acknowledged and reinforced.
- Use "•" as the bullet prefix with a blank line between bullets.`;

function buildFullQuestionnaireContext(
  findings: ClinicalFindings,
  data: QuestionnaireData
): string {
  const allBarrierSolutions = [
    ...findings.barrierSolutions.patient,
    ...findings.barrierSolutions.provider,
    ...findings.barrierSolutions.healthcare,
  ];

  const questionnaireSummary = {
    section1_profile: {
      name: findings.patient.name,
      age: data.q1b_age,
      gender: data.q1b_gender,
      residence: data.q1c_residence,
      education: data.q1d_education,
      occupation: data.q1e_occupation,
      heightCm: data.q1f_height,
      weightKg: data.q1g_weight,
      bmi: findings.patient.bmi,
      bmiCategory: findings.patient.bmiCategory,
    },
    section2_diabetesHistory: {
      hasDiabetes: data.q2a_has_diabetes,
      duration: data.q2b_duration,
      onMedicines: data.q2c_on_medicines,
      medicationSource: data.q2c_i_med_source || "Not specified",
      followsDiet: data.q2d_i_diet || "Not specified",
      physicalActivities: data.q2d_ii_activities || "Not specified",
      lastBloodSugarTest: data.q2e_last_test,
    },
    section3_patientAdherenceAndFears: {
      followsDiabetesDiet: data.q3_1,
      regularWalking: data.q3_2,
      regularDiabetesMeds: data.q3_3,
      regularInsulin: data.q3_4,
      regularOtherConditionMeds: data.q3_5,
      fearOfSideEffects: data.q3_61,
      fearOfLowBloodSugar: data.q3_62,
      fearOfNeedles: data.q3_63,
      fearAffectsAdherence: data.q3_64,
      longDurationAffectsAdherence: data.q3_71,
      multipleIllnessesAffectAdherence: data.q3_72,
      multipleMedsAffectAdherence: data.q3_73,
      longStandingTreatmentAffectsAdherence: data.q3_74,
    },
    section4_providerCommunication: {
      discussedHighLowSugar: data.q4_1,
      advisedDiabetesDiet: data.q4_2,
      advisedRegularWalking: data.q4_3,
      discussedIntensificationForHighSugar: data.q4_4,
      discussedReductionForLowSugar: data.q4_5,
      heldBackDueToComplicationRisk: data.q4_6,
      suggestedRepeatTestForDoubtfulValues: data.q4_7,
      motivatedLifestyleAndMeds: data.q4_8,
      suggestedRegularFollowUps: data.q4_9,
      highSugarDoseIncreased: data.q4_101 || "Not applicable",
      highSugarFreqIncreased: data.q4_102 || "Not applicable",
      highSugarNewDrugAdded: data.q4_103 || "Not applicable",
      lowSugarDoseDecreased: data.q4_111 || "Not applicable",
      lowSugarFreqDecreased: data.q4_112 || "Not applicable",
      lowSugarDrugStopped: data.q4_113 || "Not applicable",
    },
    section5_annualScreenings: {
      hba1c: data.q5_1,
      serumLipidProfile: data.q5_2,
      kidneyFunctionTest: data.q5_3,
      urineRoutineAndAlbumin: data.q5_4,
      eyeExam: data.q5_5,
      ecg: data.q5_6,
      monofilamentNeuropathyTest: data.q5_7,
    },
    section6_healthcareAccess: {
      facilityWellEquipped: data.q6_1,
      getsPrescribedMedsRegularly: data.q6_2,
      medSupplyInterruption: data.q6_3,
      labServiceInterruption: data.q6_4,
      canAffordMedsWithoutConstraint: data.q6_6,
      financialConstraintsDiscussed: data.q6_7,
    },
    section7_treatmentHesitancy: {
      didNotFollowLifestyleAdvice: data.q7_1,
      didNotFollowMedComplianceAdvice: data.q7_2,
      didNotFollowTreatmentModification: data.q7_3,
      didNotFollowFrequentMonitoring: data.q7_4,
    },
  };

  return JSON.stringify({
    questionnaire: questionnaireSummary,
    barrierSolutions: allBarrierSolutions,
    strengths: findings.strengths,
  });
}

function parseReportResponse(text: string): { summary: string; recommendations: string } {
  const recsMatch = text.match(/---RECOMMENDATIONS---\s*([\s\S]*?)$/);
  const recommendations = recsMatch?.[1]?.trim() || text.trim();
  return { summary: '', recommendations };
}

/**
 * Deterministic 1-page clinical report generator covering ALL 7 questionnaire sections.
 * Used when no LLM is configured or if the LLM request fails.
 */
function buildComprehensiveRuleBasedReport(
  profile: PatientProfile,
  data: QuestionnaireData
): { summary: string; recommendations: string; generatedBy: 'rule-based' } {
  const bullets: string[] = [];

  // 1. Profile & BMI (Section 1)
  const bmiGuidance =
    profile.bmiCategory === 'Normal'
      ? `Your BMI of ${profile.bmi} (${profile.bmiCategory}) is in the healthy range — maintain balanced portions and daily movement to keep it steady.`
      : profile.bmiCategory === 'Underweight'
      ? `Your BMI of ${profile.bmi} (${profile.bmiCategory}) is below the healthy range — consult your doctor or dietitian for nutrient-rich meals that support steady blood sugars.`
      : `Your BMI of ${profile.bmi} (${profile.bmiCategory}) is above the optimal range — gradual weight management through portion control and regular activity will significantly improve insulin sensitivity.`;
  bullets.push(
    `• ${profile.name}, thank you for completing your DiaTracker assessment (age ${profile.age}, ${profile.occupation}). ${bmiGuidance}`
  );

  // 2. Diabetes History & Monitoring (Section 2)
  const testAdvice =
    data.q2e_last_test === 'Preceding 3 months'
      ? `You have stayed up to date by checking your blood sugar within the preceding 3 months — keep repeating tests every 3 months.`
      : `Since your last blood sugar test was ${data.q2e_last_test.toLowerCase()}, schedule an updated fasting, post-meal, and HbA1c test soon to track your current control.`;
  bullets.push(
    `• With a diabetes duration of ${data.q2b_duration} (${data.q2c_on_medicines === 'Yes' ? `currently on medications via ${profile.medicationSource.toLowerCase()}` : 'not currently on diabetes medications'}), consistent monitoring is essential. ${testAdvice}`
  );

  // 3. Diet & Physical Activity (Sections 2 & 3)
  const dietPart =
    data.q3_1 === 'Yes'
      ? 'You are doing well following your diabetes diet — continue emphasizing high-fiber vegetables, whole grains, and controlled meal portions.'
      : 'Work with your doctor or dietitian on a practical diabetes meal plan that cuts sugary foods and refined carbs while increasing vegetables and whole grains.';
  const walkPart =
    data.q3_2 === 'Yes'
      ? 'Keep up your regular walking habit, aiming for at least 30 minutes of brisk walking on 5 days each week.'
      : data.q3_2 === 'Unable to walk'
      ? 'Because walking is difficult, ask your doctor or physiotherapist about safe seated or chair-based arm, stretching, and breathing exercises.'
      : 'Start with a 10-minute walk after one meal daily and gradually build up to 30 minutes of brisk walking most days of the week.';
  bullets.push(`• ${dietPart} ${walkPart}`);

  // 4. Medication, Insulin & Other Conditions (Section 3)
  const medNotes: string[] = [];
  if (data.q3_3 === 'Yes') {
    medNotes.push('You are taking your diabetes tablets regularly, which is one of the strongest protectors against complications.');
  } else {
    medNotes.push('Use daily phone alarms, a pill organizer, or family reminders so you take every diabetes tablet on schedule.');
  }
  if (data.q3_4 === 'Yes') {
    medNotes.push('Continue your regular insulin schedule and proper injection rotation.');
  } else if (data.q3_4 === 'No/Partly follow') {
    medNotes.push('Discuss any insulin timing or comfort issues with your doctor — modern pen devices can make daily dosing much easier.');
  } else {
    medNotes.push('Since you are not currently on insulin, maintaining strong oral medication adherence helps preserve long-term control.');
  }
  if (data.q3_5 === 'No/Partly follow') {
    medNotes.push('Keep medicines for other health conditions in the same weekly organizer so none are missed.');
  }
  bullets.push(`• ${medNotes.join(' ')}`);

  // 5. Fears & Long-Term Treatment Fatigue (Section 3)
  const fearItems: string[] = [];
  if (data.q3_61 === 'Yes') fearItems.push('medication side effects');
  if (data.q3_62 === 'Yes') fearItems.push('low blood sugar episodes');
  if (data.q3_63 === 'Yes') fearItems.push('needles/injections');
  const fatigueItems: string[] = [];
  if (data.q3_71 === 'Yes') fatigueItems.push('long diabetes duration');
  if (data.q3_72 === 'Yes') fatigueItems.push('associated illnesses');
  if (data.q3_73 === 'Yes') fatigueItems.push('multiple medications');
  if (data.q3_74 === 'Yes') fatigueItems.push('long-standing treatment');

  if (fearItems.length === 0 && fatigueItems.length === 0) {
    bullets.push(
      `• You reported no medication fears or treatment fatigue, which shows strong emotional resilience in managing diabetes over the long term. Keep sharing any new side effects or worries early with your doctor so your routine stays comfortable.`
    );
  } else {
    const parts: string[] = [];
    if (fearItems.length > 0) {
      parts.push(`Talk openly with your doctor about your concerns regarding ${fearItems.join(', ')} — most issues can be safely resolved with dose adjustments or simpler options.`);
    }
    if (fatigueItems.length > 0) {
      parts.push(`Managing fatigue from ${fatigueItems.join(', ')} is very common; ask whether combination pills or fewer daily dosing times can simplify your routine.`);
    }
    bullets.push(`• ${parts.join(' ')}`);
  }

  // 6. Provider Communication & Treatment Adjustments (Section 4)
  const providerGaps: string[] = [];
  if (data.q4_1 === 'No') providerGaps.push('explaining high/low blood sugar targets');
  if (data.q4_2 === 'No') providerGaps.push('strict diabetes diet guidance');
  if (data.q4_3 === 'No') providerGaps.push('regular walking guidance');
  if (data.q4_4 === 'No') providerGaps.push('intensifying treatment for high sugars');
  if (data.q4_5 === 'No') providerGaps.push('reducing doses for low sugars');
  if (data.q4_8 === 'No') providerGaps.push('lifestyle motivation before treatment changes');
  if (data.q4_9 === 'No') providerGaps.push('scheduling regular follow-up visits');

  if (providerGaps.length === 0 && data.q4_6 === 'No' && data.q4_7 === 'No') {
    bullets.push(
      `• Your care provider has communicated clearly on blood sugar targets, diet, walking, timely treatment adjustments, and regular follow-ups. Continue bringing your home sugar readings and questions to every visit so your plan stays well calibrated.`
    );
  } else {
    const gapText =
      providerGaps.length > 0
        ? `At your next consultation, proactively ask your provider about ${providerGaps.slice(0, 4).join(', ')}.`
        : 'Continue collaborating closely with your care provider on timely treatment adjustments.';
    const extraText =
      data.q4_6 === 'Yes'
        ? ' If intensification was paused due to complication risks, ask for a clear risk-benefit explanation or specialist review.'
        : data.q4_7 === 'Yes'
        ? ' Complete any requested repeat blood sugar tests promptly at a reliable lab so treatment decisions are accurate.'
        : ' Request a structured 1-to-3-month follow-up schedule.';
    bullets.push(`• ${gapText}${extraText}`);
  }

  // 7. Annual Complication Screenings (Section 5)
  const screeningChecks: Array<[string, string]> = [
    ['HbA1c', data.q5_1],
    ['Serum Lipid Profile', data.q5_2],
    ['Kidney Function Test', data.q5_3],
    ['Urine Routine & Albumin', data.q5_4],
    ['Eye Exam', data.q5_5],
    ['ECG', data.q5_6],
    ['Mono-filament Foot Neuropathy Test', data.q5_7],
  ];
  const doneTests = screeningChecks.filter(([, v]) => v === 'Yes').map(([k]) => k);
  const missedTests = screeningChecks.filter(([, v]) => v === 'No').map(([k]) => k);

  if (missedTests.length === 0) {
    bullets.push(
      `• Excellent preventive care — all 7 recommended annual diabetes screenings (${doneTests.join(', ')}) have been advised. Keep tracking their dates every year to catch any eye, kidney, heart, or nerve changes early.`
    );
  } else {
    const doneNote =
      doneTests.length > 0 ? `You have covered ${doneTests.join(', ')}, which is a great start. ` : '';
    bullets.push(
      `• ${doneNote}Ask your doctor to schedule the remaining annual screenings (${missedTests.join(', ')}) to proactively protect your eyes, kidneys, heart, and feet.`
    );
  }

  // 8. Healthcare Facility, Supply & Financial Access (Section 6)
  const accessGaps: string[] = [];
  if (data.q6_1 === 'No') accessGaps.push('finding a facility with complete doctor, lab, and pharmacy support');
  if (data.q6_2 === 'No' || data.q6_3 === 'Yes') accessGaps.push('keeping a backup pharmacy and 1-month medicine buffer to avoid supply interruptions');
  if (data.q6_4 === 'Yes') accessGaps.push('identifying a backup diagnostic laboratory');
  if (data.q6_6 === 'No') accessGaps.push('asking about affordable generic medicines, Jan Aushadhi/government clinics, or assistance schemes');

  if (accessGaps.length === 0) {
    bullets.push(
      `• You have reliable access to a well-equipped healthcare facility, uninterrupted laboratory and medicine supply, and affordable prescriptions. Maintain a small extra stock of essential tablets before travel or holidays to prevent any missed doses.`
    );
  } else {
    bullets.push(
      `• To avoid care gaps, focus on ${accessGaps.join('; ')}. Discussing logistics and medication affordability openly with your care provider helps build a sustainable long-term plan.`
    );
  }

  // 9. Treatment Hesitancy & 3-Month Action Plan (Section 7)
  const hesitancyItems: string[] = [];
  if (data.q7_1 === 'Yes') hesitancyItems.push('lifestyle modification');
  if (data.q7_2 === 'Yes') hesitancyItems.push('medication compliance');
  if (data.q7_3 === 'Yes') hesitancyItems.push('treatment modifications');
  if (data.q7_4 === 'Yes') hesitancyItems.push('frequent blood sugar monitoring');

  if (hesitancyItems.length === 0) {
    bullets.push(
      `• You consistently follow your provider's guidance across lifestyle, medication compliance, treatment updates, and regular monitoring — keep this momentum going. Plan your next routine check-up and blood sugar review within 3 months to maintain steady long-term diabetes control.`
    );
  } else {
    bullets.push(
      `• Over the next 3 months, prioritize working with your doctor on the suggestions you found hardest to follow (${hesitancyItems.join(', ')}). Start with one realistic daily habit this week and review your progress together at your next follow-up visit.`
    );
  }

  return {
    summary: '',
    recommendations: bullets.join('\n\n'),
    generatedBy: 'rule-based',
  };
}

/**
 * Main report generation function.
 * Uses configured LLM (Gemini / Groq / OpenAI / Ollama) to generate a 1-page personalized
 * report addressing all 7 questionnaire sections, with a comprehensive 1-page clinical fallback.
 */
export async function generateReport(
  findings: ClinicalFindings,
  profile: PatientProfile,
  factors: InertiaFactors,
  data: QuestionnaireData
): Promise<{ summary: string; recommendations: string; generatedBy: 'llm' | 'rule-based' }> {
  const llm = resolveLlmConfig();
  if (!llm.isConfigured) {
    return buildComprehensiveRuleBasedReport(profile, data);
  }

  try {
    const content = await callLlm({
      systemPrompt: SYSTEM_PROMPT,
      messages: [
        { role: 'user', content: buildFullQuestionnaireContext(findings, data) },
      ],
      temperature: 0.5,
      maxTokens: 2048,
    });

    const report = parseReportResponse(content);
    const maskedName = findings.patient.name;
    const realName = profile.name;

    let summary = report.summary;
    let recommendations = report.recommendations;

    const cleanRealName = realName.trim().replace(/\s+/g, ' ');
    const cleanMaskedName = maskedName.trim().replace(/\s+/g, ' ');

    if (cleanMaskedName && cleanRealName) {
      summary = summary.replace(new RegExp(cleanMaskedName, 'gi'), cleanRealName);
      recommendations = recommendations.replace(new RegExp(cleanMaskedName, 'gi'), cleanRealName);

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

    // Safety guard: if LLM returned an unexpectedly short output, use comprehensive 1-page report
    if (!recommendations || recommendations.split('•').filter(Boolean).length < 4) {
      return buildComprehensiveRuleBasedReport(profile, data);
    }

    return {
      summary,
      recommendations,
      generatedBy: 'llm',
    };
  } catch (error) {
    console.error('LLM report generation failed, using comprehensive clinical fallback:', (error as Error).message);
    return buildComprehensiveRuleBasedReport(profile, data);
  }
}
