import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean } from '../../support/probes.ts';

/**
 * Dead-stock and disposal farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an Animals desk with a Mortality tab; a
 * deadstock card with the deadline clock; a disposal dialog; a method
 * comparison; a waste-status panel; an inspection notice; a compounding
 * ledger; suggestion cards and journal/inbox lines.
 *
 * Analysis (Not supported): the engine records deaths, a renderer/compost
 * disposal clock, a late fine and compounding, and a bounded Disposal slice
 * reaches the Market desk, but the dashboard has no mortality card, no
 * disposal verb with a method comparison, no deadline clock, no compounding
 * ledger and no deadstock receipt; the only player-facing traces are a raw
 * engine slice and a refusal when dead animals are sold.
 *
 * Results (prompt_results/agent-readiness-v6/dead-stock-disposal-farmer):
 * partially functional; findings 1 high, 5 medium, 1 low in the README (F1-F8)
 * - the predation dispose path cannot be invoked (F1), husbandry dispose cannot
 * select compost (F2), the disposal slice names a tool that cannot dispose
 * (F3), compounding is one-shot per death (F4), the two Night inspection passes
 * disagree (F5), there is no inspection preview (F6) and predation disposal
 * leaves the deadstock sale gate blocked (F7).
 */
const prompt = loadPrompt('scenario-prompts/69-dead-stock-disposal-farmer.md');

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

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every death shows its severity, deadline hours and days since death.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board').first()).toBeVisible();
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    // No herd tab is a mortality surface - the death clock has nowhere to live.
    await expect(office.getByRole('tab', { name: 'Health' })).toBeVisible();
    await expect(office.getByRole('tab', { name: 'Mortality' })).toHaveCount(0);
    test.fail(
      true,
      'gap: F3 (Medium) - the Animals desk has no Mortality tab or deadstock card; the only mortality readout is the raw Disposal slice buried under the Market desk whose enablingTool names manage_livestock, a tool with no dispose action, so a death never shows its severity-scaled deadline (round(24 + 48 x severity), 24-72 h), deadline hours or days since death',
    );
    await expect(office.getByText(/days since death/i)).toBeVisible();
    await expect(office.getByText(/deadline/i)).toBeVisible();
    await expect(office.getByText(/24|72/).first()).toBeVisible();
  });

  test('Each method shows its cost, availability and required resource.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Sell' }).click();
    await expect(
      office.getByRole('region', { name: 'Sale gate' }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F2 (Medium) and F1 (High) - there is no method comparison: husbandry dispose always defaults to render at 5,000 cents because method is not in the schema (compost 1,500 is unreachable), the predation path (render 1,800 / compost 400 / bury 600) cannot be invoked at all, compost needs bedding within 30 days, and no row shows cost, availability or the needed resource',
    );
    await expect(
      office.getByRole('region', { name: /method comparison/i }),
    ).toBeVisible();
    await expect(office.getByText(/renderer/i).first()).toBeVisible();
    await expect(office.getByText(/compost/i).first()).toBeVisible();
    await expect(office.getByText(/bedding/i).first()).toBeVisible();
    await expect(office.getByText(/1,500|5,000|\$15|\$50/).first()).toBeVisible();
  });

  test('One disposal clears the clock and a second attempt is refused without a double charge.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Sell' }).click();
    await expect(
      office.getByRole('region', { name: 'Sale gate' }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no disposal record or clock is reachable from a desk, so a second disposal cannot be refused and no double charge can be shown as avoided; the engine pairs one later disposal with one death (pairedDisposalClear) but the UI shows neither the pairing nor an already-complete refusal',
    );
    await expect(office.getByText(/already complete|double charge/i)).toBeVisible();
  });

  test('The compounding ledger states whether it is active in this ruleset and shows each fine.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F4 (Medium) - compounding is one-shot per death (first charge 2,250 cents, 1.5x growth and the 30,000 cap effectively unreachable) and is measured from the newest carcass; the engine publishes a preview with the would-be charge, cap and enteric pressure, yet the player sees only raw Disposal slice values and never whether compounding is active or what each late day costs',
    );
    await expect(office.getByText(/compounding/i).first()).toBeVisible();
    await expect(office.getByText(/active in this ruleset/i)).toBeVisible();
    await expect(office.getByText(/2,250|30,000|\$22\.50|\$300/).first()).toBeVisible();
  });

  test('A dead animal cannot reach any sale outlet.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Sell' }).click();
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    await expect(gate).toBeVisible();
    // Every sale outlet runs the same ordered gate; a dead animal is refused
    // by the engine with DEADSTOCK_NOT_SALEABLE, but no desk shows its state.
    await expect(gate.getByText('Movement certificate', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: F7 (Medium) - the engine refuses a deadstock sale with DEADSTOCK_NOT_SALEABLE, but the predation dispose path never retires dead individual rows so the gate stays blocked after a paid disposal, and no herd surface marks a dead animal or repeats "deadstock must be disposed of, not sold"; the gate has no deadstock row',
    );
    await expect(office.getByText(/dead.?stock.*sale|dead.*cannot be sold/i).first()).toBeVisible();
  });

  test('An inspection shows its finding, fine and response action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The waste board owns duties, notices, fines and the pollution rider.
    await expect(office.getByText('Waste duties').first()).toBeVisible();
    await expect(office.getByText(/Overdue: \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: F5 (Medium) and F6 (Medium) - the Manure desk waste board has no inspection history or next collection, the two Night passes disagree on dead stock (count-based vs never including it) and can post two notices, there is no read-only inspection preview, and a notice only renders a Respond button when the tool is in the catalog; the Animals desk shows nothing of it',
    );
    await expect(
      office.getByRole('region', { name: /inspection notice/i }),
    ).toBeVisible();
    await expect(office.getByText(/finding/i).first()).toBeVisible();
  });

  test('Any value the engine does not publish - a future pathogen outcome, a hidden inspection result - shows an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Health' }).click();
    await expect(
      office.getByRole('region', { name: 'Herd alerts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no deadstock or inspection surface exists, so an unpublished pathogen outcome or hidden inspection result has no honest unavailable state; F6 confirms the seeded inspection outcome has no read-only caller',
    );
    await expect(
      office.getByRole('region', { name: /inspection/i }),
    ).toBeVisible();
    await expect(office.getByText(/not published/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or disposal code appears on the disposal dialog; the method is a labelled row, not a typed code.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board').first()).toBeVisible();
    test.fail(
      true,
      'gap: F3 (Medium) - there is no disposal dialog with labelled method rows; deadstock disposal is not a guided surface at all, only a raw Disposal slice naming manage_livestock',
    );
    await expect(
      office.getByRole('radio', { name: /renderer/i }),
    ).toBeVisible();
    await expect(
      office.getByRole('radio', { name: /compost/i }),
    ).toBeVisible();
  });

  test('Head is a bounded whole number with its unit and default, and the cost and hours remaining update beside it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no disposal dialog, so no bounded head stepper, unit, default or live cost and hours beside it - head is a generic integer field and the method keys are not curated',
    );
    await expect(
      office.getByRole('spinbutton', { name: /head/i }),
    ).toBeVisible();
    await expect(office.getByText(/hours remaining/i).first()).toBeVisible();
  });

  test('An unavailable method is disabled with its visible reason, and an unpublished deadline reads "not published", never 0 hours.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board').first()).toBeVisible();
    test.fail(
      true,
      'gap: F2 (Medium) - no disposal methods are reachable to be disabled with a reason (compost returns COMPOST_COLD with no bedding within 30 days), and no deadline is ever labelled "not published" instead of a number',
    );
    await expect(office.getByText(/deadline not published/i)).toBeVisible();
    await expect(office.getByText(/no fresh bedding/i).first()).toBeVisible();
  });

  test('The review stage shows cost, hours remaining, pathogen risk and resource need before confirm, and the confirm ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no disposal review stage or in-dialog receipt restating cost, hours remaining, pathogen risk and resource need - the engine result already carries disposal {code, fineCents, daysSinceDeath, method, methodCents}, but the shared receipt stage is reached by no disposal action',
    );
    await expect(office.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(office.getByText(/pathogen risk/i).first()).toBeVisible();
  });

  test('At 360 px the method comparison has no horizontal overflow, axe is serious/critical clean, and Escape closes with focus returned to the deadstock card.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no disposal dialog or deadstock card to measure at 360 px, axe-scan, or close with Escape and focus return',
    );
    await axeClean(page, { dialog: true });
    await office.getByRole('button', { name: /dispose|deadstock/i }).first().click();
  });
});
