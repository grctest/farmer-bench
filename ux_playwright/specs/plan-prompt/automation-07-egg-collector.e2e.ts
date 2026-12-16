import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Egg collector - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Poultry barn machine slot, an Automation
 * card, a morning "Eggs collected" inbox card, and a sale suggestion.
 *
 * Analysis (Partially supported): the collector is a real asset (3,200,000¢
 * capital, 200,000¢ annual maintenance, 2 kW, 1.25 h saved, 0.5 h kept, 200-head
 * layer gate, overnight_work_continuation rule) and its nightly effect creates
 * a graded egg lot at the catalog egg price, while the Animals desk shows eggs
 * ready, laying head and lay multiplier and the storage and market desks show
 * the resulting lot; but there is no collector card with the bound flock by
 * name or dozens collected, no morning egg card with a Sell action and a
 * withdrawal chip, and the one egg surface prints the raw enabling tool name.
 *
 * Results (prompt_results/entity-readiness/automation/egg-collector):
 * partially functional; findings 0 critical, 0 high, 5 medium, 6 low - a
 * contaminated egg lot is quarantined but has no lawful cure because
 * `eggContaminationPct` is never stamped (EG-M1); schemas hide `linkedId`/
 * `assetId` (EG-M2), service re-bills the annual fee per wear cycle (EG-M3),
 * labour is credited for worn or unbound assets (EG-M4) and outage args are
 * rejected (EG-M5).
 */
const prompt = loadPrompt('plan-prompt/automation-07-egg-collector.md');

/** Open the Equipment desk, where the Automation card and Power panel live. */
async function equipment(page: Page): Promise<Locator> {
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: /Nightly farm log/ }),
  ).toBeVisible();
  return office;
}

