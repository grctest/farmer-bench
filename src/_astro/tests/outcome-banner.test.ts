import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import type { ReactElement } from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PreviewResult } from '../src/api/types.ts';
import {
  formatBytes,
  OutcomeBanner,
  truncationDetail,
} from '../src/components/game/outcome-banner.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#outcome-banner]]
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
  test('renders the envelope status word when one is published', () => {
    const text = textOf(
      createElement(OutcomeBanner, {
        result: { ...result(), status: 'queued' } as unknown as PreviewResult,
      }),
    );
    expect(text).toContain('Queued');
  });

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
      'APPROVAL_REQUIRED',
      'LIMIT_REACHED',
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

  test('a bankruptcy is a terminal state, not a routine held guard', () => {
    const window = render(
      createElement(OutcomeBanner, {
        result: result({
          ok: false,
          code: 'BANKRUPT',
          stateChanged: false,
        }),
      }),
    );
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('The farm is out of money');
    expect(text).not.toContain('The guard held');
    expect(
      window.document
        .querySelector('[data-outcome]')
        ?.getAttribute('data-outcome'),
    ).toBe('failed');
  });

  test('a thrown preview shows the engine message instead of the error code', () => {
    const text = textOf(
      createElement(OutcomeBanner, {
        result: result({
          ok: false,
          code: 'ERROR',
          message: 'Field F-9 was not found in this session.',
          stateChanged: false,
        }),
      }),
    );
    expect(text).toContain('Field F-9 was not found in this session.');
    expect(text).toContain('That did not go through');
  });

  test('a tillage call names the system the engine returned', () => {
    const text = textOf(
      createElement(OutcomeBanner, {
        result: result({
          ok: true,
          code: 'OK',
          details: { fieldId: 'F-1', system: 'no_till' },
        }),
      }),
    );
    expect(text).toContain('no_till tillage');
  });

  test('a raw tool detail row is not repeated beside the next step', () => {
    const text = textOf(
      createElement(OutcomeBanner, {
        result: result({
          ok: false,
          code: 'PHASE_NOT_ALLOWED',
          stateChanged: false,
          details: { tool: 'advance_one_day', nextEnablingTool: 'advance_one_day' },
        }),
      }),
    );
    expect(text).not.toContain('Tool\n');
    expect(text).toContain('Next valid action');
  });

  test('a structured window detail reads as a day range, not an object', () => {
    const text = textOf(
      createElement(OutcomeBanner, {
        result: result({
          ok: true,
          code: 'OK',
          details: { expectedWindow: { startDay: 4, endDay: 9 } } as unknown as PreviewResult['details'],
        }),
      }),
    );
    expect(text).toContain('day 4-9');
    expect(text).not.toContain('[object Object]');
  });

  test('a kg/ha detail carries its unit and a human label', () => {
    const text = textOf(
      createElement(OutcomeBanner, {
        result: result({
          ok: true,
          code: 'OK',
          details: { nitrogenCreditKgHa: 24 },
        }),
      }),
    );
    expect(text).toContain('Nitrogen Credit Kg Ha');
    expect(text).toContain('24 kg/ha');
  });

  test('a wrapped refusal names the specific residue code in its details', () => {
    const text = textOf(
      createElement(OutcomeBanner, {
        result: result({
          ok: false,
          code: 'PRECONDITION_FAILED',
          stateChanged: false,
          details: {
            code: 'PLANT_BACK_RESIDUE',
            requiredDays: 14,
            elapsedDays: 3,
          },
        }),
      }),
    );
    expect(text).toContain('Residue blocked the planter.');
    expect(text).toContain('Clear it or slow down and replant the skipped rows.');
    expect(text).toContain('PRECONDITION_FAILED · PLANT_BACK_RESIDUE');
  });

  test('a dotted filing key reads as the leaf name and formatted amount', () => {
    const text = textOf(
      createElement(OutcomeBanner, {
        result: result({
          ok: true,
          code: 'OK',
          details: { 'election.taxDueCents': 1_200 },
        }),
      }),
    );
    expect(text).toContain('Tax Due Cents');
    expect(text).toContain('$12.00');
    expect(text).not.toContain('election.taxDueCents');
  });

  test('a committed copper poisoning says it harmed the herd', () => {
    const window = render(
      createElement(OutcomeBanner, {
        result: result({ ok: true, code: 'COPPER_TOXICITY' }),
      }),
    );
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('Done, with harm');
    expect(text).not.toContain('The guard held');
    expect(text).toContain('Copper in the ration');
    expect(window.document.querySelector('[role="status"]')).not.toBeNull();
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
    expect(button?.textContent).toContain('Advance One Day');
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
    expect(direct).toContain('Herd management');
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
    expect(next).toContain('Market and contracts');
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

  test('a lien-blocked sale names the pledge and the release step', () => {
    const text = textOf(
      createElement(OutcomeBanner, {
        result: result({
          ok: false,
          code: 'SALE_REQUIRES_LIEN_RELEASE',
          stateChanged: false,
          details: {
            parcelId: 'P-1',
            reason: 'lender is co-payee on pledged proceeds',
            enablingTool: 'release_lien',
          },
        }),
        onOpenTool: () => undefined,
      }),
    );
    expect(text).toContain('Lien-blocked sale');
    expect(text).toContain('P-1');
    expect(text).toContain('lender is co-payee');
    expect(text).toContain('Release the lien');
  });

  test('a futures margin call can be cured from the position', () => {
    const text = textOf(
      createElement(OutcomeBanner, {
        result: result({
          ok: false,
          code: 'MARGIN_CALL',
          stateChanged: false,
          details: { enablingTool: 'deposit_futures_margin' },
        }),
      }),
    );
    expect(text).toContain('margin call is open');
    expect(text).toContain('Deposit Futures Margin');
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

describe('OutcomeBanner named refusals', () => {
  test('a tillage refusal names the policy and the reason', () => {
    const text = textOf(
      createElement(OutcomeBanner, {
        result: result({
          ok: false,
          code: 'TILLAGE_SYSTEM_CONFLICT',
          stateChanged: false,
          details: {
            tillageSystem: 'no_till',
            reason: 'No-till policy forbids tillage on this field.',
          },
        }),
      }),
    );
    expect(text).toContain('Policy:');
    expect(text).toContain('no_till');
    expect(text).toContain('No-till policy forbids tillage on this field.');
  });
});

describe('OutcomeBanner receipt', () => {
  test('shows attributed deltas from the result details', () => {
    const text = textOf(
      createElement(OutcomeBanner, {
        result: result({
          details: { acres: 12.5, fuelUsedL: 18, yieldLostBu: 4 },
        }),
      }),
    );
    expect(text).toContain('Acres');
    expect(text).toContain('12.5');
    expect(text).toContain('18');
    expect(text).toContain('4');
  });

  test('does not repeat a detail already narrated as a refusal', () => {
    const text = textOf(
      createElement(OutcomeBanner, {
        result: result({
          ok: false,
          code: 'TILLAGE_SYSTEM_CONFLICT',
          details: {
            tillageSystem: 'no_till',
            reason: 'No-till policy forbids tillage on this field.',
          },
        }),
      }),
    );
    expect(text.match(/no_till/g)?.length).toBe(1);
  });

  test('weather and multiplier details carry their units', () => {
    const text = textOf(
      createElement(OutcomeBanner, {
        result: result({
          details: {
            rainfallMm: 12,
            'forecast.0.precipMm': 4,
            'forecast.0.tMinC': 6.5,
            'forecast.0.windMs': 3.2,
            eggHousingPremium: 1.2,
          },
        }),
      }),
    );
    expect(text).toContain('12 mm');
    expect(text).toContain('4 mm');
    expect(text).toContain('6.5 °C');
    expect(text).toContain('3.2 m/s');
    expect(text).toContain('×1.2');
  });
});

describe('truncated tool receipts', () => {
  test('formats byte counts with a unit', () => {
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(2048)).toBe('2 kB');
    expect(formatBytes(3 * 1024 * 1024)).toBe('3 MB');
  });

  test('renders the truncation envelope once, with limit and digest', () => {
    const window = render(
      createElement(OutcomeBanner, {
        result: result({
          details: {
            truncated: true,
            bytes: 2048,
            limit: 1024,
            digest: 'abc123',
            preview: '{"first": 1',
            lots: 4,
          },
        }),
      }),
    );
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('Result truncated');
    expect(text).toContain('2 kB of 1 kB limit');
    expect(text).toContain('digest abc123');
    expect(text).toContain('Lots');
    expect(text.match(/Result truncated/g)).toHaveLength(1);
    expect(text).not.toContain('Truncated\n');
  });

  test('leaves a whole result without a truncation block', () => {
    expect(truncationDetail({ lots: 4 })).toBeUndefined();
    const text = textOf(createElement(OutcomeBanner, { result: result() }));
    expect(text).not.toContain('Result truncated');
  });
});

describe('OutcomeBanner evidence witness', () => {
  const hash = 'a1b2c3d4e5f6'.repeat(4).slice(0, 64);

  test('a refusal witnesses the unchanged state hash', () => {
    const text = textOf(
      createElement(OutcomeBanner, {
        result: {
          ok: false,
          code: 'PHASE_NOT_ALLOWED',
          stateHash: hash,
          stateHashBefore: hash,
        },
      }),
    );
    expect(text).toContain('before = after');
    expect(text).toContain(hash.slice(0, 12));
    expect(text).not.toContain(hash);
  });

  test('a changed state shows both prefixes', () => {
    const after = 'b'.repeat(64);
    const text = textOf(
      createElement(OutcomeBanner, {
        result: {
          ok: true,
          code: 'OK',
          stateHash: after,
          stateHashBefore: hash,
        },
      }),
    );
    expect(text).toContain(hash.slice(0, 12));
    expect(text).toContain(after.slice(0, 12));
    expect(text).toContain('changed');
  });

  test('a preview digest compares against the live hash', () => {
    const text = textOf(
      createElement(OutcomeBanner, {
        result: result({
          stateChanged: false,
          previewDigest: hash,
          stateHashBefore: hash,
        }),
      }),
    );
    expect(text).toContain('before = after');
  });

  test('a rolled-back row names the failing call', () => {
    const text = textOf(
      createElement(OutcomeBanner, {
        result: {
          ok: false,
          code: 'VALIDATION_ERROR',
          rolledBack: true,
          failedIndex: 1,
        },
      }),
    );
    expect(text).toContain('Rolled back');
    expect(text).toContain('call 2 failed');
  });

  test('ignored arguments are struck-through chips', () => {
    const window = render(
      createElement(OutcomeBanner, {
        result: { ok: true, code: 'OK', ignoredArgs: ['priceCents', 'grade'] },
      }),
    );
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('Ignored');
    expect(text).toContain('Price Cents');
    expect(text).toContain('Grade');
    expect(
      window.document.querySelectorAll('.line-through').length,
    ).toBe(2);
  });

  test('a cached replay is labelled, not silently repeated', () => {
    const text = textOf(
      createElement(OutcomeBanner, {
        result: { ok: true, code: 'OK', dedupeOutcome: 'cached' },
      }),
    );
    expect(text).toContain('replayed from cache');
  });

  test('a call-id conflict shows both fingerprints', () => {
    const text = textOf(
      createElement(OutcomeBanner, {
        result: {
          ok: false,
          code: 'VALIDATION_ERROR',
          dedupeOutcome: 'conflict',
          details: {
            originalFingerprint: 'aaaaaaaaaaaaaaaaaaaaaaaa',
            newFingerprint: 'bbbbbbbbbbbbbbbbbbbbbbbb',
          },
        },
      }),
    );
    expect(text).toContain('call id conflict');
    expect(text).toContain('Fingerprint');
    expect(text).toContain('aaaaaaaaaaaa…');
    expect(text).toContain('bbbbbbbbbbbb…');
  });
});

describe('outcome per-check issues', () => {
  test('renders the schema issues a rejected call published', () => {
    const text = textOf(
      createElement(OutcomeBanner, {
        result: {
          ...result(),
          ok: false,
          code: 'VALIDATION_ERROR',
          issues: [{ path: '/rate_l_ac', message: 'must be <= 2.5' }],
        } as unknown as PreviewResult,
      }),
    );
    expect(text).toContain('rate_l_ac: must be at most 2.5.');
  });
});
