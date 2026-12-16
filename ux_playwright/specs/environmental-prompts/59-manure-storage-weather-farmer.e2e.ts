import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Manure storage and weather - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the manure desk with facility cards, the
 * fill gauge, the application planner, the compost batch card, the haul and
 * sale flow, and the overflow banner.
 *
 * Analysis (Partially supported): Partially supported - the Manure desk is a
 * real hub with facility gauges, freeboard, overflow fines, compost turn cards,
 * a mass strip, MMP compliance and a guided spread wizard, but the
 * winter/weather gate is blind, the variance path is invisible, the overflow
 * has no post-spill cause banner, and the haul ticket, application receipt and
 * season recap are missing.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/manure-storage-weather-farmer):
 * stages 1-5 audited; findings 0 critical, 0 high, 7 medium, 8 low - storage is
 * real matter (herd-pool delta fill, overflow fines, booked compost labour,
 * once-settled haul) but the state variance has no writer (N5), apply refuses
 * stored manure when the herd pool is empty (N2) and compost credits nitrogen
 * twice (N7).
 */
const prompt = loadPrompt('environmental-prompts/59-manure-storage-weather-farmer.md');

/** Read the manure status through the API (phase M/A/E). */
async function manureStatus(page: Page): Promise<Record<string, unknown>> {
  const request = page.request;
  const { sessionId } = await createSession(request);
  try {
    const result = await submitTurn(request, sessionId, [
      { name: 'manage_manure', args: { action: 'status' } },
    ]);
    expect(result.ok, `manage_manure status answers: ${result.code}`).toBe(
      true,
    );
    return (result.results[0]?.details ?? {}) as Record<string, unknown>;
  } finally {
    await stopSession(request, sessionId);
  }
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Each facility shows capacity, freeboard, fill fraction and status.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Manure desk' }),
    ).toBeVisible();
    await expect(office.getByText(/Manure structures:/)).toBeVisible();
    // Engine authority (stage 1): status publishes fill, freeboard and days to
    // full per facility, with the two generation figures labelled.
    const status = await manureStatus(page);
    expect(
      typeof status['dailyGenerationKg'],
      'calibrated daily generation is published',
    ).toBe('number');
    expect(
      typeof status['nightFillKg'],
      'the herd-pool Night fill is published',
    ).toBe('number');
    expect(Array.isArray(status['alerts']), 'alerts are published').toBe(true);
    test.fail(
      true,
      'gap: no facility exists on the opening farm (the desk says "No storage registered"), and the fill gauge is a plain percentage - the status words stop at "nearly full", there is no overflow-risk status, and freeboard is a text line, not a line on the gauge (manure-desk.tsx:240-323); status returns alert ids only (N1)',
    );
    await expect(office.getByText(/Freeboard/).first()).toBeVisible();
    await expect(office.getByText(/overflow risk/i)).toBeVisible();
  });

  test('Spreading shows the weather gate, its reason and the next opening.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Manure desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the planner reads winter keys the field projection never publishes, so the winter line usually says there is no restriction - and there is no gate row with a reason and the next open day (manure-plan.ts:453-465); apply_manure also uses raw regional weather while compost uses field-local weather (N6)',
    );
    await expect(office.getByText(/next open day/i)).toBeVisible();
    await expect(
      office.getByText(/ground (is )?frozen|snow-covered/i),
    ).toBeVisible();
  });

  test('An application draws volume once and the gauge reflects it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Manure desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no post-application gauge readout proves a single volume draw - the guided spread ends in a form hand-off, not a receipt, and the gauge before -> after is never previewed (manure-spread-wizard.tsx:119-148); the apply path is stamped storageDrawn and settled once (stage 2), but it refuses stored manure when the herd pool is empty (N2)',
    );
    await expect(office.getByText(/gauge before.*after/i)).toBeVisible();
  });

  test('A hauled lot settles once and cannot be re-credited.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Manure desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no hauled lot ticket marks the lot settled - the settled value lives in the haul result and nowhere on screen, so a second sale cannot be refused as a double credit (manure-storage.ts:820-856); the engine does mint a zero-book-value settled lot and refuses a repeat with ALREADY_SETTLED (stage 5)',
    );
    await expect(office.getByText(/already (priced|settled)/i)).toBeVisible();
  });

  test('Overflow charges appear with a cause and an amount.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Manure desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the watch banner predicts a fine, but no post-spill banner ties an overflow to its facility, amount and date (manure-desk.tsx:1243-1285; manure-storage.ts:558-620); the Night fine is real (pit 12,000 / lagoon 18,000 / stockpile 8,000 cents) and is charged once per full episode (L8)',
    );
    await expect(office.getByText(/overflowed on/i)).toBeVisible();
    await expect(office.getByText(/\$\d[\d,.]*/).first()).toBeVisible();
  });

  test('A winter or setback application requires a state variance, not a caller flag.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Manure desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no variance status row (none / requested / granted) and no request path, so the state-issued variance cannot be seen - a caller boolean is merely echoed as ignored (manure.ts:470-490); no tool writes the persisted variance at all (N5)',
    );
    await expect(office.getByText(/variance/i).first()).toBeVisible();
    await expect(office.getByText(/none|requested|granted/i).first()).toBeVisible();
  });

  test('No raw facility or field id appears; both are pickers and the rate is bounded, unit-labelled and defaulted.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Manure desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: facility cards print raw ids, and the planner has no bounded, unit-labelled, defaulted field/facility pickers - the rate defaults to 10 t and is not bounded to the field cap (manure-spread-wizard.tsx:56,97-100)',
    );
    await noEngineIds(page);
    await expect(office.getByText(/agronomic rate/i)).toBeVisible();
  });

  test('The weather gate, setback and variance status sit next to the Apply control before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Manure desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the planner review does not group the weather gate, setback and variance status beside Apply',
    );
    await expect(office.getByText(/variance status/i)).toBeVisible();
    await expect(office.getByText(/next open day/i)).toBeVisible();
    await expect(
      office.getByRole('button', { name: /apply/i }).first(),
    ).toBeVisible();
  });

  test('An application ends in a receipt with volume drawn, N-P-K and the gauge before -> after, and the gauge moves once.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Manure desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no application receipt reports volume drawn, N-P-K delivered and the gauge before -> after in the planner (manure-spread-wizard.tsx:119-148; manure.ts:740-800); compost application also credits nitrogen twice (N7)',
    );
    await expect(office.getByText(/N-P-K/i).first()).toBeVisible();
    await expect(office.getByText(/volume drawn/i)).toBeVisible();
    await expect(office.getByText(/gauge before.*after/i)).toBeVisible();
  });

  test('A hauled lot shows settled and cannot be sold twice; overflow charges carry a cause and amount.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Manure desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no hauled lot is marked settled and no overflow charge line exists with a cause and amount',
    );
    await expect(office.getByText(/settled/i).first()).toBeVisible();
    await expect(office.getByText(/overflowed on/i)).toBeVisible();
  });

  test('A test names the frozen-ground block and asserts the reason and next opening render.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Manure desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the frozen-ground block ("ground frozen - next open day ...") does not render in the planner',
    );
    await expect(office.getByText(/ground (is )?frozen/i)).toBeVisible();
    await expect(office.getByText(/next open day/i)).toBeVisible();
  });
});
