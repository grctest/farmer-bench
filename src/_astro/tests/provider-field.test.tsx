import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ProviderField } from '../src/components/ai/provider-field.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#provider-field]]
function render(
  unavailable: (value: string) => boolean = () => false,
  provider = 'openrouter',
): Window {
  const markup = renderToStaticMarkup(
    createElement(ProviderField, {
      provider,
      onChange: () => undefined,
      unavailable,
    }),
  );
  const window = new Window();
  window.document.body.innerHTML = markup;
  return window;
}

describe('provider field', () => {
  test('offers only live providers and links to settings', () => {
    const window = render();
    const options = [...window.document.querySelectorAll('option')].map(
      (option) => option.getAttribute('value'),
    );
    expect(options).toEqual(['openrouter', 'opencode', 'ollama']);
    expect(window.document.body.textContent).toContain('Manage keys');
  });

  test('marks an unconfigured provider as unavailable', () => {
    const window = render((value) => value === 'openrouter');
    expect(window.document.body.textContent).toContain(
      'openrouter (not configured)',
    );
    expect(window.document.body.textContent).toContain(
      'No credentials for this provider.',
    );
  });

  test('points Ollama at its address instead of API keys', () => {
    const window = render(() => false, 'ollama');
    expect(window.document.body.textContent).toContain(
      'Ollama runs locally and needs no key',
    );
    expect(window.document.body.textContent).toContain('Configure Ollama');
    expect(window.document.body.textContent).not.toContain('Manage keys');
  });
});
