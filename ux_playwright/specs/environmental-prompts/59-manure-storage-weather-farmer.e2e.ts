import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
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
 */
const prompt = loadPrompt('environmental-prompts/59-manure-storage-weather-farmer.md');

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
    await expect(office.getByRole('heading', { name: 'Manure desk' })).toBeVisible();
    await expect(office.getByText(/Manure structures:/)).toBeVisible();
    test.fail(
      true,
      'gap: no facility exists on the opening farm (the desk says "No storage registered"), and the fill gauge is a plain percentage - the status words stop at "nearly full", there is no overflow-risk status, and freeboard is a text line, not a line on the gauge (manure-desk.tsx:240-323)',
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
    await expect(office.getByRole('heading', { name: 'Manure desk' })).toBeVisible();
    test.fail(
      true,
      'gap: the planner reads winter keys the field projection never publishes, so the winter line usually says there is no restriction - and there is no gate row with a reason and the next open day (manure-plan.ts:453-465)',
    );
    await expect(office.getByText(/next open day/i)).toBeVisible();
    await expect(office.getByText(/ground (is )?frozen|snow-covered/i)).toBeVisible();
  });

  test('An application draws volume once and the gauge reflects it.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Manure desk' })).toBeVisible();
    test.fail(
      true,
      'gap: no post-application gauge readout proves a single volume draw - the guided spread ends in a form hand-off, not a receipt, and the gauge before -> after is never previewed (manure-spread-wizard.tsx:119-148)',
    );
    await expect(office.getByText(/gauge before.*after/i)).toBeVisible();
  });

  test('A hauled lot settles once and cannot be re-credited.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Manure desk' })).toBeVisible();
    test.fail(
      true,
      'gap: no hauled lot ticket marks the lot settled - the settled value lives in the haul result and nowhere on screen, so a second sale cannot be refused as a double credit (manure-storage.ts:820-856)',
    );
    await expect(office.getByText(/already (priced|settled)/i)).toBeVisible();
  });

  test('Overflow charges appear with a cause and an amount.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Manure desk' })).toBeVisible();
    test.fail(
      true,
      'gap: the watch banner predicts a fine, but no post-spill banner ties an overflow to its facility, amount and date (manure-desk.tsx:1243-1285; manure-storage.ts:558-620)',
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
    await expect(office.getByRole('heading', { name: 'Manure desk' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no variance status row (none / requested / granted) and no request path, so the state-issued variance cannot be seen - a caller boolean is merely echoed as ignored (manure.ts:470-490)',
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
    await expect(office.getByRole('heading', { name: 'Manure desk' })).toBeVisible();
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
    await expect(office.getByRole('heading', { name: 'Manure desk' })).toBeVisible();
    test.fail(
      true,
      'gap: the planner review does not group the weather gate, setback and variance status beside Apply',
    );
    await expect(office.getByText(/variance status/i)).toBeVisible();
    await expect(office.getByText(/next open day/i)).toBeVisible();
    await expect(office.getByRole('button', { name: /apply/i }).first()).toBeVisible();
  });

  test('An application ends in a receipt with volume drawn, N-P-K and the gauge before -> after, and the gauge moves once.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Manure desk' })).toBeVisible();
    test.fail(
      true,
      'gap: no application receipt reports volume drawn, N-P-K delivered and the gauge before -> after in the planner (manure-spread-wizard.tsx:119-148; manure.ts:740-800)',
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
    await expect(office.getByRole('heading', { name: 'Manure desk' })).toBeVisible();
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
    await expect(office.getByRole('heading', { name: 'Manure desk' })).toBeVisible();
    test.fail(
      true,
      'gap: the frozen-ground block ("ground frozen - next open day ...") does not render in the planner',
    );
    await expect(office.getByText(/ground (is )?frozen/i)).toBeVisible();
    await expect(office.getByText(/next open day/i)).toBeVisible();
  });
});
