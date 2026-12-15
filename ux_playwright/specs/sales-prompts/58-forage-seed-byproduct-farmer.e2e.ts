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
 * Forage, seed and byproduct sales - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Forage & Seed" card on the farmstead map,
 * a Hay Lot detail screen, suggestion cards ("Your hay is dry - bale it", "Get
 * your hay tested before you sell"), journal entries and inbox results.
 */
const prompt = loadPrompt('sales-prompts/58-forage-seed-byproduct-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can bale, test and sell hay without reading JSON or a tool name.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no Forage & Seed card or Hay Lot screen; the only hay surface is a storage search filter',
    );
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/hay lot/i)).toBeVisible();
    await expect(office.getByText(/test quality/i)).toBeVisible();
  });

  test('The tested-versus-untested price difference is shown before the player pays for a test.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no RFV test preview with a quality band and quote before/after the test fee',
    );
    await startFarm(page);
    await openAction(page, 'bale-forage');
    await expect(page.getByText(/tested/i).first()).toBeVisible();
    await expect(page.getByText(/base quote/i)).toBeVisible();
  });

  test('Seed appears only as a purchase, never as a sale, and any attempt to sell it explains why.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the seed shop card carries no "Input only" note, and there is no sale-attempt explanation with a Plant seed action',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/input only/i)).toBeVisible();
  });

  test('Each byproduct row states whether a buyer exists and at what price.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no byproduct panel with buyer-available badges and per-unit quotes',
    );
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/buyer available|no buyer today/i)).toBeVisible();
  });

  test('Selling hay and byproducts shows a preview and a confirmation, and settles exactly once.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Sell forage dialog has no settlement preview (gross, fees, net) or exactly-once settlement receipt',
    );
    await startFarm(page);
    const action = await openAction(page, 'sell-forage');
    await expect(action.getByText(/gross/i)).toBeVisible();
    await expect(action.getByText(/net/i)).toBeVisible();
  });

  test('The result is visible in the journal/inbox and can be inspected from the lot screen.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no lot screen, so its link to the journal/inbox receipt does not exist',
    );
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('link', { name: /journal/i })).toBeVisible();
  });

  test('Stored hay shows age and a quality-decay warning before value is lost.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: hay storage rows show no days-held figure and no decay warning at 40 days',
    );
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/days held|in storage \d+ days/i)).toBeVisible();
  });

  test('A failed test, sale or seed order leaves the farm unchanged and names the next valid action.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: a failed forage sale returns an engine code without an unchanged-farm statement or next action',
    );
    await startFarm(page);
    const action = await openAction(page, 'sell-forage');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    await expect(action.getByText(/nothing changed|no sale was made/i)).toBeVisible();
  });

  test('No lot id, product id or tool name appears on the Forage card, lot detail or buyer dialog; lots and products are picked from named lists.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: storage records print raw ids and there is no Forage card or buyer dialog with named lot pickers',
    );
    await startFarm(page);
    await openOffice(page, 'Storage');
    await noEngineIds(page);
    await plainLanguage(page);
  });

  test('The sale quantity is bounded by the lot and unit-labelled, and the quote and net are shown before Confirm.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Sell forage form has no unit chip, lot bound or live quote/net preview',
    );
    await startFarm(page);
    const action = await openAction(page, 'sell-forage');
    await expect(action.getByText(/tons|tonnes|lb/i).first()).toBeVisible();
    await expect(action.getByText(/quote/i)).toBeVisible();
  });

  test('An untested lot is labelled "base quote", and a row with no buyer says so instead of showing zero.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no lot labels a base quote for untested hay and no buyer row has a "no quote today" state',
    );
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/base quote - untested/i)).toBeVisible();
  });

  test('The test and sale end in in-dialog receipts that reconcile cash and inventory, with a way to do another.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the receipts are the generic turn line and offer no Sell another lot action',
    );
    await startFarm(page);
    await openAction(page, 'sell-forage');
    await expect(
      page.getByRole('button', { name: /sell another lot/i }),
    ).toBeVisible();
  });

  test('The lot-to-sale flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no lot-to-sale flow with a buyer dialog; only a generic Sell forage form exists',
    );
    await startFarm(page);
    await openAction(page, 'sell-forage');
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
