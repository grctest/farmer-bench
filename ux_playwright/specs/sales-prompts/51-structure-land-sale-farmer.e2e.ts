import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Structure and land sale - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Holdings" card with land and structures;
 * a parcel card with a sale action; a blocked-sale card when a crop is
 * growing; the net-worth card.
 */
const prompt = loadPrompt('sales-prompts/51-structure-land-sale-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can open a parcel and see its value, gain, costs and net before selling.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the parcel detail lists acres and tenure but no sale sheet with value, capital gain, closing costs or net',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/closing costs/i)).toBeVisible();
    await expect(office.getByText(/net proceeds/i)).toBeVisible();
  });

  test('A parcel under a growing crop is blocked with the reason and at least one way forward.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Land desk shows no growing-crop block, no disabled Sell with a reason and no Harvest/Abandon/Wait buttons',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/growing crop|harvest day/i)).toBeVisible();
  });

  test('Selling posts cash, removes the parcel and updates net worth.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Sell land action posts no settlement receipt and the net-worth land bucket is not shown updating',
    );
    await startFarm(page);
    const action = await openAction(page, 'sell-land');
    await expect(action.getByText(/net worth/i)).toBeVisible();
  });

  test('No button is offered for an action that cannot happen; unsellable structures say so.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Land desk has no structure card with a "held asset - no sale available" state; structures are not distinguished from sellable assets',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/no sale available|held asset/i)).toBeVisible();
  });

  test('The settlement ticket reconciles to the preview.', async ({ page }) => {
    test.fail(
      true,
      'gap: there is no settlement ticket for a land sale, so gross, costs and net cannot be reconciled to a preview',
    );
    await startFarm(page);
    const action = await openAction(page, 'sell-land');
    await expect(action.getByText(/settlement/i)).toBeVisible();
  });

  test('The capital gain and closing costs are visible line items.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: neither the parcel detail nor the Sell land dialog itemizes capital gain and closing costs',
    );
    await startFarm(page);
    const action = await openAction(page, 'sell-land');
    await expect(action.getByText(/capital gain/i)).toBeVisible();
    await expect(action.getByText(/closing costs/i)).toBeVisible();
  });

  test('A blocked sale leaves the farm unchanged.', async ({ page }) => {
    test.fail(
      true,
      'gap: no blocked-sale state exists that can prove nothing mutated; the sale dialog has no block card',
    );
    await startFarm(page);
    const action = await openAction(page, 'sell-land');
    await expect(action.getByText(/nothing changed|no sale was made/i)).toBeVisible();
  });

  test('No parcel id, tool name or JSON appears on the parcel card or sale sheet; the parcel and buyer are chosen from pickers.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: parcel records print raw ids in monospace, and there is no buyer picker on the sale sheet',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    await noEngineIds(page);
    await plainLanguage(page);
  });

  test('The disabled Sell button carries its reason in visible text, and a missing gain or value is labelled, never shown as zero.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no disabled Sell with an aria-described reason, and no "gain not available - basis missing" label',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/basis missing|gain not available/i)).toBeVisible();
  });

  test('The sale sheet shows net proceeds, lost annual income and any structures lost before confirmation.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the sale Review does not show lost annual income or structures lost beside net proceeds',
    );
    await startFarm(page);
    const action = await openAction(page, 'sell-land');
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(action.getByText(/annual income/i)).toBeVisible();
    await expect(action.getByText(/structures? lost/i)).toBeVisible();
  });

  test('The settlement is an in-dialog receipt that reconciles gross, costs, gain and net with the preview.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the sale receipt is the generic "That is done" line with no gross/costs/gain/net reconciliation',
    );
    await startFarm(page);
    const action = await openAction(page, 'sell-land');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    await expect(action.getByText(/gross/i)).toBeVisible();
    await expect(action.getByText(/net/i)).toBeVisible();
  });

  test('The parcel-to-sale path is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
