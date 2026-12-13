/** Providers. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { MockProvider } from '../../../src/farmbench/providers/mock.ts';
import { OllamaProvider } from '../../../src/farmbench/providers/ollama.ts';
import { OpencodeProvider } from '../../../src/farmbench/providers/opencode.ts';
import { OpenRouterProvider } from '../../../src/farmbench/providers/openrouter.ts';

// @lat: [[unit-providers#Provider unit tests#providers]]
describe('providers', () => {
  test('mock provider responds', async () => {
    const provider = new MockProvider();
    const response = await provider.invoke({
      model: 'm',
      prompt: 'hello world',
    });
    expect(response.text).toContain('mock response');
    expect(response.model).toBe('m');
  });

  test('openrouter requires api key', async () => {
    const provider = new OpenRouterProvider(undefined);
    await expect(provider.invoke({ model: 'm', prompt: 'hi' })).rejects.toThrow(
      /API key/,
    );
  });

  test('opencode requires api key', async () => {
    const provider = new OpencodeProvider(undefined);
    await expect(provider.invoke({ model: 'm', prompt: 'hi' })).rejects.toThrow(
      /API key/,
    );
  });

  test('ollama provider constructs', () => {
    const provider = new OllamaProvider();
    expect(provider.name).toBe('ollama');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(MockProvider).not.toBeAny();
expectTypeOf(OllamaProvider).not.toBeAny();
expectTypeOf(OpencodeProvider).not.toBeAny();
expectTypeOf(OpenRouterProvider).not.toBeAny();
