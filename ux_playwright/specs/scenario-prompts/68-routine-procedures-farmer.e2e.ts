import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Routine-procedures farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an Animals desk on the farmstead map; a herd
 * care card with due procedures; a skill badge and certification chip; a
 * procedure dialog; a complication follow-up card; a welfare report; a vet
 * card; a sale gate panel; suggestion cards and journal/inbox lines.
 *
 * Analysis (Partially supported): the routine-procedure verbs (tag, dehorn,
 * castrate, trim hooves, dental check) exist in the Guided care wizard with a
 * herd picker and a preview, and the herd page already shows welfare parts,
 * withdrawal clocks and an ordered sale gate, but there is no procedure card
 * with a species gate, per-head cost, complication estimate and aftercare, no
 * operator picker that shows specialty and certification, no complication
 * follow-up card, no bounded procedure history, and no welfare trend.
 */
const prompt = loadPrompt('scenario-prompts/68-routine-procedures-farmer.md');

/** The farm office with the Animals desk open. */
async function animalsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the first herd's page; it renders inside the office dialog. */
async function herdPage(page: Page): Promise<Locator> {
  const office = await animalsDesk(page);
  await office
    .getByRole('button', { name: /Open herd page for/ })
    .first()
    .click();
  return office;
}

/** Open the Guided care wizard embedded on the Animals desk. */
async function careWizard(page: Page): Promise<Locator> {
  const office = await animalsDesk(page);
  await office.getByRole('button', { name: 'Guided care' }).click();
  return office.getByRole('region', { name: 'Animal care' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A procedure shows the species gate, the skill and certification requirement, and the per-head cost.', async ({
    page,
  }) => {
    await startFarm(page);
    const wizard = await careWizard(page);
    // The care wizard does offer a herd picker with head and a two-step form.
    await expect(wizard).toBeVisible();
    await expect(
      wizard.getByRole('button', { name: /H-001.*head/ }).first(),
    ).toBeVisible();
    await expect(wizard.getByText('1. Herd')).toBeVisible();
    await expect(wizard.getByText('2. Operation')).toBeVisible();
    await wizard.getByRole('button', { name: 'Review' }).click();
    await expect(wizard.getByText('Pick the animal operation.')).toBeVisible();
    test.fail(
      true,
      'gap: the care wizard is a two-step generic form - herd, then every available animal operation - and does not filter by species, show the operator requirement or offer a head count; no per-head cost is projected',
    );
    await expect(wizard.getByText(/per head/i)).toBeVisible();
    await expect(wizard.getByText(/species gate|not for this species/i)).toBeVisible();
  });

  test('An under-skilled rejection names the training or certification path.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    // The health board is the place a procedure refusal would land.
    await office.getByRole('tab', { name: 'Health' }).click();
    await expect(
      office.getByRole('region', { name: 'Herd alerts' }),
    ).toBeVisible();
    await expect(
      office.getByRole('region', { name: 'Withdrawal clocks' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the skill gate is discovered after the fact - the preview only says a skilled operator is required and the engine may refuse with SKILL_TOO_LOW, but no training or certification path is named',
    );
    await expect(
      office.getByText(/training path|certification path/i).first(),
    ).toBeVisible();
  });

  test('A complication creates a visible follow-up with a countdown and a treatment path.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Health' }).click();
    // Withdrawal clocks and alerts are the only health surfaces today.
    await expect(
      office.getByRole('region', { name: 'Withdrawal clocks' }),
    ).toBeVisible();
    await expect(
      office.getByRole('region', { name: 'Herd alerts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a complication is not surfaced as a follow-up - the engine seeds one, posts 50% extra cost, starts a 14-day withdrawal and sets a follow-up day, but nothing in the UI names that follow-up or its countdown',
    );
    await expect(
      office.getByRole('region', { name: /follow-up/i }),
    ).toBeVisible();
    await expect(office.getByText(/next check/i).first()).toBeVisible();
  });

  test('Procedure records are bounded and the cap is explained when reached.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'History' }).click();
    // The History tab renders the linked-record list.
    await expect(
      office.getByRole('region', { name: 'Linked records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: procedure records are bounded at 20 and dropped oldest-first, but the cap is never explained and the history tab shows only generic linked records',
    );
    await expect(
      office.getByText(/20 of 20 records|record cap|oldest retires/i),
    ).toBeVisible();
  });

  test('Withdrawal blocks the sale and links to the countdown.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Sell' }).click();
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    await expect(gate).toBeVisible();
    // The gate publishes the ordered checks; the certificate is honestly "not checked".
    await expect(gate.getByText('Treatment withdrawal', { exact: true })).toBeVisible();
    await expect(gate.getByText('Movement certificate', { exact: true })).toBeVisible();
    await expect(gate.getByText('Not checked').first()).toBeVisible();
    test.fail(
      true,
      'gap: withdrawal is a flat gate row with no link to its countdown - the herd page shows a treatment clock, but the sale-block line does not link to it',
    );
    await expect(
      office.getByRole('link', { name: /countdown|withdrawal/i }),
    ).toBeVisible();
  });

  test('The welfare report shows its drivers and the procedures that move them.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Health' }).click();
    await expect(
      office.getByRole('region', { name: 'Species header' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the welfare report is a chip and a parts line, not a report - no trend, no driver table, no "which procedure moves this", and no text summary for the gauge',
    );
    await expect(
      office.getByRole('region', { name: /welfare report/i }),
    ).toBeVisible();
    await expect(office.getByText(/drivers?/i).first()).toBeVisible();
  });

  test('Any value the engine does not publish - an exact complication outcome, a future welfare index - shows an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Health' }).click();
    await expect(
      office.getByRole('region', { name: 'Mineral safety' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no procedure surface exists, so an unpublished complication outcome or future welfare index has no honest unavailable state to render',
    );
    await expect(office.getByText(/complication outcome.*not published/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or herd/worker id appears on the procedure dialog; the operator is chosen from a labelled picker.', async ({
    page,
  }) => {
    await startFarm(page);
    const wizard = await careWizard(page);
    await expect(wizard).toBeVisible();
    // The herd row is labelled by its raw id in mono and offers no operator.
    await expect(wizard.getByText('H-001')).toBeVisible();
    test.fail(
      true,
      'gap: there is no procedure dialog with an operator picker - operatorId is a blind field with no worker entity options, so a named hand with specialty and certification cannot be chosen',
    );
    await expect(
      wizard.getByRole('combobox', { name: /operator/i }),
    ).toBeVisible();
  });

  test('Head count is a bounded whole number (1 to herd head), unit-labelled, defaulted to the due head, and the total cost updates from it.', async ({
    page,
  }) => {
    await startFarm(page);
    const wizard = await careWizard(page);
    await expect(wizard).toBeVisible();
    test.fail(
      true,
      'gap: no procedure dialog exists with a bounded head-count stepper, a default and a running total cost - head is a generic integer with min 1 and no max',
    );
    await expect(
      wizard.getByRole('spinbutton', { name: /head count/i }),
    ).toBeVisible();
  });

  test('The complication chance is labelled an estimate, and an unpublished welfare driver reads "not published", never 0.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Health' }).click();
    await expect(
      office.getByRole('region', { name: 'Mineral safety' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no procedure dialog shows a complication chance, and the welfare parts print raw numbers without a "not published" state',
    );
    await expect(office.getByText(/complication chance/i)).toBeVisible();
    await expect(office.getByText(/\(estimate\)/i).first()).toBeVisible();
  });

  test('The review stage shows head, operator, cost, risk, withdrawal and welfare together before confirm, and the confirm ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const wizard = await careWizard(page);
    await expect(wizard).toBeVisible();
    // The wizard has a preview stage, but it only repeats the generic plan lines.
    await expect(wizard.getByText(/Nothing is committed here/i)).toBeVisible();
    test.fail(
      true,
      'gap: the care wizard preview is generic plan lines, not a procedure review with head, operator, cost, risk, withdrawal and welfare together, and no in-dialog procedure receipt exists',
    );
    await expect(wizard.getByText(/complication estimate/i)).toBeVisible();
    await expect(wizard.getByText(/withdrawal/i)).toBeVisible();
  });

  test('At 360 px the dialog has no horizontal overflow and 44 px targets, axe has no serious/critical violations, and Escape closes with focus returned to the herd card.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    // The herd page tabs keep working at a phone width with focus restored.
    await page.setViewportSize({ width: 360, height: 740 });
    const tablist = office.getByRole('tablist', { name: 'Herd page sections' });
    await expect(tablist).toBeVisible();
    test.fail(
      true,
      'gap: there is no procedure dialog to measure at 360 px, axe-scan, or close with Escape back to a herd card; action buttons are 28 px, below the 44 px target',
    );
    await expect(
      office.getByRole('button', { name: /procedure/i }).first(),
    ).toBeVisible();
  });
});
