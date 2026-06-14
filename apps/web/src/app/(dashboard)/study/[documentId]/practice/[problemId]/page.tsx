"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Breadcrumbs } from "@/components/layout";
import Link from "next/link";

export default function PracticeProblemPage() {
  const params = useParams();
  const docId = params.documentId as string;
  const problemId = params.problemId as string;

  const [problem, setProblem] = useState<any>(null);
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [loading, setLoading] = useState(true);

  // This is a placeholder - in production, fetch the specific problem
  // For MVP, we show a generic practice page

  return (
    <div className="max-w-2xl mx-auto">
      <Breadcrumbs />
      <Link href={`/study/${docId}/overview`} className="text-sm text-muted-foreground hover:text-foreground mb-4 inline-block">
        &larr; Back to Overview
      </Link>

      <h1 className="text-2xl font-bold mb-6">Practice Problems</h1>

      <Card>
        <CardContent className="py-8 text-center">
          <GraduationCap className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
          <h2 className="text-lg font-semibold mb-2">Practice Mode</h2>
          <p className="text-muted-foreground mb-6">
            Practice problems are available within each concept page.
            Navigate to a concept to find worked problems with hints and solutions.
          </p>
          <Link href={`/study/${docId}/overview`}>
            <Button>Browse Concepts</Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
