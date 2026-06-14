"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ChevronLeft, ChevronRight, RotateCw, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Breadcrumbs } from "@/components/layout";

interface Flashcard {
  id: string;
  front: string;
  back: string;
  difficulty: string;
  reviewCount: number;
}

export default function FlashcardsPage() {
  const params = useParams();
  const docId = params.documentId as string;

  const [cards, setCards] = useState<Flashcard[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState<Set<string>>(new Set());
  const [unknown, setUnknown] = useState<Set<string>>(new Set());

  useEffect(() => {
    async function load() {
      const res = await fetch(`/api/documents/${docId}/flashcards`);
      if (res.ok) {
        const data = await res.json();
        // Shuffle cards
        setCards(data.sort(() => Math.random() - 0.5));
      }
      setLoading(false);
    }
    load();
  }, [docId]);

  function handleKnown() {
    const card = cards[currentIndex];
    setKnown(new Set([...known, card.id]));
    advanceCard();
  }

  function handleUnknown() {
    const card = cards[currentIndex];
    setUnknown(new Set([...unknown, card.id]));
    // Put unknown card back in queue later
    advanceCard();
  }

  function advanceCard() {
    setFlipped(false);
    if (currentIndex < cards.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  }

  function restart() {
    setCurrentIndex(0);
    setFlipped(false);
    setKnown(new Set());
    setUnknown(new Set());
    setCards((prev) => [...prev].sort(() => Math.random() - 0.5));
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <p className="text-muted-foreground">Loading flashcards...</p>
      </div>
    );
  }

  if (cards.length === 0) {
    return (
      <div>
        <Breadcrumbs />
        <div className="text-center py-20">
          <h1 className="text-2xl font-bold mb-2">No Flashcards Yet</h1>
          <p className="text-muted-foreground">
            Flashcards are generated after notes are created.
          </p>
        </div>
      </div>
    );
  }

  const card = cards[currentIndex];
  const progress = ((currentIndex) / cards.length) * 100;
  const isDone = currentIndex >= cards.length - 1 && flipped;

  return (
    <div>
      <Breadcrumbs />
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">Flashcards</h1>
        <div className="flex items-center gap-3">
          <Badge variant="outline">{known.size} known</Badge>
          <Badge variant="outline">{unknown.size} to review</Badge>
          <Button variant="ghost" size="sm" onClick={restart}>
            <RotateCw className="h-4 w-4 mr-1" /> Restart
          </Button>
        </div>
      </div>

      <Progress value={progress} className="mb-6" />
      <p className="text-center text-sm text-muted-foreground mb-8">
        Card {currentIndex + 1} of {cards.length}
      </p>

      {/* Flashcard */}
      {!isDone ? (
        <div className="flashcard-container max-w-xl mx-auto mb-6">
          <div
            className={`flashcard-inner cursor-pointer ${flipped ? "flipped" : ""}`}
            onClick={() => setFlipped(!flipped)}
          >
            <div className="flashcard-front">
              <Card className="min-h-[300px] flex items-center justify-center p-8">
                <div className="text-center">
                  <Badge className="mb-4">{card.difficulty}</Badge>
                  <p className="text-xl font-medium leading-relaxed">{card.front}</p>
                </div>
              </Card>
            </div>
            <div className="flashcard-back">
              <Card className="min-h-[300px] flex items-center justify-center p-8 bg-sponge-50 dark:bg-sponge-950">
                <div className="text-center">
                  <Badge className="mb-4" variant="outline">Answer</Badge>
                  <p className="text-lg leading-relaxed">{card.back}</p>
                </div>
              </Card>
            </div>
          </div>
        </div>
      ) : (
        <Card className="max-w-xl mx-auto mb-6">
          <CardContent className="py-12 text-center">
            <h2 className="text-xl font-bold mb-2">Session Complete!</h2>
            <p className="text-muted-foreground mb-4">
              Known: {known.size} &middot; Review needed: {unknown.size}
            </p>
            <Button onClick={restart}>Study Again</Button>
          </CardContent>
        </Card>
      )}

      {/* Action buttons */}
      {!isDone && flipped && (
        <div className="flex items-center justify-center gap-4">
          <Button
            variant="outline"
            size="lg"
            className="gap-2 border-red-200 hover:bg-red-50 dark:hover:bg-red-950/20"
            onClick={handleUnknown}
          >
            <XCircle className="h-5 w-5 text-red-500" />
            Need Review
          </Button>
          <Button
            size="lg"
            className="gap-2"
            onClick={handleKnown}
          >
            <CheckCircle2 className="h-5 w-5" />
            I Know This
          </Button>
        </div>
      )}

      {!flipped && !isDone && (
        <div className="text-center">
          <p className="text-sm text-muted-foreground">Tap the card to reveal the answer</p>
        </div>
      )}
    </div>
  );
}
