import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  submitTurn,
  stopSession,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Corn header (8-row) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a shop card with the 8-row badge, width, crop
 * chips, three prices, a 7-day delivery note and a starting-condition note; a
 * header bay with the combine + header slot and the switch estimate; a harvest
 * dialog; a mismatch confirm; a lot card; a receipt.
 *
 * Analysis (Partially supported): the 8-row header exists with its four-crop
 * scope, mismatch is priced by the engine and test weight is shown on lots, but
 * the `corn_early` alias is never taught, the mismatch warning is not a modal
 * with dollars, and settings and lodged-patch loss stay invisible before the
 * pass.
 *
 * Results (prompt_results/entity-readiness/crops/corn): partially functional;
 * the header mount, scope, 18% mismatch pricing and test weight are wired, and
 * economics are not established; findings 1 medium (CG-01 greenSnapFactor is
 * exported and never called, so V8-V12 green snap cannot occur) and 7 low
 * (CG-02..CG-08).
 */
const prompt = loadPrompt('plan-prompt/equipment-32-corn-header-8row.md');

/** The Equipment desk with the opening corn header selected. */
async function headerDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  const row = office.getByRole('button', {
    name: 'Select machine Corn header (8-row)',
  });
  await expect(row).toBeVisible();
  await row.click();
  await expect(
    office.getByRole('region', { name: 'Dossier for corn_header_8row' }),
  ).toBeVisible();
  return office;
}

/** The dealer list with the corn header selected, showing its compare table. */
async function shopRow(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: 'Shop', exact: true }).click();
  const shop = page.getByRole('dialog', { name: 'Farm shop' });
  await shop.getByRole('button', { name: 'equipment', exact: true }).click();
  await shop.locator('ul button', { hasText: 'Corn header (8-row)' }).first().click();
  return shop;
}

