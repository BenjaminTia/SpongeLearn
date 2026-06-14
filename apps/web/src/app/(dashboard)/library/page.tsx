"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FileText, Upload, BookOpen, MoreHorizontal, Trash2, RefreshCw,
  Search, Plus, Clock, ArrowUpDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { formatTimeAgo, formatBytes } from "@/lib/utils";
import { Breadcrumbs } from "@/components/layout";

interface Doc {
  id: string;
  title: string;
  sourceType: string;
  status: string;
  progress: number;
  pageCount: number | null;
  createdAt: string;
  conceptCount: number;
  noteCount: number;
  flashcardCount: number;
}

const statusConfig: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  uploaded: { label: "Uploaded", variant: "outline" },
  parsing: { label: "Parsing", variant: "secondary" },
  outline: { label: "Outlining", variant: "secondary" },
  generating: { label: "Generating", variant: "secondary" },
  ready: { label: "Ready", variant: "default" },
  error: { label: "Error", variant: "destructive" },
  regenerating: { label: "Regenerating", variant: "secondary" },
};

export default function LibraryPage() {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<"recent" | "title">("recent");
  const router = useRouter();

  useEffect(() => {
    fetchDocs();
  }, []);

  async function fetchDocs() {
    const res = await fetch("/api/documents");
    if (res.ok) {
      const data = await res.json();
      setDocs(data);
    }
    setLoading(false);
  }

  async function deleteDoc(id: string) {
    if (!confirm("Delete this document? All generated notes will be lost.")) return;
    await fetch(`/api/documents/${id}`, { method: "DELETE" });
    setDocs((prev) => prev.filter((d) => d.id !== id));
  }

  async function regenerateDoc(id: string) {
    await fetch(`/api/documents/${id}/regenerate`, { method: "POST" });
    fetchDocs();
  }

  const filtered = docs
    .filter((d) => d.title.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      if (sort === "recent") return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      return a.title.localeCompare(b.title);
    });

  return (
    <div>
      <Breadcrumbs />
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">My Library</h1>
          <p className="text-muted-foreground mt-1">
            {docs.length} document{docs.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Link href="/upload">
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            Upload New
          </Button>
        </Link>
      </div>

      {/* Search & Sort */}
      <div className="flex items-center gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search documents..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Button
          variant="outline"
          size="sm"
          className="gap-2"
          onClick={() => setSort(sort === "recent" ? "title" : "recent")}
        >
          <ArrowUpDown className="h-4 w-4" />
          {sort === "recent" ? "Recent" : "Title"}
        </Button>
      </div>

      {/* Document grid */}
      {loading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-48 rounded-lg" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20">
          <BookOpen className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">No documents yet</h3>
          <p className="text-muted-foreground mb-6">
            Upload your first textbook, slides, or study document to get started.
          </p>
          <Link href="/upload">
            <Button className="gap-2">
              <Upload className="h-4 w-4" />
              Upload Document
            </Button>
          </Link>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((doc) => (
            <Card key={doc.id} className="group hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <FileText className="h-8 w-8 text-primary/70" />
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => regenerateDoc(doc.id)}
                      title="Regenerate"
                    >
                      <RefreshCw className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive"
                      onClick={() => deleteDoc(doc.id)}
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <Link href={`/study/${doc.id}/overview`}>
                  <h3 className="font-semibold mb-1 line-clamp-2 hover:text-primary transition-colors">
                    {doc.title}
                  </h3>
                </Link>

                <div className="flex items-center gap-2 mb-3">
                  <Badge variant={statusConfig[doc.status]?.variant || "outline"}>
                    {statusConfig[doc.status]?.label || doc.status}
                  </Badge>
                  <span className="text-xs text-muted-foreground uppercase">{doc.sourceType}</span>
                </div>

                {doc.status !== "ready" && doc.status !== "error" && (
                  <Progress value={doc.progress} className="mb-3" />
                )}

                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {formatTimeAgo(doc.createdAt)}
                  </span>
                  {doc.status === "ready" && (
                    <span>
                      {doc.noteCount} notes &middot; {doc.flashcardCount} cards
                    </span>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
