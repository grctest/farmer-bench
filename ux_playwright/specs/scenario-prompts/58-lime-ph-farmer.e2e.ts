import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import { createSession, openOffice, stopSession, submitTurn } from '../../support/flows.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Lime-and-pH farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Soil desk with a field pH card; a Test
 * drawer; a Lime recommendation panel; a Spreader dialog; a Sufficiency view;
 * suggestion cards ("Field 2 pH 5.4 - lime would pay in 2 seasons"); journal
 * and inbox.
 *
 * Analysis (Partially supported): the Lime card is a real decision surface with
 * a pH verdict, engine recommendation, spreader kit state and prefilled apply,
 * but the diagnostic loop the prompt builds around it - a test drawer with cost
 * and turnaround, a target-pH recommendation, zones, a sufficiency view, a
 * budget and a multi-season plan - is missing.
 *
 * Results (prompt_results/agent-readiness-v6/lime-ph-farmer): partially
 * functional; findings 4 medium, 1 low - lime can be booked and recommended
 * with no completed soil test (F-LP-01), a multi-zone plan is non-atomic yet
 * reports OK (F-LP-02), the expected pH delta ignores the treated share
 * (F-LP-03), and lime tons are never reserved (F-LP-04).
 */
const prompt = loadPrompt('scenario-prompts/58-lime-ph-farmer.md');

