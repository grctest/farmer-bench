import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { JsonObject } from 'type-fest';
import { SchemaForm } from '../src/components/forms/schema-form.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#schema-form]]
function render(schema: JsonObject): Window {
  const markup = renderToStaticMarkup(
    createElement(SchemaForm, {
      schema,
      value: { assetId: 'AUTO-1' },
      onChange: () => {},
    }),
  );
  const window = new Window();
  window.document.body.innerHTML = markup;
  return window;
}

describe('schema form readOnly', () => {
  test('locks a readOnly field so the engine ignores no typed input', () => {
    const window = render({
      type: 'object',
      properties: {
        assetId: { type: 'string', readOnly: true },
        note: { type: 'string' },
      },
    });
    const locked = window.document.querySelector('[aria-label="assetId"]');
    const free = window.document.querySelector('[aria-label="note"]');
    expect(locked?.hasAttribute('disabled')).toBe(true);
    expect(free?.hasAttribute('disabled')).toBe(false);
  });

  test('locks a readOnly select too', () => {
    const window = render({
      type: 'object',
      properties: {
        mode: { type: 'string', enum: ['a', 'b'], readOnly: true },
      },
    });
    expect(
      window.document
        .querySelector('[aria-label="mode"]')
        ?.hasAttribute('disabled'),
    ).toBe(true);
  });

  test('keeps an ordinary field editable', () => {
    const window = render({
      type: 'object',
      properties: { litres: { type: 'number' } },
    });
    expect(
      window.document
        .querySelector('[aria-label="litres"]')
        ?.hasAttribute('disabled'),
    ).toBe(false);
  });
});
