import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Consequence audit: layer hens and eggs - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Animals desk flock page, the coop and
 * range card, the egg basket, the brooder card, the litter card, the health
 * board, the standstill and movement card, and the egg sale gate.
 *
 * Analysis (Partially supported): the poultry herd page shows eggs ready,
 * laying head, the lay multiplier, the flock light program and a poultry batch
 * timeline, but the egg basket does not separate collected from uncollected
 * stock, and the brooder, litter, cold chain, standstill, depopulation and
 * movement certificate have no player-facing card.
 *
 * Results (prompt_results/consequences/animals/04-layer-hens-and-eggs): overall
 * Partially functional; gates 6/10 strict pass (4, 6 and 9 pass with caveats;
 * 10 partially functional); findings 4 medium, 6 low - floor-egg aging ignores
 * the actual coop temperature (M-01), the warm cold-chain branch is unreachable
 * because no egg-lot writer stamps holdingTempC (M-02), and the shared disposal
 * charge is priced from the newest death (M-04).
 */
const prompt = loadPrompt('consequences/animals/04-layer-hens-and-eggs.md');

/** The farm office with the Animals desk open. */
async function animalsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the opening flock's page; it renders inside the office dialog. */
async function flockPage(page: Page): Promise<Locator> {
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
  test("The opening flock's zero feed and water reserve is surfaced immediately, not after the first night.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    const card = office.getByRole('group', { name: /^Herd / }).first();
    // The herd board names the empty reserves with the consequence, on day 1.
    await expect(card.getByText(/Feed: 0 kg - ration or restock/)).toBeVisible();
    await expect(card.getByText(/Water: 0 L - refill troughs/)).toBeVisible();
    await card.getByRole('button', { name: /Open herd page for/ }).click();
    const meters = office.getByRole('region', { name: 'Reserve meters' });
    await expect(
      meters.getByRole('progressbar', { name: 'Feed days remaining' }),
    ).toHaveAttribute('aria-valuetext', /0 d/);
    await expect(
      meters.getByRole('progressbar', { name: 'Water days remaining' }),
    ).toHaveAttribute('aria-valuetext', /0 d/);
  });

  test('Litter decay debits health nightly and the penalty persists until the litter is changed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    const card = office.getByRole('group', { name: /^Herd / }).first();
    // Bedding is one of the published welfare parts, and a chore is due.
    await expect(card.getByText(/Welfare parts:/)).toBeVisible();
    await expect(card.getByText(/Bedding \d/).first()).toBeVisible();
    await expect(
      office.getByText(/Turn and top up poultry litter due on/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: Gate 3 (Pass) applies the nightly litter decay (2 points, health debited below 40), but the desk shows a thin care chip, not a litter card with age, wetness and the nightly health debit; the penalty and the change action are not explained',
    );
    await office.getByRole('button', { name: /Open herd page for/ }).click();
    await expect(office.getByRole('region', { name: /litter/i })).toBeVisible();
    await expect(office.getByText(/health.*night|nightly.*health/i)).toBeVisible();
  });

  test('Uncollected egg units accrue and are visibly distinct from collected stock.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await flockPage(page);
    await office.getByRole('tab', { name: 'Eggs' }).click();
    const eggs = office.getByRole('region', { name: 'Eggs' });
    await expect(eggs).toBeVisible();
    await expect(eggs.getByRole('rowheader', { name: 'Eggs ready' })).toBeVisible();
    await expect(eggs.getByRole('rowheader', { name: 'Laying head' })).toBeVisible();
    test.fail(
      true,
      'gap: M-01 - the egg basket is one number: no collected stock, no age, no grade and no broken or contaminated share, even though floor-egg degradation and collectable units are computed (floor-egg aging also ignores the actual coop temperature)',
    );
    await expect(eggs.getByText(/collected/i)).toBeVisible();
    await expect(eggs.getByText(/uncollected/i)).toBeVisible();
  });

  test('A contaminated or withdrawn egg lot is refused at every outlet, including the spent-hen buyer.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await flockPage(page);
    await office.getByRole('tab', { name: 'Sell' }).click();
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    await expect(gate.getByText('Treatment withdrawal', { exact: true })).toBeVisible();
    await expect(gate.getByText('Blocked').first()).toBeVisible();
    await expect(gate.getByText(/blocks this sale/)).toBeVisible();
    test.fail(
      true,
      'gap: Gate 8 (Pass) refuses every outlet from persisted truth, but the gate is herd-level and has no shell or housing multiplier and no spent-hen outlet, so "every outlet" cannot be shown',
    );
    await expect(
      office.getByRole('region', { name: /egg outlets|spent hen/i }),
    ).toBeVisible();
  });

  test('HPAI standstill and depopulation show the indemnity, the movement limits and the history kept.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await flockPage(page);
    await office.getByRole('tab', { name: 'Sell' }).click();
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    // The standstill is a first-class row in the ordered gate.
    await expect(gate.getByText('Movement standstill', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: Gate 5 (Pass) persists the standstill state, but it is only a chip and a gate row - there is no HPAI card, no indemnity preview and no depopulation flow, and the movement certificate is not a catalog verb',
    );
    await expect(
      office.getByRole('region', { name: /standstill|depopulation/i }),
    ).toBeVisible();
    await expect(office.getByText(/indemnity/i)).toBeVisible();
  });

  test('Egg storage above the safe temperature downgrades the lot at settlement.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await flockPage(page);
    await office.getByRole('tab', { name: 'Eggs' }).click();
    await expect(
      office.getByRole('region', { name: 'Eggs' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: M-02 and Gate 6 (Pass with gaps) - the warm cold-chain branch is unreachable because no egg-lot writer stamps holdingTempC, and egg storage temperature has no surface; the player only sees a notice after EGG_COLD_CHAIN or EGG_STALE posts',
    );
    await expect(office.getByText(/egg storage/i)).toBeVisible();
    await expect(office.getByText(/°C/).first()).toBeVisible();
  });

  test('Chore claims cannot double-credit or double-charge.', async ({ page }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Species chores')).toBeVisible();
    await expect(office.getByText(/due$/).first()).toBeVisible();
    await expect(
      office.getByRole('button', { name: 'Run a species chore' }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: Gate 7 (Pass) guards each chore once per tick/day, but the player sees a generic tool form with no claim state and no receipt, so a second claim cannot be refused or shown as already paid',
    );
    await expect(office.getByText(/already claimed|claim receipt/i)).toBeVisible();
  });

  test('Every chore is one tap with the flock preselected; count fields are bounded, unit-labelled and defaulted.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await office.getByRole('button', { name: 'Run a species chore' }).first().click();
    const action = page.getByRole('dialog').last();
    // The flock is preselected and the chore is a labelled picker.
    await expect(action.getByLabel('Target')).toContainText('H-001');
    await expect(action.getByLabel('Chore')).toBeVisible();
    await expect(action.getByText(/Choose one of 4 options/)).toBeVisible();
    test.fail(
      true,
      'gap: the chore dialog carries no count field at all (mortality pickup and thinning counts are missing), so nothing is bounded, unit-labelled or defaulted even though the engine clamps head and egg units',
    );
    await expect(action.getByRole('spinbutton').first()).toBeVisible();
  });

  test('The egg sale receipt shows dozens, grade, multipliers and cash; a refusal keeps the lot and the release path.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await flockPage(page);
    await office.getByRole('tab', { name: 'Sell' }).click();
    await expect(
      office.getByRole('region', { name: 'Sale gate' }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: Gate 9 (Pass with one open shared defect) posts the lots once, but there is no egg sale receipt - the gate only reports the herd-level block, with no dozens, grade, multipliers or cash line',
    );
    await expect(office.getByText(/dozens/i)).toBeVisible();
    await expect(office.getByText(/multiplier/i)).toBeVisible();
  });

  test('Depopulation shows the indemnity and the records kept before its confirm can enable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await flockPage(page);
    await expect(office.getByText('Herd page').first()).toBeVisible();
    test.fail(
      true,
      'gap: depopulation with indemnity is engine-only (verification #17: an explicit head count or all:true is required) - there is no preview, no acknowledgement and no records-kept statement, so confirm can never be gated on them',
    );
    await expect(
      office.getByRole('region', { name: /depopulation/i }),
    ).toBeVisible();
    await expect(office.getByText(/records kept/i)).toBeVisible();
  });

  test('The flock page at 360 px has no horizontal overflow and 44 px chore targets.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await flockPage(page);
    await noOverflow360(page, { dialog: true });
    // Engine authority (verification #2): the 1,500-head layer housing cap
    // refuses an oversized purchase before any cash or head moves.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const tooMany = await submitTurn(page.request, sessionId, [
        { name: 'buy_livestock', args: { species: 'layer', head: 1_501 } },
      ]);
      expect(tooMany.ok, 'buying past the 1,500-head cap is refused').toBe(false);
      expect(tooMany.code).toBe('HOUSING_CAP_EXCEEDED');
    } finally {
      await stopSession(page.request, sessionId);
    }
    const short = await office.locator('button:visible').evaluateAll((all) =>
      all
        .map((button) => Math.round(button.getBoundingClientRect().height))
        .filter((height) => height > 0 && height < 44),
    );
    test.fail(
      true,
      'gap: chore chips and action buttons are size="sm" at 28 px, below the 44 px target',
    );
    expect(short, 'every visible chore target is at least 44 px').toEqual([]);
  });

  test('Axe reports no serious/critical violations with the standstill and depopulation dialogs open.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await flockPage(page);
    test.fail(
      true,
      'gap: the surface has serious axe violations (color-contrast) and there is no standstill dialog and no depopulation dialog to open',
    );
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('button', { name: /standstill/i }).first(),
    ).toBeVisible();
    await expect(
      office.getByRole('button', { name: /depopulat/i }).first(),
    ).toBeVisible();
  });
});
