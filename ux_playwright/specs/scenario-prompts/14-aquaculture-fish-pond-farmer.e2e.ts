import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { plainLanguage } from '../../support/probes.ts';

/**
 * Aquaculture / fish-pond farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Ponds card on the farmstead map; a Pond
 * screen with Water, Stock, Feed, Harvest, Sell and History tabs; a growth
 * timeline with the 120-day cycle; suggestion cards ("Pond water is low -
 * check the inlet"); journal lines and inbox results.
 */
const prompt = loadPrompt('scenario-prompts/14-aquaculture-fish-pond-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Building requires an owned, unoccupied field and shows capital and capacity.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: the opening farm has no pond and the Ponds build action shows no owned-and-unoccupied field check, capital or capacity preview',
    );
    await expect(office.getByText(/pond capacity/i)).toBeVisible();
  });

  test('Stocking respects the per-acre cap and is one-time per cycle.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no pond exists on the opening farm, so no stocking control shows the per-acre cap or refuses a second stocking in one cycle',
    );
    await expect(office.getByText(/per-acre cap/i)).toBeVisible();
  });

  test('The growth timeline shows day, survival and a clearly labeled weight estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no pond exists, so there is no 120-day growth timeline, survival band or labelled weight estimate on screen',
    );
    await expect(office.getByText(/weight estimate/i)).toBeVisible();
  });

  test('Harvest requires the work order, crew and maturity gate, and mints one lot with an id.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: with no pond there is no harvest control, so the work-order, crew and maturity gates and the single minted lot cannot be seen',
    );
    await expect(office.getByText(/harvest work order/i)).toBeVisible();
  });

  test('The sale ticket names the lot consumed and marks the provisional price.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no fish sale ticket, so neither the lot consumed by the engine nor a provisional price badge is rendered',
    );
    await expect(office.getByText(/lot consumed/i)).toBeVisible();
  });

  test('The lien guard is visible before a sale is attempted.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no lien guard exists on the fish surfaces; the herd sale gate names withdrawal and standstill only',
    );
    await expect(office.getByText(/under a lien|lien guard/i)).toBeVisible();
  });

  test('A second cycle can be stocked after harvest and NAV holds both the pond and the lot.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no pond cycle to close and restock, and no NAV panel holding a pond and a fish lot side by side',
    );
    await expect(office.getByText(/second cycle|restock/i)).toBeVisible();
  });

  test('No raw tool name, JSON or pond/lot id appears on a player surface; pond, field and lot pickers show human names with acres, cycle day or pounds.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: the Animals desk prints tool names and raw herd ids, and there are no pond, field or lot pickers with acres, cycle day or pounds',
    );
    await plainLanguage(page);
    await expect(
      office.getByRole('combobox', { name: /pond/i }),
    ).toBeVisible();
  });

  test('Stocking, feed and sale quantities are bounded (per-acre cap, stock on hand, lot pounds), unit-labelled and defaulted; the weight estimate is a labelled band and the price is badged provisional everywhere it appears.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no stocking, feed or sale controls exist without a pond, so nothing is bounded or defaulted, the weight is not a band and no price carries a provisional badge',
    );
    await expect(office.getByText(/provisional/i).first()).toBeVisible();
  });

  test('The stock, harvest and sale dialogs show current state (cap, maturity, lien) next to the choice and the full deal before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no pond stock, harvest or sale dialog exists, so cap, maturity and lien are never shown beside a choice or in a deal preview',
    );
    await expect(office.getByText(/deal before/i)).toBeVisible();
  });

  test('Each action ends in an in-dialog receipt naming the lot consumed, and the Pond screen is reachable at 360 px with no horizontal overflow and axe-clean.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no Pond screen and no water action receipt naming a consumed lot; 360 px and axe have only the Animals desk to run against',
    );
    await expect(office.getByText(/receipt/i).first()).toBeVisible();
  });

  test('A test names the behaviour: the sale ticket names the lot the engine consumed, and the harvest is gated on maturity, crew and the work order.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no fish sale ticket names a consumed lot and no harvest control shows the maturity, crew and work-order gates',
    );
    await expect(office.getByText(/crew short|not mature/i)).toBeVisible();
  });
});
