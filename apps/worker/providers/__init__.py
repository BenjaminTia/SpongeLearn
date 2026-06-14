"""AI Provider abstraction layer.

Supports OpenAI, Claude, Gemini, and DeepSeek APIs through a common interface.
"""

import os
import json
from abc import ABC, abstractmethod
from typing import Optional


class AIProvider(ABC):
    """Abstract base for AI providers."""

    @abstractmethod
    def complete(self, system_prompt: str, user_prompt: str, json_mode: bool = False) -> str:
        """Send a completion request and return the response text."""
        pass


class OpenAIProvider(AIProvider):
    """OpenAI-compatible API provider (works with OpenAI, DeepSeek, any OpenAI-compatible endpoint)."""

    def __init__(self, api_key: str, model: str, base_url: Optional[str] = None):
        from openai import OpenAI
        self.model = model
        self.client = OpenAI(
            api_key=api_key,
            base_url=base_url or "https://api.openai.com/v1",
        )

    def complete(self, system_prompt: str, user_prompt: str, json_mode: bool = False) -> str:
        kwargs = dict(
            model=self.model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            temperature=0.3,
            max_tokens=16000,
        )
        if json_mode:
            kwargs["response_format"] = {"type": "json_object"}

        response = self.client.chat.completions.create(**kwargs)
        return response.choices[0].message.content


class ClaudeProvider(AIProvider):
    """Anthropic Claude API provider."""

    def __init__(self, api_key: str, model: str):
        from anthropic import Anthropic
        self.model = model
        self.client = Anthropic(api_key=api_key)

    def complete(self, system_prompt: str, user_prompt: str, json_mode: bool = False) -> str:
        kwargs = dict(
            model=self.model,
            system=system_prompt,
            messages=[{"role": "user", "content": user_prompt}],
            temperature=0.3,
            max_tokens=16000,
        )

        response = self.client.messages.create(**kwargs)

        content = response.content[0].text

        # Claude doesn't have native JSON mode, so we trim markdown fences
        if json_mode and content:
            content = content.strip()
            if content.startswith("```json"):
                content = content[7:]
            if content.startswith("```"):
                content = content[3:]
            if content.endswith("```"):
                content = content[:-3]

        return content.strip()


class GeminiProvider(AIProvider):
    """Google Gemini API provider."""

    def __init__(self, api_key: str, model: str):
        import google.generativeai as genai
        genai.configure(api_key=api_key)
        self.model = genai.GenerativeModel(model_name=model)

    def complete(self, system_prompt: str, user_prompt: str, json_mode: bool = False) -> str:
        combined = f"{system_prompt}\n\n{user_prompt}"

        generation_config = {
            "temperature": 0.3,
            "max_output_tokens": 16000,
        }

        if json_mode:
            generation_config["response_mime_type"] = "application/json"

        response = self.model.generate_content(
            combined,
            generation_config=generation_config,
        )

        return response.text


def get_provider() -> AIProvider:
    """Factory function to get the configured AI provider."""
    provider_name = os.getenv("AI_PROVIDER", "openai").lower()
    api_key = os.getenv("AI_API_KEY", "")
    model = os.getenv("AI_MODEL", "gpt-4.1-mini")
    base_url = os.getenv("AI_BASE_URL", None)

    if provider_name == "claude":
        return ClaudeProvider(api_key=api_key, model=model or "claude-sonnet-4-20250514")
    elif provider_name == "gemini":
        return GeminiProvider(api_key=api_key, model=model or "gemini-2.5-pro")
    elif provider_name == "deepseek":
        return OpenAIProvider(
            api_key=api_key,
            model=model or "deepseek-v4-pro",
            base_url=base_url or "https://api.deepseek.com/v1",
        )
    else:
        # Default: OpenAI or OpenAI-compatible
        return OpenAIProvider(
            api_key=api_key,
            model=model,
            base_url=base_url,
        )
