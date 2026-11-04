import { describe, expect, test } from 'bun:test';
import { MockProvider } from '../../../src/farmbench/providers/mock.ts';
import { OllamaProvider } from '../../../src/farmbench/providers/ollama.ts';
import { OpenRouterProvider } from '../../../src/farmbench/providers/openrouter.ts';

describe('providers', () => {
  test('mock provider responds', async () => {
    const p = new MockProvider();
    const r = await p.invoke({ model: 'm', prompt: 'hello world' });
    expect(r.text).toContain('mock response');
    expect(r.model).toBe('m');
  });

  test('openrouter requires api key', async () => {
    const p = new OpenRouterProvider(undefined);
    await expect(p.invoke({ model: 'm', prompt: 'hi' })).rejects.toThrow(
      /API key/,
    );
    const p2 = new OpenRouterProvider('key');
    const r = await p2.invoke({ model: 'm', prompt: 'hi' });
    expect(r.text).toContain('openrouter');
  });

  test('ollama responds', async () => {
    const p = new OllamaProvider();
    const r = await p.invoke({ model: 'm', prompt: 'hi' });
    expect(r.text).toContain('ollama');
  });
});
