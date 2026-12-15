import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Lime-and-pH farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Soil desk with a field pH card; a Test
 * drawer; a Lime recommendation panel; a Spreader dialog; a Sufficiency view;
 * suggestion cards ("Field 2 pH 5.4 - lime would pay in 2 seasons"); journal
 * and inbox.
 */
const prompt = loadPrompt('scenario-prompts/58-lime-ph-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The field card separates pH sufficiency from the soil-class yield ceiling.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The lime card really does show the pH against its target...
    await expect(
      office.getByRole('progressbar', { name: /^pH · / }).first(),
    ).toBeVisible();
    // ...but there is no separate sufficiency band and soil-class ceiling.
    test.fail(
      true,
      'gap: the pH gauge marks a target only - neither a sufficiency band nor the soil-class yield ceiling is shown as a separate readout',
    );
    await expect(office.getByText(/yield ceiling/i)).toBeVisible();
  });

  test('Lime recommendation requires a target pH and shows tons per acre per zone.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // A recommended rate really is printed...
    await expect(
      office.getByText(/t\/ac recommended|No lime rate recommended|No lime needed/),
    ).toBeVisible();
    // ...but the target is not an input, and there is no per-zone rate.
    test.fail(
      true,
      'gap: the recommendation is a whole-field line derived from the gauge target; no target-pH input and no per-zone tons exist',
    );
    await expect(
      office.getByRole('spinbutton', { name: /target pH/i }),
    ).toBeVisible();
  });

  test('A pending test is shown as pending, never as a result.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Lime' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no test drawer and no pending-test state - a test result is never tracked or displayed',
    );
    await expect(office.getByText(/business days/i)).toBeVisible();
  });

  test('The spreader preview shows rate, total tons, capacity, machine and operator before the work order.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The rate, the total tons and the spreader really are on the card...
    await expect(
      office.getByText(/t\/ac recommended|No lime rate recommended|No lime needed/),
    ).toBeVisible();
    await expect(
      office.getByText(/Lime kit ·|No lime kit installed/).first(),
    ).toBeVisible();
    // ...but no capacity or operator is shown, and there is no preview step.
    test.fail(
      true,
      'gap: the card names a rate, total tons and the kitted spreader; hopper capacity, the operator and a pre-work-order preview are missing',
    );
    await expect(
      office.getByRole('region', { name: 'Spreader preview' }),
    ).toBeVisible();
  });

  test('A stale lime application shows its age and the next decision it implies.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(/Lime moves pH toward the target slowly/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: only a "Lime stale" badge exists when stale - the lime age in seasons and the implied next decision are never shown',
    );
    await expect(office.getByText(/lime age|last applied/i)).toBeVisible();
  });

  test("The rate is entered in t/ac with the lb/ac equivalent and a bound from the spreader and the field's buffering clamp; field, zones and spreader are pickers.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Lime' })).toBeVisible();
    test.fail(
      true,
      'gap: the rate is a printed recommendation, not an input - no t/ac entry, no lb/ac equivalent, no buffering bound and no zone or spreader picker',
    );
    await expect(
      office.getByRole('spinbutton', { name: /lime rate|tons per acre/i }),
    ).toBeVisible();
  });

  test('An untested field shows "no test yet", never a zero pH.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The starting field has a pH, so its gauge renders...
    await expect(
      office.getByRole('progressbar', { name: /^pH · / }).first(),
    ).toBeVisible();
    // ...but an untested field has no "no test yet" state anywhere.
    test.fail(
      true,
      'gap: a field with no pH simply omits the gauge - there is no "no test yet" label and no zero-pH guard to inspect',
    );
    await expect(office.getByText(/no test yet/i)).toBeVisible();
  });

  test('The spreader dialog keeps its receipt - tons, cost, pH before -> after - until dismissed, and a queued pass is labelled queued.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Lime' })).toBeVisible();
    test.fail(
      true,
      'gap: no lime receipt exists, so tons, cost and pH before -> after are never reconciled, and a queued pass is never labelled',
    );
    await expect(office.getByRole('region', { name: 'Lime receipt' })).toBeVisible();
  });

  test("The pH gauge's accessible name matches its visible readout, and axe reports no serious or critical violation on the panel or the dialog.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const gauge = office.getByRole('progressbar', { name: /^pH · / }).first();
    await expect(gauge).toBeVisible();
    await expect(gauge).toHaveAttribute('aria-valuetext', /^\d+(\.\d+)? of 14/);
    await axeClean(page, { dialog: true });
  });

  test('At 360 px the lime panel and spreader dialog have no horizontal overflow.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: no spreader dialog exists to measure at 360 px - only the lime panel inside the office dialog can be checked',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('region', { name: 'Spreader' }),
    ).toBeVisible();
  });
});
