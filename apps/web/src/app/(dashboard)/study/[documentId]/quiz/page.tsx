"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { CheckCircle2, XCircle, Trophy, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Breadcrumbs } from "@/components/layout";

interface QuizQuestion {
  id: string;
  question: string;
  questionType: string;
  options: string[] | null;
  answer: string;
  explanation: string;
}

interface Quiz {
  id: string;
  title: string;
  questions: QuizQuestion[];
}

export default function QuizPage() {
  const params = useParams();
  const docId = params.documentId as string;

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const res = await fetch(`/api/documents/${docId}/quiz`);
      if (res.ok) setQuiz(await res.json());
      setLoading(false);
    }
    load();
  }, [docId]);

  function handleAnswer(index: number, answer: string) {
    if (revealed[index]) return;
    setAnswers({ ...answers, [index]: answer });
  }

  function revealAnswer(index: number) {
    setRevealed({ ...revealed, [index]: true });
  }

  function submitAll() {
    const newRevealed: Record<number, boolean> = {};
    quiz?.questions.forEach((_, i) => { newRevealed[i] = true; });
    setRevealed(newRevealed);
    setSubmitted(true);
  }

  function reset() {
    setAnswers({});
    setRevealed({});
    setSubmitted(false);
    setCurrentQ(0);
  }

  if (loading) {
    return <div className="flex items-center justify-center h-[60vh]"><p className="text-muted-foreground">Loading quiz...</p></div>;
  }

  if (!quiz) {
    return (
      <div>
        <Breadcrumbs />
        <div className="text-center py-20">
          <h1 className="text-2xl font-bold mb-2">No Quiz Available</h1>
          <p className="text-muted-foreground">Quiz is generated after notes are created.</p>
        </div>
      </div>
    );
  }

  const correctCount = quiz.questions.filter((q, i) => answers[i] === q.answer).length;
  const totalAnswered = Object.keys(answers).length;

  return (
    <div>
      <Breadcrumbs />
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">{quiz.title || "Quiz"}</h1>
          <p className="text-sm text-muted-foreground">{quiz.questions.length} questions</p>
        </div>
        <Button variant="outline" size="sm" onClick={reset}>
          <RotateCw className="h-4 w-4 mr-1" /> Retake
        </Button>
      </div>

      {!submitted && (
        <div className="mb-6">
          <Progress value={(totalAnswered / quiz.questions.length) * 100} />
          <p className="text-sm text-muted-foreground mt-1">{totalAnswered} of {quiz.questions.length} answered</p>
        </div>
      )}

      {submitted && (
        <Card className="mb-6 border-green-200 bg-green-50/30 dark:bg-green-950/10">
          <CardContent className="py-6 text-center">
            <Trophy className="mx-auto h-8 w-8 text-yellow-500 mb-2" />
            <h2 className="text-xl font-bold mb-1">
              {correctCount} / {quiz.questions.length} correct
            </h2>
            <p className="text-muted-foreground">
              {correctCount === quiz.questions.length
                ? "Perfect score!"
                : correctCount >= quiz.questions.length * 0.7
                ? "Great job!"
                : "Keep studying and try again!"}
            </p>
          </CardContent>
        </Card>
      )}

      <div className="space-y-4">
        {quiz.questions.map((q, i) => {
          const userAnswer = answers[i];
          const isCorrect = userAnswer === q.answer;
          const showResult = revealed[i];

          return (
            <Card key={q.id}>
              <CardContent className="py-4">
                <div className="flex items-start gap-3">
                  <span className="font-bold text-muted-foreground pt-0.5">{i + 1}.</span>
                  <div className="flex-1">
                    <p className="font-medium mb-3">{q.question}</p>

                    {q.questionType === "mcq" && q.options ? (
                      <div className="space-y-2">
                        {q.options.map((opt, j) => (
                          <button
                            key={j}
                            onClick={() => handleAnswer(i, opt)}
                            className={`w-full text-left p-2.5 rounded-md text-sm border transition-colors
                              ${userAnswer === opt ? "ring-2 ring-primary" : "hover:bg-muted"}
                              ${showResult && opt === q.answer ? "border-green-500 bg-green-50 dark:bg-green-950/20" : ""}
                              ${showResult && userAnswer === opt && opt !== q.answer ? "border-red-500 bg-red-50 dark:bg-red-950/20" : ""}
                            `}
                            disabled={submitted}
                          >
                            <div className="flex items-center justify-between">
                              <span>{opt}</span>
                              {showResult && opt === q.answer && <CheckCircle2 className="h-4 w-4 text-green-500" />}
                              {showResult && userAnswer === opt && opt !== q.answer && <XCircle className="h-4 w-4 text-red-500" />}
                            </div>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <textarea
                          className="w-full p-3 rounded-md border text-sm min-h-[80px] resize-y"
                          placeholder="Type your answer..."
                          value={userAnswer || ""}
                          onChange={(e) => handleAnswer(i, e.target.value)}
                          disabled={submitted}
                        />
                      </div>
                    )}

                    {!showResult && userAnswer && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="mt-2"
                        onClick={() => revealAnswer(i)}
                      >
                        Check Answer
                      </Button>
                    )}

                    {showResult && (
                      <div className={`mt-3 p-3 rounded-md text-sm ${isCorrect ? "bg-green-50 dark:bg-green-950/20 border border-green-200" : "bg-red-50 dark:bg-red-950/20 border border-red-200"}`}>
                        <p className="font-medium">{isCorrect ? "Correct!" : "Incorrect"}</p>
                        <p className="mt-1">Answer: {q.answer}</p>
                        {q.explanation && <p className="mt-1 text-muted-foreground">{q.explanation}</p>}
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {!submitted && Object.keys(answers).length === quiz.questions.length && (
        <div className="mt-6 text-center">
          <Button size="lg" onClick={submitAll}>
            Submit All Answers
          </Button>
        </div>
      )}
    </div>
  );
}
