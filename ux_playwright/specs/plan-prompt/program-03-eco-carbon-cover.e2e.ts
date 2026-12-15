import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Carbon cover ecosystem program - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an "Ecosystem income" card in the plan queue
 * and in Holdings; an enrollment wizard; an evidence checklist with a "Verify
 * credits" verb; a contract/permanence timeline; a payment receipt card.
 *
 * Analysis (Partially supported): the engine can enroll a cover-crop contract,
 * verify credits against field evidence, settle once and claw back on early
 * exit, but the dashboard exposes only the generic Programs desk and a
 * three-step application wizard, so a student never sees a carbon rate, an
 * evidence checklist, a stacking block or a carbon receipt.
 */
const prompt = loadPrompt('plan-prompt/program-03-eco-carbon-cover.md');

/** Open the Programs desk, where the ecosystem program lives. */
async function programs(page: Page) {
  await openOffice(page, 'Programs');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('button', { name: 'Guided application' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can find the program, enroll a field and understand rate, term and fees without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    await expect(office.getByText('Program records', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no Ecosystem income card exists and the credit rate, unit, term and fees are never rendered - the catalog terms stay server-side',
    );
    await expect(office.getByText(/Ecosystem income/i).first()).toBeVisible();
    await expect(office.getByText(/tCO2e/i).first()).toBeVisible();
    await plainLanguage(page);
  });

  test('Enrollment, exit and any clawback are previewed and confirmed before money moves.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no enrollment or exit preview exists - the clawback sentence, projected liability and exit confirmation have no component',
    );
    await expect(office.getByText(/clawback/i).first()).toBeVisible();
    await expect(office.getByRole('checkbox').first()).toBeVisible();
  });

  test('Credits pay only with the real practice and required evidence, once per acre-year.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no carbon contract exists, so neither the evidence requirement nor the once-per-acre-year payment is shown; the checklist is fabricated from a generic template when no evidence keys exist',
    );
    await expect(office.getByText(/acre-year/i).first()).toBeVisible();
    await expect(office.getByText(/practice recorded/i).first()).toBeVisible();
  });

  test('The payment receipt shows credit units, rate, fee and net cash, and the NAV change is visible.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: the generic receipt prints raw cents keys only - no acre-years, no uncertainty adjustment, no credit unit and no "added to NAV" line',
    );
    await expect(office.getByText(/net cash/i).first()).toBeVisible();
    await expect(office.getByText(/added to NAV/i)).toBeVisible();
  });

  test('A stacking conflict with another ecosystem program is explained, never silently allowed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: a conflict is a one-line warning keyed on shared raw field ids or a code - no stacking panel shows the other contract',
    );
    await expect(office.getByText(/stacking/i).first()).toBeVisible();
    await expect(office.getByText(/View the other contract/i)).toBeVisible();
  });

  test('Early exit shows the clawback rule before confirmation and leaves a visible ledger line if charged.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no contract exists to exit, and the pending-clawback amount is only on the record after the fact - there is no exit preview',
    );
    await expect(office.getByText(/early exit/i).first()).toBeVisible();
  });

  test('Contract status, evidence deadlines and payments survive the year boundary and are inspectable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no contract exists, so there is no permanence timeline carrying status, evidence deadlines and payments across a year boundary',
    );
    await expect(office.getByText(/permanence/i).first()).toBeVisible();
    await expect(office.getByText(/years? remaining/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or field id appears on the hub, wizard or receipt; every number carries its unit.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no ecosystem hub, wizard or receipt exists, and the desk prints application ids in mono - no credit number is shown with its tCO2e unit',
    );
    await expect(office.getByText(/tCO2e/i).first()).toBeVisible();
  });

  test('The wizard previews acres, rate with uncertainty, gross, fees, net, term and the clawback rule before the confirm checkbox.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    await office.getByRole('button', { name: 'Guided application' }).click();
    await expect(
      office.getByText('Program application', { exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the generic application wizard previews only echoed plan lines - no uncertainty-adjusted rate, fees, net, term or clawback rule',
    );
    await expect(office.getByText(/uncertainty/i).first()).toBeVisible();
  });

  test('Enrolling and verifying each end in a receipt stage with a next step, and the NAV delta is announced, not silent.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: nothing can be enrolled or verified, so no receipt stage with a next step exists and no NAV delta is announced',
    );
    await expect(office.getByText(/added to NAV/i)).toBeVisible();
  });

  test('The verify action is never disabled without the readiness line naming the missing evidence beside it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no verify action or evidence checklist exists, so no readiness line naming missing evidence is shown - the disabled reason would only be a tooltip',
    );
    await expect(office.getByText(/readiness/i).first()).toBeVisible();
  });

  test('At 360 px the hub and wizard have no horizontal overflow, targets are 44 px, axe is clean, and a test names the uncertainty-adjusted net calculation.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no credit math is shown anywhere, so the uncertainty-adjusted net calculation cannot be named',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(office.getByText(/uncertainty-adjusted/i)).toBeVisible();
  });
});
