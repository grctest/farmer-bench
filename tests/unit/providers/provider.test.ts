/** Providers. */
import { describe, expect, test } from 'bun:test';
import { MockProvider } from '../../../src/farmbench/providers/mock.ts';
import { OllamaProvider } from '../../../src/farmbench/providers/ollama.ts';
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

  test('ollama provider constructs', () => {
    const provider = new OllamaProvider();
    expect(provider.name).toBe('ollama');
  });
});
