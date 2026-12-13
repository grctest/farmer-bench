import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import type { ReactElement } from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PreviewResult } from '../src/api/types.ts';
import { OutcomeBanner } from '../src/components/game/outcome-banner.tsx';

function render(element: ReactElement): Window {
  const window = new Window();
  window.document.body.innerHTML = renderToStaticMarkup(element);
  return window;
}

function textOf(element: ReactElement): string {
  return render(element).document.body.textContent ?? '';
}

function result(overrides: Partial<PreviewResult> = {}): PreviewResult {
  return {
    name: 'harvest_field',
    ok: true,
    code: 'OK',
    stateChanged: true,
    changedSections: [],
    ...overrides,
  };
}

describe('OutcomeBanner', () => {
  test('ok outcome says done and stays a quiet status', () => {
    const window = render(createElement(OutcomeBanner, { result: result() }));
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('Done');
    expect(window.document.querySelector('[role="status"]')).not.toBeNull();
    expect(window.document.querySelector('[role="alert"]')).toBeNull();
  });

  test('held outcome frames a refusal as the guard holding', () => {
    const window = render(
      createElement(OutcomeBanner, {
        result: result({
          ok: false,
          code: 'INSUFFICIENT_FUNDS',
          stateChanged: false,
        }),
      }),
    );
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('The guard held');
    expect(text).toContain('Not enough cash.');
    expect(text).toContain('INSUFFICIENT_FUNDS');
    expect(window.document.querySelector('[role="status"]')).not.toBeNull();
    expect(window.document.querySelector('[role="alert"]')).toBeNull();
  });

  test('held covers the expected guard codes', () => {
    for (const code of [
      'PHASE_NOT_ALLOWED',
      'WITHDRAWAL_ACTIVE',
      'SALE_REQUIRES_LIEN_RELEASE',
      'BELOW_STONE_CEILING',
      'INSUFFICIENT_FUNDS',
      'CAPACITY_EXCEEDED',
      'VALIDATION_ERROR',
    ]) {
      const window = render(
        createElement(OutcomeBanner, {
          result: result({ ok: false, code, stateChanged: false }),
        }),
      );
      expect(window.document.body.textContent).toContain('The guard held');
      expect(
        window.document
          .querySelector('[data-outcome]')
          ?.getAttribute('data-outcome'),
      ).toBe('held');
    }
  });

  test('failed outcome is an alert, not a status', () => {
    const window = render(
      createElement(OutcomeBanner, {
        result: result({
          ok: false,
          code: 'SOMETHING_BROKE',
          stateChanged: false,
        }),
      }),
    );
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('That did not go through');
    expect(text).toContain('Something broke.');
    expect(window.document.querySelector('[role="alert"]')).not.toBeNull();
    expect(window.document.querySelector('[role="status"]')).toBeNull();
  });

  test('night refusal names the closed phase and when it reopens', () => {
    const text = textOf(
      createElement(OutcomeBanner, {
        result: result({
          ok: false,
          code: 'PHASE_NOT_ALLOWED',
          stateChanged: false,
          details: { phase: 'night', lockedUntilPhase: 'morning' },
        }),
      }),
    );
    expect(text).toContain('The guard held');
    expect(text).toContain('Night is closed for changes.');
    expect(text).toContain('reopen in the morning');
  });

  test('night refusal without details still says when it reopens', () => {
    const text = textOf(
      createElement(OutcomeBanner, {
        result: result({
          ok: false,
          code: 'PHASE_NOT_ALLOWED',
          stateChanged: false,
          details: { phase: 'night' },
        }),
      }),
    );
    expect(text).toContain('Night is closed for changes.');
    expect(text).toContain('morning');
  });

  test('renders the enabling tool as a button', () => {
    const window = render(
      createElement(OutcomeBanner, {
        result: result({
          ok: false,
          code: 'PHASE_NOT_ALLOWED',
          stateChanged: false,
          details: { enablingTool: 'advance_one_day' },
        }),
        onOpenTool: () => undefined,
      }),
    );
    const button = window.document.querySelector('button');
    expect(button?.textContent).toContain('advance_one_day');
    expect(
      window.document
        .querySelector('[data-outcome]')
        ?.getAttribute('data-outcome'),
    ).toBe('held');
  });
  test('reads a top-level enablingTool field and nextEnablingTool', () => {
    const direct = textOf(
      createElement(OutcomeBanner, {
        result: {
          ok: false,
          code: 'WITHDRAWAL_ACTIVE',
          enablingTool: 'manage_herd',
        },
        onOpenTool: () => undefined,
      }),
    );
    expect(direct).toContain('manage_herd');
    const next = textOf(
      createElement(OutcomeBanner, {
        result: {
          ok: false,
          code: 'BELOW_STONE_CEILING',
          nextEnablingTool: 'sell_spot',
        },
        onOpenTool: () => undefined,
      }),
    );
    expect(next).toContain('sell_spot');
  });

  test('the headline and explanation come before the raw code', () => {
    const text = textOf(
      createElement(OutcomeBanner, {
        result: result({
          ok: false,
          code: 'VALIDATION_ERROR',
          stateChanged: false,
        }),
      }),
    );
    const headline = text.indexOf('The guard held');
    const explanation = text.indexOf('Some values were not accepted.');
    const code = text.indexOf('VALIDATION_ERROR');
    expect(headline).toBeGreaterThanOrEqual(0);
    expect(explanation).toBeGreaterThan(headline);
    expect(code).toBeGreaterThan(explanation);
  });

  test('a turn result classifies through its tool results', () => {
    const window = render(
      createElement(OutcomeBanner, {
        result: {
          ok: false,
          code: 'TOOL_FAILED',
          results: [{ ok: false, code: 'PHASE_NOT_ALLOWED' }],
        },
      }),
    );
    expect(window.document.body.textContent).toContain('The guard held');
  });
});
