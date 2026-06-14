"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Loader2, CheckCircle2, AlertCircle, ArrowRight, BookOpen, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Breadcrumbs } from "@/components/layout";

const stages = [
  { key: "uploaded", label: "Queued", description: "Document uploaded, waiting to process..." },
  { key: "parsing", label: "Parsing Document", description: "Extracting text and structure from your file..." },
  { key: "outline", label: "Building Outline", description: "Identifying chapters, sections, and hierarchy..." },
  { key: "generating", label: "Generating Learning Content", description: "Creating Cornell notes, flashcards, quizzes, and practice problems..." },
  { key: "ready", label: "Complete!", description: "Your learning material is ready." },
];

export default function ProcessingPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [docStatus, setDocStatus] = useState<string>("uploaded");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [pollCount, setPollCount] = useState(0);

  useEffect(() => {
    if (!id) return;

    // Kick off processing if not already started
    fetch(`/api/process/${id}`, { method: "POST" }).catch(() => {});

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/process/${id}`);
        if (!res.ok) {
          // Fall back to document endpoint
          const docRes = await fetch(`/api/documents/${id}`);
          if (docRes.ok) {
            const doc = await docRes.json();
            setDocStatus(doc.status || "uploaded");
            setProgress(doc.progress || 0);
            setTitle(doc.title || "");
            if (doc.status === "ready") setProgress(100);
            else if (doc.status === "error") setError(doc.errorMessage || "Processing failed");
          }
          setPollCount((c) => c + 1);
          if (pollCount > 120) clearInterval(interval);
          return;
        }

        const data = await res.json();
        setDocStatus(data.status || "uploaded");
        setProgress(data.progress || 0);
        setTitle(data.title || "");
        setPollCount((c) => c + 1);

        if (data.status === "ready") {
          setProgress(100);
          clearInterval(interval);
        }
        if (data.status === "error") {
          setError(data.error || "Processing failed");
          clearInterval(interval);
        }
      } catch {
        setPollCount((c) => c + 1);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [id]);

  const currentStageIndex = stages.findIndex((s) => s.key === docStatus);
  if (currentStageIndex === -1 && docStatus === "generating") {
    // Map "generating" to the generating stage
  }

  const isComplete = docStatus === "ready";
  const isError = docStatus === "error";

  // Adjust stage index for "generating"
  const displayStageIndex = docStatus === "generating" ? 3 : currentStageIndex;

  return (
    <div className="max-w-2xl mx-auto">
      <Breadcrumbs />
      <h1 className="text-3xl font-bold mb-2">
        {isComplete ? "Processing Complete!" : isError ? "Processing Failed" : "Processing Document"}
      </h1>
      <p className="text-muted-foreground mb-2">
        {title && <span className="font-medium">{title}</span>}
      </p>
      <p className="text-muted-foreground mb-8">
        {isComplete
          ? "Your learning materials are ready. Start studying now."
          : "We're transforming your document into comprehensive learning materials. This may take a few minutes for large files."}
      </p>

      {/* Stage indicators */}
      <div className="space-y-3 mb-8">
        {stages.map((s, i) => {
          const isStageDone = isComplete ? true : i < displayStageIndex;
          const isStageCurrent = i === displayStageIndex && !isComplete && !isError;
          const isPending = i > displayStageIndex && !isComplete;

          return (
            <Card
              key={s.key}
              className={`transition-all duration-300
                ${isStageDone ? "border-green-200 dark:border-green-800 bg-green-50/30 dark:bg-green-950/10" : ""}
                ${isStageCurrent ? "border-primary shadow-sm" : ""}
                ${isPending || (isError && i > 0) ? "opacity-50" : ""}
              `}
            >
              <CardContent className="flex items-center gap-4 py-4">
                <div className="flex-shrink-0">
                  {isStageDone ? (
                    <CheckCircle2 className="h-6 w-6 text-green-500" />
                  ) : isStageCurrent ? (
                    <Loader2 className="h-6 w-6 text-primary animate-spin" />
                  ) : isError && i === 0 ? (
                    <XCircle className="h-6 w-6 text-destructive" />
                  ) : (
                    <div className="h-6 w-6 rounded-full border-2 border-muted-foreground/30" />
                  )}
                </div>
                <div className="flex-1">
                  <p
                    className={`font-medium ${
                      isStageDone ? "text-green-700 dark:text-green-400" : ""
                    }`}
                  >
                    {s.label}
                  </p>
                  {isStageCurrent && (
                    <p className="text-sm text-muted-foreground">{s.description}</p>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Progress bar */}
      {!isComplete && !isError && (
        <>
          <Progress value={progress} className="mb-2" />
          <p className="text-center text-sm text-muted-foreground mb-6">
            {progress}% complete
          </p>
        </>
      )}

      {/* Error state */}
      {isError && error && (
        <div className="flex items-start gap-3 rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive mb-6">
          <AlertCircle className="h-5 w-5 mt-0.5 flex-shrink-0" />
          <div>
            <p className="font-medium">Processing Error</p>
            <p className="whitespace-pre-wrap">{error}</p>
            <Button
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={async () => {
                setError("");
                setDocStatus("uploaded");
                setProgress(0);
                await fetch(`/api/process/${id}`, { method: "POST" });
              }}
            >
              Retry Processing
            </Button>
          </div>
        </div>
      )}

      {/* Done */}
      {isComplete && (
        <div className="text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <CheckCircle2 className="h-6 w-6 text-green-500" />
            <span className="text-lg font-semibold text-green-700 dark:text-green-400">
              All learning materials generated
            </span>
          </div>
          <Button size="lg" className="gap-2" onClick={() => router.push(`/study/${id}/overview`)}>
            <BookOpen className="h-5 w-5" />
            Start Studying
            <ArrowRight className="h-5 w-5" />
          </Button>
        </div>
      )}
    </div>
  );
}