/** Open the first flock's herd page on its Eggs tab. */
async function eggsTab(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await office
    .getByRole('button', { name: /Open herd page for/ })
    .first()
    .click();
  await office.getByRole('tab', { name: 'Eggs' }).click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can buy, bind and sell collected eggs without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await eggsTab(page);
    // The egg readout is real, but it points at the raw tool name.
    const eggs = office.getByRole('region', { name: 'Eggs' });
    await expect(eggs).toBeVisible();
    await expect(eggs.getByText('Eggs ready')).toBeVisible();
    test.fail(
      true,
      'gap: the egg panel prints "Collect with collect_eggs" and there is no collector card, bind flow or morning Sell action in plain words; the collection itself is real (AUTO_EGG_DOZENS_PER_HEAD = 0.08, bounded by accrued production and valued at EGG_CENTS_PER_DOZEN)',
    );
    await expect(eggs.getByText(/Collect eggs/)).toBeVisible();
  });

  test('Purchase and service show a preview and confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Automation', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no collector purchase or service dialog exists - the 3,200,000¢ capital, 2 kW load and 200,000¢ service are never previewed; EG-M3 re-bills 200,000 c per ~100-night wear cycle (~930k/year against the advertised 200,000)',
    );
    await expect(office.getByText(/200,000/)).toBeVisible();
  });

  test('Collected lots and sales appear in the journal/inbox and are inspectable.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    const turns = page.getByRole('region', { name: /Journal turns/ });
    await expect(turns).toBeVisible();
    test.fail(
      true,
      'gap: no egg lot or egg sale line with grade and price is posted to the journal, and no morning card keeps the receipt; EG-M1 also books livestock_sales revenue at collection for a lot that can never be sold',
    );
    await expect(turns.getByText(/dozen/i)).toBeVisible();
  });

  test('The egg price shown matches the catalog/market value.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await eggsTab(page);
    const eggs = office.getByRole('region', { name: 'Eggs' });
    await expect(eggs).toBeVisible();
    test.fail(
      true,
      'gap: no per-dozen egg price is shown on the egg surface - the market table carries it separately - and there is no "price not available" state; the engine values the lot from EGG_CENTS_PER_DOZEN (catalog, 320 fallback), so the card must follow that number.',
    );
    await expect(eggs.getByText(/¢\/dozen/)).toBeVisible();
  });

  test('Withdrawal blocks egg sale with the days remaining.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await eggsTab(page);
    await expect(
      office.getByRole('region', { name: 'Eggs' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the withdrawal clocks and the herd sale gate exist, but no egg-lot surface carries a withdrawal chip and the Sell action has no days-remaining label; collection itself does not check withdrawal (the lot is created regardless), so the sale gate must be unmissable',
    );
    await expect(page.getByRole('button', { name: /Sell.*days? left/ })).toBeVisible();
  });

  test('Power loss or a worn collector stops collection with a next action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(
      office.getByRole('heading', { name: 'Power & backup' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: with no collector asset there is no stopped state and no named next action for power or wear; the 2 kW power gate itself is live (`power_unavailable` notice)',
    );
    await expect(office.getByText(/Check power/)).toBeVisible();
  });

  test('The 200-head minimum and cap are enforced clearly.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Automation', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the 200-layer-head gate (SCALE_NOT_MET) and the 20-asset cap (RECORD_CAP_EXCEEDED) appear only after a refusal; the cap header renders only once an asset exists',
    );
    await expect(office.getByText(/200 head/)).toBeVisible();
    await expect(office.getByText(/of 20|asset cap/i)).toBeVisible();
  });

  test('Labour saved and remaining appear in the crew panel.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(
      page.getByText(/employed · wages, skills, and standing duties/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the crew panel has no automation labour line - 1.25 h saved and 0.5 h kept live only in the Equipment desk header; EG-M4 credits the saving and charges 900 c/night upkeep for a worn or rule-unbound collector',
    );
    await expect(page.getByText(/1\.25 h\/day saved/)).toBeVisible();
  });

  test('Resale updates cash and NAV once.', async ({ page }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(
      office.getByRole('heading', { name: 'Power & backup' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no collector asset exists, so no resale line, single cash update or NAV removal is shown; the engine prices resale at capital x condition and posts once, but EG-L4 leaves the bound rule pointing at the sold asset',
    );
    await expect(office.getByText(/resale/i).first()).toBeVisible();
  });

  test('The collector card shows the bound flock by name, the 2 kW load, the rule state and the condition with a text state.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Automation', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no collector card exists - the generic asset row prints a raw target id, and no flock name, rule state or condition text state is tied to the egg flow; EG-M2 hides `assetId`, needed to disambiguate the shared overnight_work_continuation rule kind',
    );
    await expect(office.getByText(/Bound flock/)).toBeVisible();
  });

  test('The sale dialog shows dozens, the market price per dozen, the buyer and the withdrawal state, and blocks with the days remaining.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await eggsTab(page);
    await expect(
      office.getByRole('region', { name: 'Eggs' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no egg-specific sale dialog exists - dozens, per-dozen price, buyer and withdrawal state are never shown together; EG-M1 leaves a quarantined lot whose disposal tool refuses and whose suggested enabling tool is `sample_lot`, which cannot clear it.',
    );
    await expect(page.getByRole('dialog', { name: /Sell eggs/ })).toBeVisible();
  });

  test('Buy and Service preview the cash line and the effect before confirmation, and the receipt settles each once.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Automation', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the buy and service paths are generic tool-index forms with no cash before -> after line, no effect preview and no per-receipt settlement; EG-L5 also leaves the engine service function without the 100%-condition guard',
    );
    await expect(office.getByText(/cash before/i)).toBeVisible();
  });

  test('At 360 px the card and dialogs do not overflow horizontally, and axe is clean with the sale dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await equipment(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no sale dialog to open, so its 360 px layout and axe result cannot be checked',
    );
    await axeClean(page, { dialog: true });
    await expect(
      page.getByRole('dialog').getByRole('region', { name: /Eggs/ }),
    ).toBeVisible();
  });

  test('The egg price on the card always matches the catalog/market value, and an unavailable price says so instead of showing 0.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await eggsTab(page);
    await expect(office.getByRole('region', { name: 'Eggs' })).toBeVisible();
    test.fail(
      true,
      'gap: no egg price is shown on the egg surface at all, so it can neither match the market value nor say "price not available"; EGG_CENTS_PER_DOZEN is catalog-derived with a 320 fallback, and the lot card shows only a total value',
    );
    await expect(office.getByText(/¢\/dozen/)).toBeVisible();
    await expect(office.getByText(/price not available/)).toBeVisible();
  });
});
