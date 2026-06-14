"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { BarChart3, Brain, Target, Clock, ArrowRight, BookOpen, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Breadcrumbs } from "@/components/layout";

export default function ReviewDashboardPage() {
  const params = useParams();
  const docId = params.documentId as string;
  const router = useRouter();

  const [progress, setProgress] = useState<any>(null);
  const [notes, setNotes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const [progRes, notesRes] = await Promise.all([
        fetch(`/api/documents/${docId}/progress`),
        fetch(`/api/documents/${docId}/notes`),
      ]);
      if (progRes.ok) setProgress(await progRes.json());
      if (notesRes.ok) setNotes(await notesRes.json());
      setLoading(false);
    }
    load();
  }, [docId]);

  if (loading) {
    return (
      <div>
        <Skeleton className="h-8 w-64 mb-4" />
        <Skeleton className="h-48 rounded-lg mb-6" />
      </div>
    );
  }

  return (
    <div>
      <Breadcrumbs />
      <h1 className="text-2xl font-bold mb-6">Review Dashboard</h1>

      {/* Stats */}
      {progress && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="flex items-center gap-3 py-4">
              <BarChart3 className="h-5 w-5 text-primary" />
              <div>
                <p className="text-2xl font-bold">{progress.percentComplete}%</p>
                <p className="text-xs text-muted-foreground">Complete</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 py-4">
              <Brain className="h-5 w-5 text-primary" />
              <div>
                <p className="text-2xl font-bold">{progress.masteredPages}</p>
                <p className="text-xs text-muted-foreground">Mastered</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 py-4">
              <Target className="h-5 w-5 text-primary" />
              <div>
                <p className="text-2xl font-bold">{progress.totalPages - progress.completedPages}</p>
                <p className="text-xs text-muted-foreground">Remaining</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 py-4">
              <Clock className="h-5 w-5 text-primary" />
              <div>
                <p className="text-2xl font-bold">{progress.totalPages}</p>
                <p className="text-xs text-muted-foreground">Total Pages</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Action buttons */}
      <div className="flex items-center gap-4 mb-8">
        <Link href={`/study/${docId}/flashcards`}>
          <Button variant="outline" className="gap-2">
            <Layers className="h-4 w-4" /> Study Flashcards
          </Button>
        </Link>
        <Link href={`/study/${docId}/quiz`}>
          <Button variant="outline" className="gap-2">
            <Brain className="h-4 w-4" /> Take Quiz
          </Button>
        </Link>
      </div>

      {/* Topic mastery */}
      <h2 className="text-lg font-semibold mb-4">Topic Mastery</h2>
      <div className="space-y-3">
        {notes.map((note: any, i: number) => (
          <Link key={note.id} href={`/study/${docId}/concept/${note.id}`}>
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="flex items-center gap-4 py-4">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-xs">
                  {i + 1}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <p className="font-medium text-sm">{note.title}</p>
                    <Badge variant="outline">{note.difficulty}</Badge>
                  </div>
                  <Progress value={Math.random() * 100} className="h-1.5" />
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
