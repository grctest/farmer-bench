/**
 * Opt-in live provider tests. They run only when the operator's credentials or
 * local Ollama server are present; mock and scripted adapters cover CI.
 */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { OllamaProvider } from '../../src/farmbench/providers/ollama.ts';
import { OpencodeProvider } from '../../src/farmbench/providers/opencode.ts';
import { OpenRouterProvider } from '../../src/farmbench/providers/openrouter.ts';

const openRouterKey = process.env['OPENROUTER_API_KEY']?.trim() ?? '';
const openRouterModel =
  process.env['FARMBENCH_LIVE_OPENROUTER_MODEL']?.trim() ?? '';
const opencodeKey = process.env['OPENCODE_API_KEY']?.trim() ?? '';
const opencodeModel =
  process.env['FARMBENCH_LIVE_OPENCODE_MODEL']?.trim() ?? '';
const opencodeBaseUrl =
  process.env['FARMBENCH_OPENCODE_BASE_URL']?.trim() ?? '';
const ollamaBaseUrl =
  process.env['FARMBENCH_OLLAMA_BASE_URL']?.trim() || 'http://127.0.0.1:11434';
const requestedOllamaModel =
  process.env['FARMBENCH_LIVE_OLLAMA_MODEL']?.trim() ?? '';

/** Detects a reachable Ollama server and picks an available model. */
async function detectOllamaModel(): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1_000);
  try {
    const response = await fetch(`${ollamaBaseUrl}/api/tags`, {
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const body = (await response.json()) as {
      readonly models?: readonly {
        readonly name?: string;
        readonly model?: string;
      }[];
    };
    const names = (body.models ?? [])
      .map((model) => model.name ?? model.model)
      .filter((name): name is string => typeof name === 'string');
    if (names.length === 0) return null;
    return requestedOllamaModel.length > 0 &&
      names.includes(requestedOllamaModel)
      ? requestedOllamaModel
      : (names[0] ?? null);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const ollamaModel = await detectOllamaModel();

// @lat: [[integration#Integration test suite#live provider integration (opt-in)]]
describe('live provider integration (opt-in)', () => {
  test.skipIf(openRouterKey.length === 0 || openRouterModel.length === 0)(
    'OpenRouter answers preflight, model listing and one probe request',
    async () => {
      const provider = new OpenRouterProvider(openRouterKey);
      expect((await provider.preflight()).ok).toBe(true);
      const models = await provider.listModels();
      expect(Array.isArray(models)).toBe(true);
      const response = await provider.invoke({
        model: openRouterModel,
        prompt: 'Reply with the single word FARMBENCH.',
        maxTokens: 16,
        temperature: 0,
        timeoutMs: 60_000,
      });
      expect(typeof response.text).toBe('string');
      expect(response.model.trim().length).toBeGreaterThan(0);
      expect(response.usage.totalTokens).toBeGreaterThanOrEqual(0);
    },
    90_000,
  );

  test.skipIf(opencodeKey.length === 0 || opencodeModel.length === 0)(
    'opencode answers preflight, model listing and one probe request',
    async () => {
      const provider = new OpencodeProvider(
        opencodeKey,
        opencodeBaseUrl.length === 0 ? {} : { baseUrl: opencodeBaseUrl },
      );
      expect((await provider.preflight()).ok).toBe(true);
      expect(Array.isArray(await provider.listModels())).toBe(true);
      const response = await provider.invoke({
        model: opencodeModel,
        prompt: 'Reply with the single word FARMBENCH.',
        maxTokens: 16,
        temperature: 0,
        timeoutMs: 60_000,
      });
      expect(typeof response.text).toBe('string');
      expect(response.model.trim().length).toBeGreaterThan(0);
      expect(response.usage.totalTokens).toBeGreaterThanOrEqual(0);
    },
    90_000,
  );

  test.skipIf(ollamaModel === null)(
    'Ollama answers preflight, model listing and one probe request',
    async () => {
      const provider = new OllamaProvider(ollamaBaseUrl);
      const model = ollamaModel as string;
      expect((await provider.preflight()).ok).toBe(true);
      expect((await provider.listModels()).map((entry) => entry.id)).toContain(
        model,
      );
      const response = await provider.invoke({
        model,
        prompt: 'Reply with the single word FARMBENCH.',
        maxTokens: 16,
        temperature: 0,
        timeoutMs: 90_000,
      });
      expect(typeof response.text).toBe('string');
      expect(response.model.trim().length).toBeGreaterThan(0);
      expect(response.usage.totalTokens).toBeGreaterThanOrEqual(0);
    },
    120_000,
  );
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(OllamaProvider).not.toBeAny();
expectTypeOf(OpencodeProvider).not.toBeAny();
expectTypeOf(OpenRouterProvider).not.toBeAny();
