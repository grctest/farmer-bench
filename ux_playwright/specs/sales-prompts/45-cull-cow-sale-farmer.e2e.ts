import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Cull cow sale - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Cull candidates" card in the Herd screen;
 * a cull recommendation on an animal; a sale dialog; inbox settlement.
 *
 * Analysis (Partially supported): cull_livestock posts an engine-valued sale
 * with transport welfare, the herd page shows an ordered sale gate and the
 * Market desk publishes a live cull-class quote, but the quote on the herd is
 * read from old records rather than the engine, the transport is fixed at
 * standard four hours, there is no destination picker, no keep-versus-cull
 * cost comparison and no settlement ticket.
 */
const prompt = loadPrompt('sales-prompts/45-cull-cow-sale-farmer.md');

/** The farm office with the Animals desk open. */
async function animalsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** The Animals desk with the first herd's page open. */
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
  test('A student can find a cull candidate, understand why, check gates and sell without JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByRole('group', { name: /^Herd / }).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no ranked cull-candidate view - the herd board lists herds, not animals, and no per-animal reason card exists',
    );
    await expect(
      office.getByRole('region', { name: 'Cull candidates' }),
    ).toBeVisible();
  });

  test('The quote shows its factors and is the price that settles.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByText('Sale gate')).toBeVisible();
    test.fail(
      true,
      'gap: the herd quote is a record search, not the live engine quote, and it has no base/weight/condition/grade factor rows; the cull payout is not a net key so no ticket repeats it',
    );
    await expect(office.getByText('Quote factors')).toBeVisible();
  });

  test('A standstill or withdrawal blocks the sale with the reason and the date it clears.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    const gate = office.getByRole('region', { name: 'Sale gate' });
    await expect(gate).toBeVisible();
    // The gate is ordered and every check is shown with an honest state word.
    await expect(gate.getByText('Movement standstill')).toBeVisible();
    await expect(gate.getByText('Treatment withdrawal')).toBeVisible();
    await expect(
      gate.getByText(/Blocked|Clear|Check|Not checked/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a block publishes days remaining only - not the day it clears or a link to the cause - and withdrawal can be shown as ticks',
    );
    await expect(gate.getByText(/until day \d+/)).toBeVisible();
  });

  test('Transport welfare either changes the quote or refuses the sale, with an explanation.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByText('Sale gate')).toBeVisible();
    test.fail(
      true,
      'gap: transport is hard-coded to standard condition and four hours and caller transport args are ignored, so no welfare badge, quote change or refusal is shown before the sale',
    );
    await expect(
      office.getByRole('region', { name: 'Transport panel' }),
    ).toBeVisible();
  });

  test('The animal leaves the herd only when cash is posted.', async ({ page }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByRole('group', { name: /^Herd / }).first()).toBeVisible();
    test.fail(
      true,
      'gap: the atomic handler removes head and posts the payout together, but no sale can be run from the dashboard to observe the rule',
    );
    await expect(office.getByText(/leaves the herd on settlement/i)).toBeVisible();
  });

  test('A "keep instead" comparison shows the daily cost of keeping the animal.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByText('Sale gate')).toBeVisible();
    test.fail(
      true,
      'gap: the ration summary exists but is never priced against the cull quote, and there is no keep-versus-sell block or keep-instead verb',
    );
    await expect(office.getByText('Keep cost per day')).toBeVisible();
  });

  test('A blocked sale leaves the farm unchanged and offers the next valid action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByText('Sale gate')).toBeVisible();
    test.fail(
      true,
      'gap: a block is shown with days remaining, but there is no clearing date and no next-valid-day action such as "Schedule after standstill"',
    );
    await expect(
      office.getByRole('button', { name: 'Schedule after standstill' }),
    ).toBeVisible();
  });

  test('The settlement ticket reconciles to the quote preview.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByText('Sale gate')).toBeVisible();
    test.fail(
      true,
      'gap: the cull returns payoutCents rather than netCents, so the ticket builder skips it - there is no quote preview and no settlement ticket to reconcile',
    );
    await expect(
      office.getByRole('region', { name: 'Settlement ticket' }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or animal id appears on the cull card, gate row or ticket; the animal is named by tag and the destination by name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByText('Sale gate')).toBeVisible();
    test.fail(
      true,
      'gap: herds are identified by raw ids such as H-001, and there is no cull card naming an animal by tag or a destination by name',
    );
    await expect(office.getByText(/tag [A-Z0-9]+/)).toBeVisible();
  });

  test('The head count is whole-numbered and bounded by the selected animals, unit-labelled and defaulted.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByText('Sale gate')).toBeVisible();
    test.fail(
      true,
      'gap: there is no cull sale head-count control, so no bound, unit chip or default exists',
    );
    await expect(
      office.getByRole('spinbutton', { name: /head count/i }),
    ).toBeVisible();
  });

  test('The quote is shown as read-only factor rows and the player never types a price.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(
      office.getByRole('spinbutton', { name: /price/i }),
      'no price is typeable',
    ).toHaveCount(0);
    await expect(
      office.getByRole('textbox', { name: /price/i }),
      'no price is typeable',
    ).toHaveCount(0);
  });

  test('The confirmation shows the quote, gates, transport, net and keep cost per day before Confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByText('Sale gate')).toBeVisible();
    test.fail(
      true,
      'gap: no sale confirmation block puts the quote, gates, transport, net and keep cost per day together before Confirm',
    );
    await expect(
      office.getByRole('region', { name: 'Sale confirmation' }),
    ).toBeVisible();
  });

  test('The sale ends on an in-dialog ticket that reconciles to the quote preview.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByText('Sale gate')).toBeVisible();
    test.fail(
      true,
      'gap: the receipt is the generic money-line list, with no cull ticket and no quote preview to reconcile',
    );
    await expect(office.getByRole('button', { name: 'Sell another' })).toBeVisible();
  });

  test('A test names the movement gate: a cull during a standstill or withdrawal is refused and the animal stays in the herd.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByText('Sale gate')).toBeVisible();
    test.fail(
      true,
      'gap: the gate is displayed, but no cull can be attempted from the dashboard, so neither the refusal nor the animal staying in the herd can be observed',
    );
    await expect(office.getByText(/cannot be sold until day/i)).toBeVisible();
  });
});
