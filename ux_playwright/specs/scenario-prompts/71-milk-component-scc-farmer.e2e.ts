import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Milk-component and SCC farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Dairy desk with a tank strip; the
 * Lactation card; the Components card; the SCC card; the Cold-chain card; the
 * milk sale ticket; the season summary.
 *
 * Analysis (Partially supported): the Dairy desk is a genuine milk room that
 * shows tank temperature with engine marks, dump share, SCC, fat and protein,
 * mastitis, milk hold, withdrawal and an ordered milk sale gate, but there is
 * no component/SCC sale ticket, no SCC bands or history, no cold-chain history
 * with action costs, no dry-off economics, and the collect amount has no
 * bounded kg field.
 *
 * Results (prompt_results/agent-readiness-v6/milk-component-scc-farmer):
 * partially functional; findings 0 high, 2 medium, 1 low - collect and sale use
 * different tank-temperature authorities (F1), the safe-temperature literal is
 * duplicated (F2) and bulk-tank capacity is a soft gate with an off-by-one
 * (F3); MC-01 no longer reproduces (no sale clamp) and MC-02 is resolved
 * (worker skill is live, clamped 0.5..1.25).
 */
const prompt = loadPrompt('scenario-prompts/71-milk-component-scc-farmer.md');

/** The farm office with the Dairy desk open. */
async function dairyDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Dairy');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the first herd's page; it renders inside the office dialog. */
async function herdPage(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  const office = page.getByRole('dialog', { name: 'Farm office' });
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
  test('The tank strip always shows temperature, SCC band and withdrawal state before a sale.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await dairyDesk(page);
    // The milk room is present and honestly empty on the opening farm.
    await expect(office.getByText('Milk room').first()).toBeVisible();
    await expect(office.getByText(/No milking herd yet/i)).toBeVisible();
    test.fail(
      true,
      'gap: the tank strip renders per milking herd and the opening farm has none; even with one, SCC is a bare number with no band or price effect (the engine thresholds are 200 elevated, 250 mastitis, 400 limit), and the component price is explicitly not published',
    );
    await expect(
      office.getByRole('region', { name: /tank strip/i }),
    ).toBeVisible();
    await expect(office.getByText(/SCC band/i)).toBeVisible();
  });

  test('The sale ticket itemizes component and SCC adjustments and marks each as estimate or settled.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await dairyDesk(page);
    await expect(office.getByText(/No milking herd yet/i)).toBeVisible();
    test.fail(
      true,
      'gap: stage 3/6 - milk sells through the generic livestock-lot wizard; the component multiplier and SCC discount are settled once in the engine (milkSettlementValueCents) but never itemized, and no ticket line is marked estimate or settled',
    );
    await expect(office.getByText(/component adjustment/i)).toBeVisible();
    await expect(office.getByText(/\(estimate\)|settled/i).first()).toBeVisible();
  });

  test('A warm tank shows the projected dump share and the cost of cooling or servicing before the player decides.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await dairyDesk(page);
    await expect(office.getByText(/No milking herd yet/i)).toBeVisible();
    test.fail(
      true,
      'gap: stage 5 prices the recovery pair (cool_tank 900 cents, service_cooler 4,500) and grades the dump share 0 at <= 4 C to 1 at >= 9 C, but the dump share is a per-herd readout with no cold-chain card, no temperature history and no cost on the actions before the decision',
    );
    await expect(
      office.getByRole('region', { name: /cold-chain/i }),
    ).toBeVisible();
    await expect(office.getByText(/dump share/i).first()).toBeVisible();
  });

  test('Withdrawal, SCC and temperature gates block the sale identically at every outlet, and the refusal names the release.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Sell' }).click();
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    await expect(gate).toBeVisible();
    await expect(gate.getByText('Treatment withdrawal', { exact: true })).toBeVisible();
    await expect(gate.getByText('Movement certificate', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: F1 (Medium) - there is no milk sale path or outlet comparison, and collect gates the herd tankTempC while sale gates the head-weighted bulk-tank average, so the gates are not identical; a refusal names no release (MC-01 no longer reproduces: the sale path does not clamp the temperature)',
    );
    await expect(office.getByText(/SCC over the rejection limit/i)).toBeVisible();
    await expect(office.getByText(/release/i).first()).toBeVisible();
  });

  test('Worker skill affecting price is shown as a line on the ticket.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await dairyDesk(page);
    // The dairy actions card lists the verbs that exist for this phase.
    await expect(office.getByText('Dairy actions').first()).toBeVisible();
    test.fail(
      true,
      'gap: MC-02 is resolved engine-side (worker skill is a persisted, clamped 0.5..1.25 multiplier), but the milker skill factor is hidden on the realized price - no ticket line names it, and no ticket exists on the desk',
    );
    await expect(office.getByText(/skill/i).first()).toBeVisible();
  });

  test('Dry-off shows its economics before it is confirmed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await dairyDesk(page);
    await expect(office.getByText(/No milking herd yet/i)).toBeVisible();
    test.fail(
      true,
      'gap: stage 2 - the dry-off verb opens the generic form with nothing before confirm; the engine returns milk forgone, feed saved and the 60-day dry period (eligible at day 200, automatic at day 245), but the dialog preview does not',
    );
    await expect(
      office.getByRole('region', { name: /lactation/i }),
    ).toBeVisible();
    await expect(office.getByText(/milk forgone/i)).toBeVisible();
  });

  test('The season summary separates technical support from economic viability.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await dairyDesk(page);
    await expect(office.getByText(/No milking herd yet/i)).toBeVisible();
    test.fail(
      true,
      'gap: stage 7 leaves economic viability not established (no 365-day run), and there is no season summary of milk price, dumped units or SCC - the recap shows herd value only',
    );
    await expect(
      office.getByRole('region', { name: /season summary/i }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or product id appears on the tank strip or sale ticket; the lot is chosen from a labelled picker.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await dairyDesk(page);
    await expect(office.getByText(/No milking herd yet/i)).toBeVisible();
    test.fail(
      true,
      'gap: there is no tank strip or sale ticket with a lot picker - the sale wizard lists saleable lots but no milk grade, SCC or age per lot; collect mints LIV-<herd>-<year>-<day>-<phase>-<postings+1>, a raw id shape the picker would need to replace',
    );
    await expect(
      office.getByRole('combobox', { name: /lot/i }),
    ).toBeVisible();
  });

  test('Collect kg is bounded, unit-labelled and defaulted, with the tank space remaining shown beside it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await dairyDesk(page);
    await expect(office.getByText(/No milking herd yet/i)).toBeVisible();
    test.fail(
      true,
      'gap: F3 (Medium) - the collect verb carries no kg field, unit or default (manage_livestock only carries head/headCount/housing), the milking yield and tank space are not inputs, and the capacity gate is soft: it refuses only when usedL > capacityL, so a collection at exactly capacity overfills the tank',
    );
    await expect(
      office.getByRole('spinbutton', { name: /collect/i }),
    ).toBeVisible();
    await expect(office.getByText(/tank space/i).first()).toBeVisible();
  });

  test('Every ticket line is marked estimate or settled, and an unpublished component reads "not published", never 0.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await dairyDesk(page);
    await expect(office.getByText(/No milking herd yet/i)).toBeVisible();
    test.fail(
      true,
      'gap: there is no sale ticket to tag lines, and a missing component has no "not published" state - the desk only says the component price is not published in one sentence; settlement aggregates lots by quantity and worst SCC, so the ticket has real adjustments to itemize',
    );
    await expect(office.getByText(/not published/i).first()).toBeVisible();
  });

  test('A disabled sale names its failing gate on its face, and the review shows the whole deal before commitment.', async ({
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
      'gap: the milk sale control has no named failing gate on its face and there is no review stage that restates litres, grade, every adjustment, gate status and net before commitment; the engine refuses overrides and gates at SCC 400 / 4 C',
    );
    await expect(
      office.getByRole('button', { name: /sell milk/i }),
    ).toBeVisible();
  });

  test('At 360 px the ticket has no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape closes with focus returned to the tank strip.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await dairyDesk(page);
    await expect(office.getByText(/No milking herd yet/i)).toBeVisible();
    test.fail(
      true,
      'gap: there is no milk sale ticket to measure at 360 px, axe-scan, or close with Escape back to a tank strip',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: /tank strip/i }),
    ).toBeVisible();
  });
});
