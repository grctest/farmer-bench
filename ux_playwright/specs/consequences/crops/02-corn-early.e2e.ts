import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Consequence audit: corn (early hybrid) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Crops desk hybrid chooser (early corn vs
 * corn side by side: GDD, ceiling, disease rating, seed price, harvest window),
 * the field page with a frost-escape countdown, the disease card, the harvest
 * drydown card and the grain bin page.
 *
 * Analysis (Partially supported): the Crop desk does publish a per-crop variety
 * table with maturity offset, yield potential, disease resistance and
 * seed-cost premium, plus field stress chips, harvest moisture and a labelled
 * sale estimate, but there is no hybrid chooser, no frost-escape meter, no
 * ceiling or harvest window on the crop card, no identity-preserved sale
 * surface, and the plant form's variety is a free-text field.
 *
 * Results (prompt_results/consequences/crops/02-corn-early): overall Partially
 * functional; findings 0 critical, 1 high, 3 medium, 3 low - unharvested-hybrid
 * carryover is never priced (E-01), there is no replant trigger (E-02) and no
 * harvest-window gate (E-03), and early planting before the hybrid optimum is
 * unpriced (E-04).
 */
const prompt = loadPrompt('consequences/crops/02-corn-early.md');

/** The farm office with the Crops desk open. */
async function cropsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Crops');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the catalog Plant dialog for one crop and return it. */
async function plantDialog(page: Page, crop: string): Promise<Locator> {
  const office = await cropsDesk(page);
  await office.getByRole('button', { name: `Plant ${crop}` }).click();
  const action = page.getByRole('dialog').last();
  await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
  return action;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The hybrid chooser shows the 195 bu/ac ceiling, the 55% disease rating and the seed premium beside full-season corn.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    // The variety table publishes both hybrids' disease rating and seed delta.
    const early = office.getByRole('row', { name: /Corn early 95RM/ });
    const full = office.getByRole('row', { name: /Corn full 110RM/ });
    await expect(early).toContainText('55%');
    await expect(early).toContainText('-4%');
    await expect(full).toContainText('45%');
    await expect(full).toContainText('+6%');
    test.fail(
      true,
      'gap: E-01/E-05 - there is no hybrid chooser card and no 195 bu/ac ceiling anywhere: the two hybrids are read-only table rows, the 55% disease rating is SKU-only, and the catalog calls the -4% a discount, not a premium',
    );
    await expect(
      office.getByRole('region', { name: /hybrid chooser|compare/i }),
    ).toBeVisible();
    await expect(office.getByText(/195 bu\/ac/)).toBeVisible();
  });

  test("The frost-escape meter shows when the hybrid's advantage is spent.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Corn (early hybrid)').first()).toBeVisible();
    await expect(office.getByText('1250d').first()).toBeVisible();
    test.fail(
      true,
      'gap: E-02/E-04 - no frost-escape meter exists; the calibrated window is 105-125 and early planting before the optimum is unpriced, with no replant trigger, and the late-planting tiers are only counted as a tier number on the Needs-you board',
    );
    await expect(office.getByText(/frost escape/i)).toBeVisible();
    await expect(office.getByText(/escape spent/i)).toBeVisible();
  });

  test('A chill or disease event names the cause and the remaining action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    // Loss explanations are an honest, if empty, surface today.
    await expect(office.getByText('Loss explanations')).toBeVisible();
    test.fail(
      true,
      'gap: E-05 - no chill or disease event card exists, the 55% disease rating never joins the field pressure, and an unscouted field shows no pest chip at all, so silence reads as healthy',
    );
    await expect(office.getByText(/chill event/i)).toBeVisible();
    await expect(office.getByText(/remaining action/i)).toBeVisible();
  });

  test('An IP refusal consumes the same identity truth at every outlet.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Harvest readiness')).toBeVisible();
    test.fail(
      true,
      'gap: there is no identity-preserved sale or refusal surface; the grain gate has no identity row and no outlet list',
    );
    await expect(office.getByText(/identity gate/i)).toBeVisible();
    await expect(office.getByText(/outlet/i).first()).toBeVisible();
  });

  test('The seed premium and the lower ceiling survive the year boundary.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Rotation timeline')).toBeVisible();
    test.fail(
      true,
      'gap: E-01 - no seed-premium or pathogen carry line is shown; unharvested-hybrid carryover is never priced, rotation history is current-run only and the ceiling is not on the desk at all',
    );
    await expect(office.getByText(/year boundary/i)).toBeVisible();
    await expect(office.getByText(/premium/i).first()).toBeVisible();
  });

  test('The hybrid chooser shows GDD, ceiling, disease rating, seed price and harvest window for both hybrids, and the field values are read-only after the choice.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByRole('row', { name: /Corn early 95RM/ })).toBeVisible();
    await expect(office.getByRole('row', { name: /Corn full 110RM/ })).toBeVisible();
    test.fail(
      true,
      'gap: no chooser exists - the table shows maturity offset, yield potential, disease resistance and seed cost only, with no GDD, ceiling or harvest window, and the plant form takes a free-text variety',
    );
    await expect(office.getByRole('region', { name: /hybrid chooser/i })).toBeVisible();
  });

  test('The plant preview shows the escape left (or "escape spent") before commit, and the date is bounded to the window.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await plantDialog(page, 'Corn (early hybrid)');
    await expect(action.getByLabel('Target')).toContainText('F-001');
    await expect(action.getByRole('combobox', { name: 'Crop' })).toBeVisible();
    await expect(action.getByText(/Whole number · 0 or more/)).toBeVisible();
    test.fail(
      true,
      'gap: E-04 - the plant form has no date control and no escape readout: the frost-escape days are not previewed before commit and an early date past the optimum is unpriced',
    );
    await expect(action.getByText(/escape/i).first()).toBeVisible();
    await expect(action.getByLabel(/plant date/i)).toBeVisible();
  });

  test('The IP sale preview shows the IP and spot price and the identity gates; a refusal receipt names the failed gate.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Harvest readiness')).toBeVisible();
    test.fail(
      true,
      'gap: no IP sale preview exists, and the lot wizard gate has no identity row, so a failed gate can never be named',
    );
    await expect(office.getByText(/IP price/i)).toBeVisible();
    await expect(office.getByText(/spot/i).first()).toBeVisible();
  });

  test('The chooser at 360 px has no horizontal overflow and 44 px targets.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await noOverflow360(page, { dialog: true });
    const short = await office.locator('button:visible').evaluateAll((all) =>
      all
        .map((button) => Math.round(button.getBoundingClientRect().height))
        .filter((height) => height > 0 && height < 44),
    );
    test.fail(
      true,
      'gap: the desk buttons are size="sm" at 28 px, below the 44 px target',
    );
    expect(short, 'every visible action target is at least 44 px').toEqual([]);
  });

  test('Axe reports no serious/critical violations with the hybrid chooser and the sale dialogs open.', async ({
    page,
  }) => {
    await startFarm(page);
    await plantDialog(page, 'Corn (early hybrid)');
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no hybrid chooser and no sale dialog on the Crops desk to open',
    );
    await expect(
      page.getByRole('dialog', { name: /hybrid|sale/i }),
    ).toBeVisible();
  });
});