/** The farm office with the Fields desk open on the lime card. */
async function limeCard(page: Page): Promise<Locator> {
  await openOffice(page, 'Fields');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByRole('heading', { name: 'Lime' })).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The field card separates pH sufficiency from the soil-class yield ceiling.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await limeCard(page);
    // The lime card really does show the pH against its target marker...
    const gauge = office.getByRole('progressbar', { name: /^pH · / }).first();
    await expect(gauge).toBeVisible();
    await expect(gauge).toHaveAttribute('aria-valuetext', /target \d/);
    // ...but there is no separate sufficiency band and soil-class ceiling. The
    // report: "No shaded band, no separate ceiling bar."
    test.fail(
      true,
      'gap: the pH gauge marks a target only - neither a sufficiency band nor the soil-class yield ceiling is shown as a separate, differently labelled readout',
    );
    await expect(office.getByText(/yield ceiling/i)).toBeVisible();
  });

  test('Lime recommendation requires a target pH and shows tons per acre per zone.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await limeCard(page);
    // A recommended rate really is printed...
    await expect(
      office.getByText(
        /t\/ac recommended|No lime rate recommended|No lime needed/,
      ),
    ).toBeVisible();
    // ...but the target is not an input, and there is no per-zone rate. The
    // Engine authority (stage 3): the recommendation tool requires a target
    // pH, refuses without one, and answers with one.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const missing = await submitTurn(page.request, sessionId, [
        { name: 'recommend_lime', args: {} },
      ]);
      expect(missing.ok, 'a recommendation without a target pH is refused').toBe(
        false,
      );
      expect(missing.code).toBe('VALIDATION_ERROR');
      const targeted = await submitTurn(page.request, sessionId, [
        { name: 'recommend_lime', args: { targetPh: 6.5 } },
      ]);
      expect(
        targeted.ok,
        `the targeted recommendation should answer: ${targeted.code}`,
      ).toBe(true);
    } finally {
      await stopSession(page.request, sessionId);
    }
    // report: "The recommendation is a settled engine number with no target pH
    // control, no buffer-pH input and no explanation of how tons were chosen."
    test.fail(
      true,
      'gap: the recommendation is a whole-field line derived from the gauge target - no target-pH input, no buffer pH and no per-zone tons exist',
    );
    await expect(
      office.getByRole('spinbutton', { name: /target pH/i }),
    ).toBeVisible();
  });

  test('A pending test is shown as pending, never as a result.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await limeCard(page);
    // The card is honest that testing is external: the verdict reads "No pH
    // reported - run a soil test" when there is no reading, and pH is otherwise
    // a settled gauge.
    await expect(
      office.getByRole('progressbar', { name: /^pH · / }).first(),
    ).toBeVisible();
    // ...but there is no test drawer and no pending-test state. The report:
    // "Testing is disconnected from liming: the card never offers a test, and
    // a pending test has no UI."
    test.fail(
      true,
      'gap: there is no test drawer and no pending-test state - a test result is never tracked, shown as pending, or distinguished from a settled reading; stage 2: a test costs 1,500c per composite and its result is never available before the seeded 1-3 business-day turnaround',
    );
    await expect(office.getByText(/business days/i)).toBeVisible();
  });

  test('The spreader preview shows rate, total tons, capacity, machine and operator before the work order.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await limeCard(page);
    // The rate, the total tons and the spreader kit really are on the card...
    await expect(
      office.getByText(
        /t\/ac recommended|No lime rate recommended|No lime needed/,
      ),
    ).toBeVisible();
    await expect(
      office.getByText(/Lime kit ·|No lime kit installed/).first(),
    ).toBeVisible();
    // ...but no capacity or operator is shown, and there is no preview step.
    // The report: "no hopper capacity or passes needed".
    test.fail(
      true,
      'gap: the card names a rate, total tons and the kitted spreader, but hopper capacity, passes needed, the operator and a pre-work-order preview are missing; F-LP-04 (Medium): booking checks available tons but writes no reservation, so two orders can commit the same tons and the later completion cannot settle',
    );
    await expect(
      office.getByRole('region', { name: 'Spreader preview' }),
    ).toBeVisible();
  });

  test('A stale lime application shows its age and the next decision it implies.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await limeCard(page);
    // The card always explains that lime is slow...
    await expect(
      office.getByText(/Lime moves pH toward the target slowly/i),
    ).toBeVisible();
    // ...but a stale application is only a badge. The report: "Stale badge and
    // lime status badge; no age in seasons and no next-decision line."
    test.fail(
      true,
      'gap: staleness is a badge only - the lime age in seasons and the next decision it implies are never shown; F-LP-05 (Low): the published three-season rule (LIME_STALE_SEASONS 3 = 1,095 days) is unreachable because no caller passes staleAfterDays, so every live read silently uses the 274-day within-horizon window and its 3% drag',
    );
    await expect(office.getByText(/lime age|last applied/i)).toBeVisible();
  });

  test("The rate is entered in t/ac with the lb/ac equivalent and a bound from the spreader and the field's buffering clamp; field, zones and spreader are pickers.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await limeCard(page);
    // The card shows the rate it would pre-fill and the spreader badge...
    await expect(
      office.getByText(
        /t\/ac recommended|No lime rate recommended|No lime needed/,
      ),
    ).toBeVisible();
    // ...but the rate is a printed recommendation, not an input. The report:
    // "The rate is bounded by the field's buffering clamp and the spreader" is
    // proposed, not built; field, zones and spreader are not pickers.
    test.fail(
      true,
      'gap: the rate is a printed recommendation, not an input - no t/ac entry, no lb/ac equivalent, no buffering bound, and no zone or spreader picker',
    );
    await expect(
      office.getByRole('spinbutton', { name: /lime rate|tons per acre/i }),
    ).toBeVisible();
  });

  test('An untested field shows "no test yet", never a zero pH.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await limeCard(page);
    // The starting field has a pH, so its gauge renders...
    await expect(
      office.getByRole('progressbar', { name: /^pH · / }).first(),
    ).toBeVisible();
    // ...and the code omits the gauge entirely for a field with no pH, with
    // the verdict "No pH reported - run a soil test" rather than a zero.
    // But no such field exists, and there is no visible "no test yet" label.
    test.fail(
      true,
      'gap: a field with no pH simply omits the gauge - there is no visible "no test yet" label with the last test date, so the zero-PH guard cannot be inspected',
    );
    await expect(office.getByText(/no test yet/i)).toBeVisible();
  });

  test('The spreader dialog keeps its receipt - tons, cost, pH before -> after - until dismissed, and a queued pass is labelled queued.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await limeCard(page);
    // The card publishes lime on hand and an expected pH delta before
    // Confirm...
    await expect(office.getByText(/t lime on hand/)).toBeVisible();
    // ...but there is no receipt that keeps it, and no queued label. The
    // report: "Only the expected delta is printed before Confirm; the receipt
    // keeps money lines and a lime flavour sentence."
    test.fail(
      true,
      'gap: no lime receipt keeps tons, cost and pH before -> after, and a queued pass is never labelled queued with a work-order link; F-LP-03 (Medium): the advertised expected pH delta runs applyLime over the whole field while completion scales by the treated share, so a quarter-field zone advertises four times the real step',
    );
    await expect(
      office.getByRole('region', { name: 'Lime receipt' }),
    ).toBeVisible();
  });

  test("The pH gauge's accessible name matches its visible readout, and axe reports no serious or critical violation on the panel or the dialog.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await limeCard(page);
    const gauge = office.getByRole('progressbar', { name: /^pH · / }).first();
    await expect(gauge).toBeVisible();
    // The accessible value is "pH of 14 (target ...)" - it carries the number
    // and the target, matching the visible label and marker.
    await expect(gauge).toHaveAttribute('aria-valuetext', /^\d+(\.\d+)? of 14/);
    await expect(office.getByText(/^pH · F-\d+/).first()).toBeVisible();
    await axeClean(page, { dialog: true });
  });

  test('At 360 px the lime panel and spreader dialog have no horizontal overflow.', async ({
    page,
  }) => {
    await startFarm(page);
    await limeCard(page);
    await noOverflow360(page, { dialog: true });
    // The lime panel fits at 360 px, but there is no spreader dialog.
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
