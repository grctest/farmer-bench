import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Supplier-standing shock-hedger farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Input market desk with supplier cards,
 * the shock banner, the order dialog and the substitution picker; the
 * inventory strip; suggestion cards ("Fertilizer is rationed - your standing
 * delivers 380 of 500 L"); journal and inbox results.
 */
const prompt = loadPrompt('scenario-prompts/119-supplier-standing-shock-hedger-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The quote shows advertised, capped and delivered quantities together, with the reason for the gap.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the order quote does not show advertised, standing-capped and delivered quantities together with a one-line reason for the gap',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/capped/i)).toBeVisible();
  });

  test('A hold blocks ordering and has a visible clearing action.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: supplier holds and their clearing action are not shown on the supplier card or order dialog',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/clearing action/i)).toBeVisible();
  });

  test('A substitution fills only the shortfall and never increases inventory beyond the order.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no substitution card stating how much of the shortfall it fills and that it adds no inventory beyond the order',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/adds no extra inventory/i)).toBeVisible();
  });

  test('An expired shock no longer changes the quote, and the history says when it ended.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the shock banner shows an expiry date while it is active, but no history line records that an old shock ended and no longer prices the quote',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/shock ended/i)).toBeVisible();
  });

  test('Supplier standing persists and affects the next order.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: a supplier standing multiplier is shown, but no payment-history summary or next-order effect explains how it carries forward',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/affects your next order/i)).toBeVisible();
  });

  test('Input cost and substitutions reconcile to cash and inventory.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the order receipt does not reconcile the input cost and any substitution to both cash and inventory.',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/reconcile/i)).toBeVisible();
  });

  test('No raw tool name, JSON or supplier/product id appears on the desk or the order dialog; supplier and product pickers show human names with band and unit.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: supplier ids are printed raw in monospace, and pickers do not show a supplier band and product unit beside a human name',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    await noEngineIds(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/band beside the name/i)).toBeVisible();
  });

  test('Order quantity is bounded by the delivered cap, unit-labelled (L, kg) and defaulted to a defensible need; price lines are per unit with tabular figures.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the order dialog has no quantity control bounded by the delivered cap with a unit chip and a defaulted planting need',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/delivered cap/i)).toBeVisible();
  });

  test('The order dialog shows current state (stock, hold, shock) next to the quantity choice and the full deal before Confirm.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the order dialog does not put stock, hold and shock beside the quantity with cash before and after before Confirm',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/cash before/i)).toBeVisible();
  });

  test('The order ends in an in-dialog receipt with ordered, delivered and back-ordered lines, and the dialog is axe-clean at 360 px with no horizontal overflow.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the order dialog does not end on a receipt with ordered, delivered and back-ordered lines, so its 360 px and axe state cannot be checked.',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/back-ordered/i)).toBeVisible();
  });

  test('A test names the behaviour: the advertised/capped/delivered separation and the substitution-fills-only-the-shortfall reconciliation.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: neither the advertised/capped/delivered separation nor the substitution reconciliation exists to be named.',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/fills only the shortfall/i)).toBeVisible();
  });
});
