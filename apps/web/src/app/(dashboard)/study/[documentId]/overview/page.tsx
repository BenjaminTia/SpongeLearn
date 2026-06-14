"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  BookOpen, Brain, Layers, Lightbulb, AlertTriangle,
  ChevronRight, BarChart3, FileText, GraduationCap, Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Breadcrumbs } from "@/components/layout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface DocData {
  id: string;
  title: string;
  sourceType: string;
  status: string;
  progress: number;
  notePages: any[];
  concepts: any[];
  flashcards: any[];
  quizzes: any[];
}

export default function DocumentOverviewPage() {
  const params = useParams();
  const router = useRouter();
  const docId = params.documentId as string;
  const [doc, setDoc] = useState<DocData | null>(null);
  const [progress, setProgress] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const [docRes, progRes] = await Promise.all([
        fetch(`/api/documents/${docId}`),
        fetch(`/api/documents/${docId}/progress`),
      ]);
      if (docRes.ok) setDoc(await docRes.json());
      if (progRes.ok) setProgress(await progRes.json());
      setLoading(false);
    }
    load();
  }, [docId]);

  if (loading) {
    return (
      <div>
        <Skeleton className="h-8 w-64 mb-4" />
        <Skeleton className="h-48 rounded-lg mb-6" />
        <Skeleton className="h-64 rounded-lg" />
      </div>
    );
  }

  if (!doc) return <div>Document not found.</div>;

  return (
    <div>
      <Breadcrumbs />
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">{doc.title}</h1>
          <div className="flex items-center gap-2 mt-2">
            <Badge>{doc.sourceType.toUpperCase()}</Badge>
            <Badge variant={doc.status === "ready" ? "default" : "secondary"}>
              {doc.status}
            </Badge>
          </div>
        </div>
        <div className="flex gap-2">
          <Link href={`/study/${docId}/quiz`}>
            <Button variant="outline" size="sm" className="gap-1">
              <GraduationCap className="h-4 w-4" /> Quiz
            </Button>
          </Link>
          <Link href={`/study/${docId}/flashcards`}>
            <Button variant="outline" size="sm" className="gap-1">
              <Layers className="h-4 w-4" /> Flashcards
            </Button>
          </Link>
        </div>
      </div>

      {/* Progress card */}
      {progress && (
        <Card className="mb-8">
          <CardContent className="py-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Study Progress</span>
              <span className="text-sm text-muted-foreground">{progress.percentComplete}%</span>
            </div>
            <Progress value={progress.percentComplete} className="mb-3" />
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{progress.completedPages} of {progress.totalPages} pages completed</span>
              <span>{progress.masteredPages} mastered</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <QuickStat icon={<BookOpen />} label="Note Pages" value={doc.notePages?.length || 0} />
        <QuickStat icon={<Brain />} label="Concepts" value={doc.concepts?.length || 0} />
        <QuickStat icon={<Layers />} label="Flashcards" value={doc.flashcards?.length || 0} />
        <QuickStat icon={<GraduationCap />} label="Quiz Questions" value={doc.quizzes?.[0]?.questions?.length || 0} />
      </div>

      {/* Note pages list */}
      <h2 className="text-xl font-semibold mb-4">Learning Notes</h2>
      {doc.notePages?.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            <Sparkles className="mx-auto h-8 w-8 mb-2" />
            Notes are being generated...
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {doc.notePages?.map((page: any, i: number) => (
            <Link key={page.id} href={`/study/${docId}/concept/${page.id}`}>
              <Card className="hover:shadow-md hover:border-primary/50 transition-all cursor-pointer group">
                <CardContent className="flex items-center gap-4 py-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary font-bold text-sm">
                    {i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium truncate">{page.title}</p>
                      <Badge variant="outline" className="text-xs">
                        {page.difficulty}
                      </Badge>
                    </div>
                    {page.concept?.description && (
                      <p className="text-sm text-muted-foreground truncate">
                        {page.concept.description}
                      </p>
                    )}
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function QuickStat({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 py-4">
        <div className="text-primary">{icon}</div>
        <div>
          <p className="text-2xl font-bold">{value}</p>
          <p className="text-xs text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}
