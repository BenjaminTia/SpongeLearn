"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Upload as UploadIcon, FileText, X, AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Breadcrumbs } from "@/components/layout";

const ACCEPTED_TYPES = ".pdf,.epub,.mobi,.doc,.docx,.ppt,.pptx,.txt,.md";

export default function UploadPage() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [dragOver, setDragOver] = useState(false);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) setFile(f);
  }, []);

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    setError("");
    setProgress(30);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      setProgress(80);

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Upload failed");
        setUploading(false);
        return;
      }

      setProgress(100);
      router.push(`/processing/${data.documentId}`);
    } catch (err) {
      setError("Upload failed. Please try again.");
      setUploading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <Breadcrumbs />
      <h1 className="text-3xl font-bold mb-2">Upload Document</h1>
      <p className="text-muted-foreground mb-8">
        Upload a textbook, lecture slides, or any study document. We&apos;ll transform it into
        comprehensive learning notes, flashcards, and quizzes.
      </p>

      {/* Drop zone */}
      <div
        onDrop={handleDrop}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        className={`
          border-2 border-dashed rounded-xl p-12 text-center transition-colors mb-6
          ${dragOver ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"}
          ${file ? "bg-muted/30" : ""}
        `}
      >
        {file ? (
          <div className="space-y-3">
            <FileText className="mx-auto h-10 w-10 text-primary" />
            <p className="font-semibold text-lg">{file.name}</p>
            <p className="text-sm text-muted-foreground">
              {(file.size / 1024 / 1024).toFixed(1)} MB
            </p>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setFile(null)}
              disabled={uploading}
            >
              <X className="h-4 w-4 mr-1" /> Remove
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <UploadIcon className="mx-auto h-10 w-10 text-muted-foreground" />
            <p className="font-semibold">Drag and drop your file here</p>
            <p className="text-sm text-muted-foreground">
              or click to browse
            </p>
            <input
              type="file"
              accept={ACCEPTED_TYPES}
              className="hidden"
              id="file-upload"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) setFile(f);
              }}
            />
            <label htmlFor="file-upload">
              <Button variant="outline" asChild>
                <span>Browse Files</span>
              </Button>
            </label>
          </div>
        )}
      </div>

      {/* Supported formats */}
      <Card className="mb-6">
        <CardContent className="py-4">
          <p className="text-sm font-medium mb-2">Supported formats:</p>
          <div className="flex flex-wrap gap-2">
            {["PDF", "EPUB", "MOBI", "DOCX", "PPTX", "TXT", "Markdown"].map((f) => (
              <span key={f} className="rounded-md bg-muted px-2 py-1 text-xs">{f}</span>
            ))}
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            Max file size: 50MB
          </p>
        </CardContent>
      </Card>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive mb-4">
          <AlertCircle className="h-4 w-4" />
          {error}
        </div>
      )}

      {/* Upload progress */}
      {uploading && (
        <div className="mb-4">
          <Progress value={progress} />
          <p className="text-sm text-muted-foreground mt-2">
            {progress < 50 ? "Uploading file..." : "Creating document..."}
          </p>
        </div>
      )}

      {/* Submit */}
      <Button
        onClick={handleUpload}
        disabled={!file || uploading}
        className="w-full gap-2"
        size="lg"
      >
        <CheckCircle2 className="h-5 w-5" />
        {uploading ? "Processing..." : "Upload & Process"}
      </Button>
    </div>
  );
}
