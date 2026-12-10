import Header from "@/components/header";
import { QuestionnaireForm } from "@/components/questionnaire-form";

export default function QuestionnairePage() {
  return (
    <>
      <Header />
      <main className="flex-1 w-full">
        <div className="container mx-auto px-4 md:px-6 py-8 md:py-12">
            <div className="mx-auto max-w-3xl">
                <div className="space-y-2 text-center mb-8">
                    <h1 className="text-3xl font-bold tracking-tighter sm:text-4xl font-headline">Diabetes Management Questionnaire</h1>
                    <p className="text-muted-foreground">
                        Please answer the following questions to help us understand the factors affecting your diabetes management.
                    </p>
                </div>
                <QuestionnaireForm />
            </div>
        </div>
      </main>
    </>
  );
}
