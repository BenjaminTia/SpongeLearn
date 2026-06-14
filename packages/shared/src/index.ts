import { z } from "zod";

// ========================
// Document & Upload Types
// ========================

export const SourceType = z.enum([
  "pdf", "epub", "mobi", "doc", "docx", "ppt", "pptx", "txt", "md",
]);
export type SourceType = z.infer<typeof SourceType>;

export const DocumentStatus = z.enum([
  "uploaded", "parsing", "outline", "generating",
  "ready", "error", "regenerating",
]);
export type DocumentStatus = z.infer<typeof DocumentStatus>;

export const ParseJobStage = z.enum([
  "parsing", "outline", "concepts", "notes", "retention", "complete",
]);
export type ParseJobStage = z.infer<typeof ParseJobStage>;

export const JobStatus = z.enum(["pending", "running", "completed", "failed"]);
export type JobStatus = z.infer<typeof JobStatus>;

// ========================
// Learning Types
// ========================

export const DifficultyLevel = z.enum(["beginner", "standard", "advanced"]);
export type DifficultyLevel = z.infer<typeof DifficultyLevel>;

export const SectionType = z.enum([
  "cornell_cues", "cornell_notes", "summary", "feynman",
  "analogy", "example", "misconception", "recall_prompt", "tutor_qa",
]);
export type SectionType = z.infer<typeof SectionType>;

export const QuestionType = z.enum(["mcq", "short_answer", "application"]);
export type QuestionType = z.infer<typeof QuestionType>;

export const StudyMode = z.enum(["study", "flashcard", "quiz", "review", "tutor"]);
export type StudyMode = z.infer<typeof StudyMode>;

export const ProgressStatus = z.enum([
  "not_started", "in_progress", "completed", "mastered",
]);
export type ProgressStatus = z.infer<typeof ProgressStatus>;

// ========================
// AI Output Schemas
// ========================

export const CornellCuesSchema = z.array(z.string());

export const CornellNoteSchema = z.object({
  heading: z.string(),
  content: z.string(),
});

export const CornellSchema = z.object({
  cues: CornellCuesSchema,
  notes: z.array(CornellNoteSchema),
  summary: z.string(),
});

export const FeynmanSchema = z.object({
  simpleExplanation: z.string(),
  teachBackPrompt: z.string(),
  gapsToWatch: z.array(z.string()),
});

export const AnalogySchema = z.object({
  analogy: z.string(),
  mapping: z.string(),
  limitation: z.string(),
});

export const ExampleSchema = z.object({
  level: z.enum(["simple", "intermediate", "advanced"]),
  example: z.string(),
});

export const QuizQuestionSchema = z.object({
  question: z.string(),
  type: QuestionType,
  options: z.array(z.string()).optional(),
  answer: z.string(),
  explanation: z.string(),
});

export const PracticeProblemSchema = z.object({
  problem: z.string(),
  hint: z.string(),
  solutionSteps: z.array(z.string()),
  finalAnswer: z.string(),
});

export const SourceRefSchema = z.object({
  chapter: z.string().optional(),
  section: z.string().optional(),
  pageOrSlide: z.string().optional(),
});

export const NotePageContentSchema = z.object({
  conceptId: z.string().optional(),
  title: z.string(),
  difficulty: DifficultyLevel,
  prerequisites: z.array(z.object({
    title: z.string(),
    whyNeeded: z.string(),
  })),
  cornell: CornellSchema,
  feynman: FeynmanSchema,
  analogies: z.array(AnalogySchema).optional(),
  examples: z.array(ExampleSchema).optional(),
  misconceptions: z.array(z.string()).optional(),
  recallQuestions: z.array(z.string()).optional(),
  quizQuestions: z.array(QuizQuestionSchema).optional(),
  practiceProblems: z.array(PracticeProblemSchema).optional(),
  sourceRefs: z.array(SourceRefSchema).optional(),
});

export type NotePageContent = z.infer<typeof NotePageContentSchema>;

// ========================
// Outline & Concept Types
// ========================

export interface OutlineNodeData {
  title: string;
  nodeType: "part" | "chapter" | "section" | "subsection" | "slide_group";
  children?: OutlineNodeData[];
  sourceRef?: string;
  orderIndex: number;
}

const baseOutlineNode = z.object({
  title: z.string(),
  nodeType: z.enum(["part", "chapter", "section", "subsection", "slide_group"]),
  sourceRef: z.string().optional(),
  orderIndex: z.number(),
});

export const OutlineNodeSchema: z.ZodType<OutlineNodeData> = baseOutlineNode.extend({
  children: z.lazy(() => z.array(OutlineNodeSchema)).optional(),
}) as any;

export type OutlineNode = OutlineNodeData;

export const ConceptExtractionSchema = z.object({
  concepts: z.array(z.object({
    title: z.string(),
    description: z.string(),
    difficulty: DifficultyLevel,
    prerequisites: z.array(z.string()).optional(),
    sourceRefs: z.array(SourceRefSchema).optional(),
    orderIndex: z.number(),
  })),
});

export type ConceptExtraction = z.infer<typeof ConceptExtractionSchema>;

// ========================
// API Types
// ========================

export interface DocumentSummary {
  id: string;
  title: string;
  sourceType: string;
  status: DocumentStatus;
  progress: number;
  pageCount: number | null;
  createdAt: string;
  conceptCount?: number;
  noteCount?: number;
  flashcardCount?: number;
}

export interface StudyProgress {
  documentId: string;
  totalPages: number;
  completedPages: number;
  masteredPages: number;
  totalConcepts: number;
  masteredConcepts: number;
  percentComplete: number;
}

export interface TutorQuestion {
  documentId: string;
  question: string;
  difficulty: DifficultyLevel;
}

export interface TutorAnswer {
  answer: string;
  simpleExplanation: string;
  advancedExplanation: string;
  sourceRefs: Array<{ chapter?: string; section?: string; pageOrSlide?: string }>;
  relatedConcepts: string[];
}

// ========================
// User Settings
// ========================

export const AIProvider = z.enum(["openai", "deepseek", "claude", "gemini"]);
export type AIProvider = z.infer<typeof AIProvider>;

export const UserSettingsSchema = z.object({
  stylePreference: z.enum(["concise", "comprehensive"]).default("comprehensive"),
  difficultyPreference: DifficultyLevel.default("standard"),
  analogyPreference: z.enum(["more", "fewer"]).default("more"),
  examplePreference: z.enum(["more_examples", "more_theory"]).default("more_examples"),
  studyGoal: z.enum(["exam_focused", "deep_understanding"]).default("deep_understanding"),
  darkMode: z.enum(["light", "dark", "system"]).default("system"),
  aiProvider: AIProvider.optional(),
  aiApiKey: z.string().optional(),
  aiModel: z.string().optional(),
});

export type UserSettings = z.infer<typeof UserSettingsSchema>;

export const defaultUserSettings: UserSettings = {
  stylePreference: "comprehensive",
  difficultyPreference: "standard",
  analogyPreference: "more",
  examplePreference: "more_examples",
  studyGoal: "deep_understanding",
  darkMode: "system",
};
