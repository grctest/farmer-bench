import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Cold-start machinery farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Equipment desk "Cold watch" strip, the
 * machine care card, the refuel and warm-up dialogs, and the breakdown receipt.
 *
 * Analysis (Partially supported): The Equipment desk now has a read-only Cold
 * watch card that renders each machine's published cold-start risk as a
 * Cold/Watch/Warm word with a gauge, freezing/laid-up/winter-diesel badges and
 * the existing Refuel and Lay up actions; what remains is the mitigation deal
 * (a winter-blend choice with cost and estimated risk reduction), the risk
 * reason, the morning start receipt, the wear explanation and the season repair
 * budget.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/cold-start-machinery-farmer):
 * verdict Live but not calibrated; findings 1 high, 5 medium, 3 low.
 */
const prompt = loadPrompt('environmental-prompts/45-cold-start-machinery-farmer.md');

/** The Farm office dialog on the Equipment desk. */
async function openFleet(page: Page): Promise<Locator> {
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('button', { name: 'Equipment', exact: true }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The cold watch shows the freezing season state and the night low with a band and an estimate label.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openFleet(page);
    await expect(office.getByText('Cold watch')).toBeVisible();
    await expect(office.getByText(/^(Freezing|Not freezing)$/)).toBeVisible();
    const low = office.getByText(/Tonight's low -?\d+ °C/);
    test.fail(
      (await low.count()) === 0,
      'gap: the engine publishes no night low for this run, so there is no temperature to band',
    );
    await expect(low.first()).toBeVisible();
    test.fail(
      true,
      'gap: the low is a single point with no p10-p90 band and no estimate tag, even though the weather strip already renders a band with an `est.` label - CS-04 has the capability gate read field soil temperature while the Night pass reads air, and CS-07 has no hysteresis between the temperature authority and the calendar prior',
    );
    await expect(
      office.getByText(/Tonight's low -?\d+ °C \(-?\d+ to -?\d+\)/),
    ).toBeVisible();
  });

  test('Each machine shows fuel type, condition and a cold-start risk with its reason.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openFleet(page);
    await expect(office.getByText('Cold watch')).toBeVisible();
    await expect(
      office.getByText(/Cold-start risk is the engine's published figure/),
    ).toBeVisible();
    const risk = office.getByText(/^(Cold|Watch)$/);
    test.fail(
      (await risk.count()) === 0,
      'gap: the card filters out every machine with zero risk (and the Warm band can never render), so no risk row exists tonight',
    );
    await expect(risk.first()).toBeVisible();
    test.fail(
      true,
      'gap: the row carries a band word and percent but no fuel grade, no condition and no reason such as "summer diesel at -8 °C" - CS-02 makes the start risk a flat 25% at any freezing temperature, and CS-08 reuses the same constant for sprayer water freeze',
    );
    await expect(office.getByText(/summer diesel/i)).toBeVisible();
  });

  test('A mitigation shows its cost and an estimated risk reduction before confirmation, and the morning result is honest.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openFleet(page);
    await expect(office.getByText('Cold watch')).toBeVisible();
    test.fail(
      true,
      'gap: there is no mitigation dialog: no warm/refuel/park cost, no risk before/after estimate and no morning start result with a receipt - CS-09 shows only winter refuel and lay-up exist (no warming action) and lay-up protectiveness is not reported',
    );
    await expect(office.getByText(/risk before/i)).toBeVisible();
    await expect(office.getByText(/risk after/i)).toBeVisible();
  });

  test('A cold-season breakdown posts a receipt with its cause and the delayed work order.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openFleet(page);
    await expect(office.getByText('Cold watch')).toBeVisible();
    test.fail(
      true,
      'gap: no breakdown receipt names a cold cause (fuel, battery, temperature), the wear line or the delayed work order - results stage 4 records no cold attribution on the breakdown even though the cold uplift doubles a fresh machine hazard',
    );
    await expect(office.getByText(/battery flat/i)).toBeVisible();
  });

  test('A machine without usable data shows an honest unavailable risk, never a fabricated low risk.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openFleet(page);
    await expect(office.getByText('Cold watch')).toBeVisible();
    test.fail(
      true,
      'gap: the bridge defaults a missing risk to 0 and the card filters zero-risk machines out, so "no data" and "no risk" look the same and no "risk unavailable" state exists - CS-05 keeps appliedWearMultiplier and the cold exposure count unpublished, so the card cannot explain what it shows',
    );
    await expect(office.getByText(/risk unavailable/i)).toBeVisible();
  });

  test('No raw tool name, JSON or machine id appears on a player surface; the mitigation dialog shows cost and estimated risk reduction before commitment and the morning result ends in a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openFleet(page);
    await expect(office.getByText('Cold watch')).toBeVisible();
    test.fail(
      true,
      'gap: machine rows print raw ids in monospace, and there is no mitigation dialog with cost and estimated risk reduction or a morning receipt; CS-09 also has no warming verb and no lay-up protectiveness readout',
    );
    await expect(office.getByText(/estimated risk reduction/i)).toBeVisible();
  });

  test('Litres are bounded with a unit chip and a sensible default, temperatures carry °C and a band, and the risk reduction is always labelled an estimate, never a certainty.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openFleet(page);
    await expect(office.getByText('Cold watch')).toBeVisible();
    test.fail(
      true,
      'gap: there is no refuel field to bound or default, no temperature band, and no risk-reduction copy to label as an estimate - CS-02 keeps the risk flat in temperature, and CS-03 shows a cold pass wears 8x a warm one (4 vs 0.5) although the constant is named COLD_WEAR_MULTIPLIER = 4',
    );
    await expect(office.getByText(/lowers the chance/i)).toBeVisible();
  });

  test('Machine options are grouped with disabled reasons, and no default is a machine already in a job.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openFleet(page);
    await expect(office.getByText('Cold watch')).toBeVisible();
    test.fail(
      true,
      'gap: there is no machine picker for a mitigation, so no At risk / OK / In a job grouping or disabled reason is shown; CS-09 limits mitigation to refuel and lay-up',
    );
    await expect(office.getByRole('option', { name: /in a job/i })).toBeVisible();
  });

  test('The cold watch and mitigation dialog have no horizontal overflow at 360 px and pass axe with no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openFleet(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no mitigation dialog; only the Equipment desk could be measured',
    );
    await expect(
      page.getByRole('dialog', { name: /warm|refuel|mitigat/i }),
    ).toBeVisible();
  });

  test('A test names the behaviour: refuelling lowers the estimated risk, a failed start posts a receipt with its cause and a delayed order, and a mitigation cannot be charged twice.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openFleet(page);
    await expect(office.getByText('Cold watch')).toBeVisible();
    test.fail(
      true,
      'gap: no refuel or warm action is reachable with a risk readout, no failed-start receipt exists, and no pending-order state prevents a double charge; CS-01 also shows the "365-day" cold-start evidence is a static fleet transform, not a simulated season',
    );
    await expect(office.getByText(/already applied/i)).toBeVisible();
  });
});
