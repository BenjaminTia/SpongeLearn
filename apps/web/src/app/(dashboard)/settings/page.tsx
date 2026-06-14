"use client";

import { useEffect, useState } from "react";
import { Settings2, Save, CheckCircle2, Key, Eye, EyeOff, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Breadcrumbs } from "@/components/layout";
import { defaultUserSettings, type UserSettings } from "@spongelearn/shared";

export default function SettingsPage() {
  const [settings, setSettings] = useState<UserSettings>(defaultUserSettings);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);

  useEffect(() => {
    async function load() {
      const res = await fetch("/api/user/settings");
      if (res.ok) {
        const user = await res.json();
        const s = { ...defaultUserSettings, ...(user.settings as any) };
        setSettings(s);
        if (s.aiApiKey) setApiKey(s.aiApiKey);
      }
      setLoading(false);
    }
    load();
  }, []);

  async function handleSave() {
    const updated = { ...settings, aiApiKey: apiKey || undefined };
    const res = await fetch("/api/user/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updated),
    });

    if (res.ok) {
      setSettings(updated);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <Breadcrumbs />
      <h1 className="text-2xl font-bold mb-6">Settings</h1>

      {/* AI Configuration */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Key className="h-5 w-5" /> AI Configuration
          </CardTitle>
          <CardDescription>Set your AI API key and choose a provider. Stored locally in your database.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <SettingSelect
            label="AI Provider"
            description="Choose which AI service to use for generating notes."
            value={settings.aiProvider || "deepseek"}
            options={[
              { value: "deepseek", label: "DeepSeek" },
              { value: "openai", label: "OpenAI" },
              { value: "claude", label: "Claude" },
              { value: "gemini", label: "Gemini" },
            ]}
            onChange={(v) => setSettings({ ...settings, aiProvider: v as any })}
          />

          <div>
            <label className="text-sm font-medium">API Key</label>
            <p className="text-xs text-muted-foreground mb-2">
              Your API key is stored locally in your database, never sent anywhere except to your chosen AI provider.
            </p>
            <div className="relative">
              <Input
                type={showKey ? "text" : "password"}
                placeholder={apiKey ? "••••••••••••••••" : "sk-..."}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="pr-10 font-mono text-sm"
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="text-sm font-medium">Model (optional)</label>
            <p className="text-xs text-muted-foreground mb-2">
              Override the default model. Leave blank to use the provider default.
            </p>
            <Input
              type="text"
              placeholder="e.g. deepseek-chat, gpt-4.1-mini"
              value={settings.aiModel || ""}
              onChange={(e) => setSettings({ ...settings, aiModel: e.target.value || undefined })}
              className="font-mono text-sm"
            />
          </div>
        </CardContent>
      </Card>

      {/* Learning Style */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings2 className="h-5 w-5" /> Learning Style
          </CardTitle>
          <CardDescription>Customize how your notes and study materials are generated.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <SettingSelect
            label="Content Style"
            description="Concise notes are shorter and more direct. Comprehensive notes include full detail."
            value={settings.stylePreference}
            options={[
              { value: "concise", label: "Concise" },
              { value: "comprehensive", label: "Comprehensive" },
            ]}
            onChange={(v) => setSettings({ ...settings, stylePreference: v as "concise" | "comprehensive" })}
          />

          <SettingSelect
            label="Difficulty Level"
            description="Choose your starting difficulty level for generated notes."
            value={settings.difficultyPreference}
            options={[
              { value: "beginner", label: "Beginner" },
              { value: "standard", label: "Standard" },
              { value: "advanced", label: "Advanced" },
            ]}
            onChange={(v) => setSettings({ ...settings, difficultyPreference: v as "beginner" | "standard" | "advanced" })}
          />

          <SettingSelect
            label="Analogies"
            description="More analogies help with intuition. Fewer keep content more theoretical."
            value={settings.analogyPreference}
            options={[
              { value: "more", label: "More Analogies" },
              { value: "fewer", label: "Fewer Analogies" },
            ]}
            onChange={(v) => setSettings({ ...settings, analogyPreference: v as "more" | "fewer" })}
          />

          <SettingSelect
            label="Examples vs Theory"
            description="Prefer learning through concrete examples or theoretical explanations."
            value={settings.examplePreference}
            options={[
              { value: "more_examples", label: "More Examples" },
              { value: "more_theory", label: "More Theory" },
            ]}
            onChange={(v) => setSettings({ ...settings, examplePreference: v as "more_examples" | "more_theory" })}
          />

          <SettingSelect
            label="Study Goal"
            description="Optimize content for exam preparation or deep conceptual understanding."
            value={settings.studyGoal}
            options={[
              { value: "exam_focused", label: "Exam Focused" },
              { value: "deep_understanding", label: "Deep Understanding" },
            ]}
            onChange={(v) => setSettings({ ...settings, studyGoal: v as "exam_focused" | "deep_understanding" })}
          />

          <SettingSelect
            label="Theme"
            value={settings.darkMode}
            options={[
              { value: "light", label: "Light" },
              { value: "dark", label: "Dark" },
              { value: "system", label: "System" },
            ]}
            onChange={(v) => {
              setSettings({ ...settings, darkMode: v as "light" | "dark" | "system" });
              if (v === "dark") document.documentElement.classList.add("dark");
              else if (v === "light") document.documentElement.classList.remove("dark");
              else {
                const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
                document.documentElement.classList.toggle("dark", prefersDark);
              }
            }}
          />
        </CardContent>
      </Card>

      <div className="flex items-center gap-4">
        <Button onClick={handleSave} className="gap-2">
          {saved ? <CheckCircle2 className="h-4 w-4" /> : <Save className="h-4 w-4" />}
          {saved ? "Saved!" : "Save Settings"}
        </Button>
        <p className="text-xs text-muted-foreground">
          Changes take effect immediately for new generations and tutor sessions.
        </p>
      </div>
    </div>
  );
}

function SettingSelect({
  label,
  description,
  value,
  options,
  onChange,
}: {
  label: string;
  description?: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label className="text-sm font-medium">{label}</label>
      {description && <p className="text-xs text-muted-foreground mb-2">{description}</p>}
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value)}
            className={`px-3 py-1.5 rounded-md text-sm border transition-colors
              ${value === opt.value
                ? "border-primary bg-primary/10 text-primary"
                : "border-border hover:bg-muted"
              }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}
