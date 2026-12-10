import { z } from "zod";

const YesNo = z.enum(["Yes", "No"]);
const YesNoNA = z.enum(["Yes", "No", "Not applicable"]);

export const questionnaireSchema = z.object({
  // Section 1: General Information
  q1a_name: z.string().min(1, { message: "Name is required." }),
  q1b_age: z.union([z.string(), z.number()]).pipe(z.coerce.number().min(18, { message: "Age must be at least 18 years." }).max(120, { message: "Age must be 120 years or less." })),
  q1b_gender: z.enum(["Male", "Female", "Other"]),
  q1c_residence: z.string().min(1, { message: "Residence is required." }),
  q1d_education: z.enum([
    "Below 10th",
    "10th Pass",
    "12th Pass",
    "Diploma",
    "Undergraduate",
    "Postgraduate",
    "PhD / Doctorate",
  ], { message: "Education is required." }),
  q1e_occupation: z.string().min(1, { message: "Occupation is required." }),
  q1f_height: z.union([z.string(), z.number()]).pipe(z.coerce.number().min(50, { message: "Height must be at least 50 cm." }).max(250, { message: "Height must be 250 cm or less." })),
  q1g_weight: z.union([z.string(), z.number()]).pipe(z.coerce.number().min(10, { message: "Weight must be at least 10 kg." }).max(300, { message: "Weight must be 300 kg or less." })),

  // Section 2: Diabetes Mellitus-related questions
  q2a_has_diabetes: YesNo,
  q2b_duration: z.enum([
    "0 to 5 years",
    "5 to 10 years",
    "10 to 15 years",
    "15 to 20 years",
    "More than 20 years",
  ]),
  q2c_on_medicines: YesNo,
  q2c_i_med_source: z.enum([
    "Public sector",
    "Private sector",
    "Both public and private"
  ]).optional(),
  q2d_i_diet: YesNo.optional(),
  q2d_ii_activities: YesNo.optional(),
  q2e_last_test: z.enum([
    "Preceding 3 months",
    "3 months to 6 months",
    "6 months to 1 year",
    "More than 1 year",
  ]),

  // Section 3: Patient-related Therapeutic inertia (PaRTI)
  q3_1: z.enum(["Yes", "No/Partly follow"]),
  q3_2: z.enum(["Yes", "No/Partly follow", "Unable to walk"]),
  q3_3: z.enum(["Yes", "No/Partly follow"]),
  q3_4: z.enum(["Yes", "No/Partly follow", "Not on Insulin"]),
  q3_5: z.enum(["Yes", "No/Partly follow", "Not applicable"]),
  q3_61: YesNo,
  q3_62: YesNo,
  q3_63: z.enum(["Yes", "No", "Not applicable"]),
  q3_64: YesNo,
  q3_71: YesNo,
  q3_72: YesNo,
  q3_73: YesNo,
  q3_74: YesNo,

  // Section 4: Provider-related Therapeutic Inertia (ProTI)
  q4_1: YesNo,
  q4_2: YesNo,
  q4_3: YesNo,
  q4_4: YesNoNA,
  q4_5: YesNoNA,
  q4_6: YesNo,
  q4_7: YesNo,
  q4_8: YesNo,
  q4_9: YesNo,
  q4_101: YesNoNA.optional(),
  q4_102: YesNoNA.optional(),
  q4_103: YesNoNA.optional(),
  q4_111: YesNoNA.optional(),
  q4_112: YesNoNA.optional(),
  q4_113: YesNoNA.optional(),

  // Section 5: Provider-related Clinical Inertia
  q5_1: YesNo,
  q5_2: YesNo,
  q5_3: YesNo,
  q5_4: YesNo,
  q5_5: YesNo,
  q5_6: YesNo,
  q5_7: YesNo,

  // Section 6: Healthcare-related (HcTI)
  q6_1: YesNo,
  q6_2: YesNoNA,
  q6_3: YesNoNA,
  q6_4: YesNoNA,
  q6_6: YesNo,
  q6_7: z.enum([
    "Yes, but did not suggest any.",
    "Yes, suggested alternate options.",
    "No, not discussed.",
    "Not applicable",
  ]),

  // Section 7: Treatment hesitancy
  q7_1: YesNo,
  q7_2: YesNo,
  q7_3: YesNo,
  q7_4: YesNo,

  // Feedback fields for beta testing (optional text fields)
  feedback_step2: z.string().optional(),
  feedback_step3: z.string().optional(),
  feedback_step4: z.string().optional(),
  feedback_step5: z.string().optional(),
  feedback_step6: z.string().optional(),
  feedback_step7: z.string().optional(),
});

export type QuestionnaireData = z.infer<typeof questionnaireSchema>;

    