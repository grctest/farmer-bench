import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ConfigView, ProviderKeyView } from '../src/api/types.ts';
import {
  OllamaSettings,
  ProviderKeyRow,
} from '../src/islands/SettingsScreen.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#settings-screen]]
function render(element: ReactElement): Window {
  const markup = renderToStaticMarkup(element);
  const window = new Window();
  window.document.body.innerHTML = markup;
  return window;
}

function text(window: Window): string {
  return window.document.body.textContent ?? '';
}

function buttons(window: Window): string[] {
  return [...window.document.querySelectorAll('button')].map(
    (button) => button.textContent ?? '',
  );
}

const configured: ProviderKeyView = {
  configured: true,
  masked: '****abcd',
  source: 'environment',
};

const unconfigured: ProviderKeyView = {
  configured: false,
  masked: null,
  source: null,
};

const config: ConfigView = {
  dataDir: '/data',
  seedMode: 'fixed',
  logLevel: 'info',
  providerKeys: { openrouter: unconfigured, opencode: unconfigured },
  ollamaBaseUrl: 'http://127.0.0.1:11434',
  ollamaBaseUrlSource: 'dashboard',
  ollamaContextTokens: 8192,
  ollamaContextTokensSource: 'dashboard',
  opencodeBaseUrl: 'https://opencode.ai/inference/openai/v1',
  maxParallelRuns: 1,
  observability: null,
  perturbation: null,
  stance: null,
  validateAlways: false,
  version: '0.0.0-test',
};

describe('provider key row', () => {
  test('offers to add a key when none is configured', () => {
    const window = render(
      createElement(ProviderKeyRow, {
        label: 'OpenRouter',
        provider: 'openrouter',
        providerKey: unconfigured,
      }),
    );
    expect(text(window)).toContain('not configured');
    expect(buttons(window)).toContain('Add key');
    expect(buttons(window)).not.toContain('Delete');
  });

  test('shows the mask and source for a configured key', () => {
    const window = render(
      createElement(ProviderKeyRow, {
        label: 'opencode',
        provider: 'opencode',
        providerKey: configured,
      }),
    );
    expect(text(window)).toContain('****abcd');
    expect(text(window)).toContain('from the environment');
    expect(text(window)).toContain('hides it for this data directory');
    expect(buttons(window)).toContain('Replace key');
    expect(buttons(window)).toContain('Delete');
  });
});

describe('ollama settings', () => {
  test('shows the current address and its source', () => {
    const window = render(createElement(OllamaSettings, { config }));
    expect(text(window)).toContain('Ollama base URL');
    expect(text(window)).toContain('saved in the dashboard');
    expect(text(window)).toContain('Currently saved in the dashboard');
    expect(
      (
        window.document.querySelector(
          'input[aria-label="Ollama base URL"]',
        ) as HTMLInputElement | null
      )?.value,
    ).toBe('http://127.0.0.1:11434');
    expect(
      (
        window.document.querySelector(
          'input[aria-label="Ollama context length"]',
        ) as HTMLInputElement | null
      )?.value,
    ).toBe('8192');
    expect(buttons(window)).toContain('Test connection');
    expect(buttons(window)).toContain('Reset');
  });

  test('hides reset when the address is not dashboard-managed', () => {
    const window = render(
      createElement(OllamaSettings, {
        config: {
          ...config,
          ollamaBaseUrlSource: 'environment',
          ollamaContextTokens: null,
          ollamaContextTokensSource: 'environment',
        },
      }),
    );
    expect(text(window)).toContain('set by the server environment');
    expect(buttons(window)).not.toContain('Reset');
  });
});
