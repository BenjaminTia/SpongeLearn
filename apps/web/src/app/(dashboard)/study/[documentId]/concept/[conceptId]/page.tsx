"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ChevronLeft, ChevronRight, Eye, EyeOff, Brain, Lightbulb,
  AlertTriangle, BookOpen, HelpCircle, CheckCircle2, GraduationCap,
  ArrowRight, MessageCircle, CheckCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Breadcrumbs } from "@/components/layout";
import { TutorChat } from "@/components/study/tutor-chat";

interface NotePageData {
  id: string;
  title: string;
  difficulty: string;
  content: any;
  sourceRefs: any;
  sections: Array<{ id: string; sectionType: string; heading: string | null; content: string; orderIndex: number }>;
  flashcards: any[];
  quizQuestions: any[];
  practiceProblems: any[];
  concept: { title: string; description: string | null } | null;
}

export default function ConceptPage() {
  const params = useParams();
  const docId = params.documentId as string;
  const conceptId = params.conceptId as string;

  const [page, setPage] = useState<NotePageData | null>(null);
  const [allPages, setAllPages] = useState<Array<{ id: string; title: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [showHints, setShowHints] = useState<Record<number, boolean>>({});
  const [showSolutions, setShowSolutions] = useState<Record<number, boolean>>({});
  const [activeTab, setActiveTab] = useState("notes");
  const [docContent, setDocContent] = useState("");

  useEffect(() => {
    async function load() {
      const [pageRes, allRes, docRes] = await Promise.all([
        fetch(`/api/documents/${docId}/notes/${conceptId}`),
        fetch(`/api/documents/${docId}/notes`),
        fetch(`/api/documents/${docId}`),
      ]);
      if (pageRes.ok) setPage(await pageRes.json());
      if (allRes.ok) {
        const all = await allRes.json();
        setAllPages(all.map((p: any) => ({ id: p.id, title: p.title })));
      }
      if (docRes.ok) {
        const doc = await docRes.json();
        // Build context from parsed blocks
        const blocks = doc.parsedBlocks || [];
        setDocContent(blocks.map((b: any) => b.content).join("\n\n"));
      }
      setLoading(false);
    }
    load();
  }, [docId, conceptId]);

  const handleSaveToNotes = useCallback(async (question: string, answer: string) => {
    try {
      await fetch(`/api/documents/${docId}/notes/${conceptId}/append`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, answer }),
      });
    } catch (err) {
      console.error("Failed to save tutor QA:", err);
    }
  }, [docId, conceptId]);

  if (loading) {
    return (
      <div>
        <Skeleton className="h-8 w-64 mb-4" />
        <Skeleton className="h-[80vh] rounded-lg" />
      </div>
    );
  }

  if (!page) return <div className="p-8 text-center text-muted-foreground">Note page not found.</div>;

  const content = page.content as any;
  const currentIndex = allPages.findIndex((p) => p.id === conceptId);
  const prev = allPages[currentIndex - 1];
  const next = allPages[currentIndex + 1];

  return (
    <div className="flex gap-0 -mx-4 lg:-mx-0">
      {/* Main content: notes + tabs */}
      <div className="flex-1 min-w-0 px-4 lg:px-0">
        <Breadcrumbs />

      {/* Navigation header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link href={`/study/${docId}/overview`} className="text-sm text-muted-foreground hover:text-foreground">
              &larr; Back to Overview
            </Link>
          </div>
          <h1 className="text-2xl font-bold">{page.title}</h1>
          <Badge className="mt-1">{page.difficulty}</Badge>
        </div>
        {page.concept?.description && (
          <p className="text-sm text-muted-foreground max-w-md text-right">
            {page.concept.description}
          </p>
        )}
      </div>

      {/* Tab navigation */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-6">
        <TabsList>
          <TabsTrigger value="notes" className="gap-1">
            <BookOpen className="h-3.5 w-3.5" /> Cornell Notes
          </TabsTrigger>
          <TabsTrigger value="feynman" className="gap-1">
            <Brain className="h-3.5 w-3.5" /> Feynman
          </TabsTrigger>
          <TabsTrigger value="practice" className="gap-1">
            <GraduationCap className="h-3.5 w-3.5" /> Practice
          </TabsTrigger>
          <TabsTrigger value="recall" className="gap-1">
            <Lightbulb className="h-3.5 w-3.5" /> Recall
          </TabsTrigger>
        </TabsList>

        {/* Cornell Notes Tab */}
        <TabsContent value="notes">
          <div className="cornell-page rounded-lg border min-h-[600px]">
            {/* Cue Column */}
            <div className="cornell-cue">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">
                Cues
              </h3>
              {content?.cornell?.cues?.map((cue: string, i: number) => (
                <div key={i} className="mb-3 pb-3 border-b border-border last:border-0">
                  <p className="text-sm font-medium">{cue}</p>
                </div>
              ))}
              {(!content?.cornell?.cues || content.cornell.cues.length === 0) && (
                <p className="text-sm text-muted-foreground">Key terms and prompts appear here.</p>
              )}
            </div>

            {/* Notes Column */}
            <div className="cornell-notes">
              <h2 className="text-xl font-bold mb-6">{page.title}</h2>
              {content?.cornell?.notes?.map((note: any, i: number) => (
                <div key={i} className="mb-6">
                  <h3 className="text-lg font-semibold mb-2">{note.heading}</h3>
                  <div className="prose prose-sm dark:prose-invert max-w-none text-muted-foreground">
                    {note.content.split("\n").map((line: string, j: number) => (
                      <p key={j} className="mb-1">{line}</p>
                    ))}
                  </div>
                </div>
              ))}

              {/* Analogies */}
              {content?.analogies && content.analogies.length > 0 && (
                <div className="mt-8 p-4 rounded-lg bg-sponge-50 dark:bg-sponge-950 border border-sponge-200 dark:border-sponge-800">
                  <h3 className="font-semibold flex items-center gap-2 mb-3">
                    <Lightbulb className="h-4 w-4 text-sponge-600" /> Analogies
                  </h3>
                  {content.analogies.map((a: any, i: number) => (
                    <div key={i} className="mb-3 last:mb-0">
                      <p className="text-sm font-medium">{a.analogy}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Mapping: {a.mapping} &middot; Limitation: {a.limitation}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* Examples */}
              {content?.examples && content.examples.length > 0 && (
                <div className="mt-6">
                  <h3 className="font-semibold mb-3">Examples</h3>
                  {content.examples.map((ex: any, i: number) => (
                    <div key={i} className="mb-3 p-3 rounded-md border">
                      <Badge variant="outline" className="mb-1 text-xs">{ex.level}</Badge>
                      <p className="text-sm">{ex.example}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Misconceptions */}
              {content?.misconceptions && content.misconceptions.length > 0 && (
                <div className="mt-6 p-4 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
                  <h3 className="font-semibold flex items-center gap-2 mb-3">
                    <AlertTriangle className="h-4 w-4 text-amber-600" /> Common Misconceptions
                  </h3>
                  <ul className="space-y-2">
                    {content.misconceptions.map((m: string, i: number) => (
                      <li key={i} className="text-sm flex items-start gap-2">
                        <span className="text-amber-500 mt-0.5">&bull;</span>
                        {m}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Saved Tutor Q&A Sections */}
            {page.sections?.some((s) => s.sectionType === "tutor_qa") && (
              <div className="mt-6 p-4 rounded-lg bg-sponge-50 dark:bg-sponge-950 border border-sponge-200 dark:border-sponge-800">
                <h3 className="font-semibold flex items-center gap-2 mb-3">
                  <MessageCircle className="h-4 w-4 text-sponge-600" /> Tutor Q&A
                </h3>
                <div className="space-y-4">
                  {page.sections
                    .filter((s) => s.sectionType === "tutor_qa")
                    .map((section, i) => (
                      <div key={i} className="p-3 rounded-md bg-background/50 border">
                        {section.heading && (
                          <p className="text-sm font-medium text-primary mb-1">{section.heading}</p>
                        )}
                        <div className="text-sm text-muted-foreground whitespace-pre-wrap">
                          {section.content
                            .replace(/\*\*Student asked:\*\*/g, "")
                            .replace(/\*\*Tutor answered:\*\*/g, "")
                            .split("\n\n")
                            .filter(Boolean)
                            .map((para, j) => (
                              <p key={j} className={j === 0 ? "mb-2" : ""}>
                                {j === 0 && <span className="text-xs font-semibold text-muted-foreground">Q: </span>}
                                {j === 1 && <span className="text-xs font-semibold text-muted-foreground">A: </span>}
                                {para.trim()}
                              </p>
                            ))}
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Summary Section */}
            <div className="cornell-summary">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                Summary
              </h3>
              <p className="text-sm">{content?.cornell?.summary || "No summary available."}</p>
              {page.sourceRefs && (
                <div className="mt-2 pt-2 border-t border-border">
                  <p className="text-xs text-muted-foreground">
                    Source: {JSON.stringify(page.sourceRefs)}
                  </p>
                </div>
              )}
            </div>
          </div>
        </TabsContent>

        {/* Feynman Tab */}
        <TabsContent value="feynman">
          <div className="feynman-section">
            <h3 className="text-lg font-semibold flex items-center gap-2 mb-4">
              <Brain className="h-5 w-5 text-sponge-600" />
              Feynman Technique
            </h3>

            <div className="space-y-6">
              <div>
                <h4 className="font-medium text-sm text-muted-foreground uppercase mb-2">
                  Simple Explanation
                </h4>
                <p className="text-sm leading-relaxed">
                  {content?.feynman?.simpleExplanation || "Explain this concept as if teaching a complete beginner."}
                </p>
              </div>

              <div>
                <h4 className="font-medium text-sm text-muted-foreground uppercase mb-2">
                  Teach-Back Prompt
                </h4>
                <Card>
                  <CardContent className="py-4">
                    <p className="text-sm font-medium italic">
                      &ldquo;{content?.feynman?.teachBackPrompt || "Explain this concept in your own words."}&rdquo;
                    </p>
                  </CardContent>
                </Card>
              </div>

              <div>
                <h4 className="font-medium text-sm text-muted-foreground uppercase mb-2">
                  Common Gaps to Watch For
                </h4>
                <ul className="space-y-2">
                  {(content?.feynman?.gapsToWatch || []).map((gap: string, i: number) => (
                    <li key={i} className="text-sm flex items-start gap-2">
                      <HelpCircle className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                      {gap}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* Practice Tab */}
        <TabsContent value="practice">
          <div className="space-y-6">
            {/* Practice Problems */}
            {page.practiceProblems && page.practiceProblems.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <GraduationCap className="h-5 w-5" /> Practice Problems
                </h3>
                <div className="space-y-4">
                  {page.practiceProblems.map((prob: any, i: number) => (
                    <Card key={i}>
                      <CardContent className="py-4">
                        <p className="font-medium mb-3">{prob.problem}</p>

                        <div className="space-y-3">
                          <div>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setShowHints({ ...showHints, [i]: !showHints[i] })}
                            >
                              {showHints[i] ? <EyeOff className="h-3.5 w-3.5 mr-1" /> : <Eye className="h-3.5 w-3.5 mr-1" />}
                              {showHints[i] ? "Hide Hint" : "Show Hint"}
                            </Button>
                            {showHints[i] && (
                              <div className="mt-2 p-3 rounded-md bg-muted/50">
                                <p className="text-sm text-muted-foreground">{prob.hint}</p>
                              </div>
                            )}
                          </div>

                          <div>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setShowSolutions({ ...showSolutions, [i]: !showSolutions[i] })}
                            >
                              {showSolutions[i] ? <EyeOff className="h-3.5 w-3.5 mr-1" /> : <Eye className="h-3.5 w-3.5 mr-1" />}
                              {showSolutions[i] ? "Hide Solution" : "Show Solution"}
                            </Button>
                            {showSolutions[i] && (
                              <div className="mt-2 p-4 rounded-md bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800">
                                <h4 className="font-medium text-sm mb-2">Solution Steps:</h4>
                                <ol className="space-y-1 list-decimal list-inside text-sm">
                                  {prob.solutionSteps?.map((step: string, j: number) => (
                                    <li key={j} className="text-muted-foreground">{step}</li>
                                  ))}
                                </ol>
                                <p className="mt-3 font-semibold text-sm">
                                  Answer: {prob.finalAnswer}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* MCQ */}
            {page.quizQuestions && page.quizQuestions.length > 0 && (
              <div className="mt-8">
                <h3 className="text-lg font-semibold mb-4">Quick Quiz</h3>
                <div className="space-y-4">
                  {page.quizQuestions.map((q: any, i: number) => (
                    <QuizCard key={i} question={q} index={i} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </TabsContent>

        {/* Recall Tab */}
        <TabsContent value="recall">
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2 mb-4">
              <Lightbulb className="h-5 w-5" /> Active Recall
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              Try to answer these questions from memory. Click to reveal the answers.
            </p>

            {content?.recallQuestions?.map((q: string, i: number) => (
              <RecallCard key={i} question={q} />
            ))}

            {(!content?.recallQuestions || content.recallQuestions.length === 0) && (
              <Card>
                <CardContent className="py-8 text-center text-muted-foreground">
                  <MessageCircle className="mx-auto h-8 w-8 mb-2" />
                  Recall questions are being prepared.
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Bottom navigation */}
      <div className="flex items-center justify-between mt-8 pt-6 border-t">
        {prev ? (
          <Link href={`/study/${docId}/concept/${prev.id}`}>
            <Button variant="ghost" size="sm" className="gap-1">
              <ChevronLeft className="h-4 w-4" /> {prev.title}
            </Button>
          </Link>
        ) : <div />}
        <span className="text-sm text-muted-foreground">
          {currentIndex + 1} of {allPages.length}
        </span>
        {next ? (
          <Link href={`/study/${docId}/concept/${next.id}`}>
            <Button variant="ghost" size="sm" className="gap-1">
              {next.title} <ChevronRight className="h-4 w-4" />
            </Button>
          </Link>
        ) : <div />}
      </div>
      </div>

      {/* Tutor Chat Side Panel */}
      <div className="w-80 flex-shrink-0 border-l hidden xl:block">
        <TutorChat
          documentId={docId}
          notePageId={conceptId}
          noteTitle={page.title}
          documentContent={docContent}
          onSaveToNotes={handleSaveToNotes}
          className="h-[calc(100vh-4rem)] sticky top-0"
        />
      </div>
    </div>
  );
}

function QuizCard({ question, index }: { question: any; index: number }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);

  return (
    <Card>
      <CardContent className="py-4">
        <p className="font-medium mb-3">
          {index + 1}. {question.question}
        </p>
        {question.type === "mcq" && question.options ? (
          <div className="space-y-2">
            {question.options.map((opt: string, i: number) => {
              const isCorrect = opt === question.answer;
              const isSelected = selected === opt;
              return (
                <button
                  key={i}
                  onClick={() => { setSelected(opt); setRevealed(true); }}
                  className={`w-full text-left p-2 rounded-md text-sm border transition-colors
                    ${revealed && isCorrect ? "border-green-500 bg-green-50 dark:bg-green-950/20" : ""}
                    ${revealed && isSelected && !isCorrect ? "border-red-500 bg-red-50 dark:bg-red-950/20" : ""}
                    ${!revealed ? "hover:bg-muted" : ""}
                  `}
                >
                  {opt}
                  {revealed && isCorrect && <CheckCircle2 className="inline h-3.5 w-3.5 ml-2 text-green-500" />}
                </button>
              );
            })}
          </div>
        ) : (
          <div>
            {!revealed ? (
              <Button variant="outline" size="sm" onClick={() => setRevealed(true)}>
                Reveal Answer
              </Button>
            ) : (
              <div className="p-3 rounded-md bg-muted/50">
                <p className="text-sm font-medium">{question.answer}</p>
              </div>
            )}
          </div>
        )}
        {revealed && question.explanation && (
          <p className="text-xs text-muted-foreground mt-2">{question.explanation}</p>
        )}
      </CardContent>
    </Card>
  );
}

function RecallCard({ question }: { question: string }) {
  const [revealed, setRevealed] = useState(false);

  return (
    <Card>
      <CardContent className="py-4">
        <div className="flex items-start justify-between gap-4">
          <p className="font-medium">{question}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setRevealed(!revealed)}
          >
            {revealed ? "Got it" : "Try to answer"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