/** Open a tool from the office's full tool index by its player label. */
async function openTool(page: Page, label: string): Promise<Locator> {
  await page.getByRole('button', { name: 'More tools' }).click();
  const index = page.getByRole('dialog', { name: 'All farm tools' });
  await expect(index).toBeVisible();
  await index.getByRole('textbox', { name: 'Search tools' }).fill(label);
  await index.locator('ul button').first().click();
  const action = page
    .getByRole('dialog')
    .filter({ has: page.getByRole('button', { name: 'Review' }) });
  await expect(action).toBeVisible();
  return action;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can mount, set, cut and store corn without JSON.', async ({
    page,
  }) => {
    const office = await headerDesk(page);
    await expect(
      office.getByRole('region', { name: 'Header and loss' }),
    ).toBeVisible();
    const action = await openTool(page, 'Harvest a field');
    await expect(action.getByLabel('Target')).toBeVisible();
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no header bay and no settings renderer - headerId and the combine settings sit under More arguments',
    );
    await expect(action.getByRole('region', { name: 'Harvest dialog' })).toBeVisible();
  });

  test('New/used/lease prices are distinct.', async ({ page }) => {
    await startFarm(page);
    const shop = await shopRow(page);
    const table = shop.locator('table').first();
    await expect(table.getByRole('rowheader', { name: 'Buy new' })).toBeVisible();
    await expect(table.getByRole('rowheader', { name: 'Buy used' })).toBeVisible();
    await expect(table.getByRole('rowheader', { name: 'Lease' })).toBeVisible();
    await expect(table.getByRole('columnheader', { name: 'Price' })).toBeVisible();
    // Engine authority (stage 1): one buy posts 2,200,000 c once with a 7-day
    // lead; the opening fleet already owns one unit, so the order is allowed.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const bought = await submitTurn(request, sessionId, [
        { name: 'buy_machine', args: { equipmentId: 'corn_header_8row' } },
      ]);
      expect(bought.ok, `the corn header should be orderable: ${bought.code}`).toBe(
        true,
      );
      expect(bought.results[0]?.details?.['purchasePriceCents']).toBe(2_200_000);
      expect(bought.results[0]?.details?.['leadTimeDays']).toBe(7);
      expect(bought.results[0]?.details?.['delivered']).toBe(false);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('The four-crop scope is clear, and `corn_early` does not appear to unlock soybeans.', async ({
    page,
  }) => {
    await startFarm(page);
    const shop = await shopRow(page);
    // The scope is printed as raw ids, corn_early included.
    await expect(
      shop.getByText('Crops: corn, corn_early, sorghum, sunflower'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the raw corn_early key is printed with no chip or tooltip explaining that early corn is still corn and does not make the header work on soybeans',
    );
    await expect(
      shop.getByText(/does not make this header work on soybeans/),
    ).toBeVisible();
  });

  test('Running on soybeans causes a visible 18% loss in the lot and sale value.', async ({
    page,
  }) => {
    await headerDesk(page);
    test.fail(
      true,
      'gap: the mismatch is a refusal unless mismatchOverride is typed, and the priced penalty appears only after settlement - no 18% estimate in bu or $ is shown',
    );
    await expect(page.getByText(/18%/)).toBeVisible();
  });

  test('Settings show windows and loss preview.', async ({ page }) => {
    const office = await headerDesk(page);
    await expect(
      office.getByRole('region', { name: 'Header and loss' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: header loss is a static readout of the machine fields - no window markers and no loss preview respond to a setting; CG-01 also leaves greenSnapFactor uncalled, so V8-V12 wind snap never reaches stand damage or the preview',
    );
    await expect(
      office.getByRole('region', { name: 'Settings with loss preview' }),
    ).toBeVisible();
  });

  test('Wet grain and full bins are gated with next steps.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Harvest readiness' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the wet-grain and bin-full gates are not on the harvest form - moisture bands live on the readiness card and the BIN_FULL preflight is server-side, neither with a next step beside the pass',
    );
    await expect(
      office.getByRole('region', { name: 'Wet grain refusal' }),
    ).toBeVisible();
  });

  test('Wear/repair/lay-up/sale are reachable and settle once.', async ({
    page,
  }) => {
    const office = await headerDesk(page);
    await expect(
      office.getByRole('region', { name: 'Repair and resume' }),
    ).toBeVisible();
    await expect(
      office.getByRole('region', { name: 'Auction check' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no lay-up entry sits on the header page and no repair receipt settles once',
    );
    await expect(
      office.getByRole('region', { name: 'Repair receipt' }),
    ).toBeVisible();
  });

  test('The AI cockpit can replay the mismatch decision and its cost.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: the AI cockpit shows only a generic decision trace - a rejection with a code, no cost',
    );
    await expect(page.getByRole('region', { name: 'AI run trace' })).toBeVisible();
  });

  test('Early corn reads as "Early corn" on chips and tooltips and never appears as a snake-case key.', async ({
    page,
  }) => {
    await startFarm(page);
    const shop = await shopRow(page);
    await expect(shop.getByText(/corn_early/)).toBeVisible();
    test.fail(
      true,
      'gap: the shop prints the snake-case corn_early key, and no "Early corn" chip or tooltip exists in the dashboard',
    );
    await expect(shop.getByText('Early corn', { exact: true })).toBeVisible();
  });

  test('New, used and lease figures each carry a label and unit, and the lease is shown per month with its term.', async ({
    page,
  }) => {
    await startFarm(page);
    const shop = await shopRow(page);
    const table = shop.locator('table').first();
    await expect(table.getByRole('rowheader', { name: 'Buy new' })).toBeVisible();
    await expect(table.getByRole('rowheader', { name: 'Buy used' })).toBeVisible();
    await expect(table.getByRole('rowheader', { name: 'Lease' })).toBeVisible();
    // The lease keeps its per-month unit.
    await expect(table.getByText(/\/mo/)).toBeVisible();
    test.fail(
      true,
      'gap: the lease term is never shown - the row reads "$X/mo" with no 12-month term',
    );
    await expect(table.getByText(/12 months/)).toBeVisible();
  });

  test('The mismatch estimate is shown in bu and $ for this field, and the resulting lot and sale value show the booked loss.', async ({
    page,
  }) => {
    await headerDesk(page);
    test.fail(
      true,
      'gap: no mismatch estimate in bushels or dollars is previewed, and the lot card carries no header-attributed loss',
    );
    await expect(page.getByText(/bu .*\$|\\$.*bu/)).toBeVisible();
  });

  test('Every setting is bounded to its window with a unit and a mid-window default.', async ({
    page,
  }) => {
    await headerDesk(page);
    const action = await openTool(page, 'Harvest a field');
    await expect(action.getByLabel('Target')).toBeVisible();
    test.fail(
      true,
      'gap: no setting is rendered as a named bounded control - the window, mid-window default and unit exist only in the engine schema',
    );
    await expect(action.getByRole('spinbutton', { name: /Snap rolls/ })).toBeVisible();
  });

  test('A test asserts the coverage strip marks all corn as covered and soybeans as not covered.', async ({
    page,
  }) => {
    await headerDesk(page);
    test.fail(
      true,
      'gap: there is no coverage strip - compatibility is engine-only and the shop shows a raw scope string',
    );
    await expect(page.getByRole('region', { name: 'Coverage strip' })).toBeVisible();
  });
});
