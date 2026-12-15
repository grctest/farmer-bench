import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Supply shock pricing - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Shop's product cards with shock badges,
 * the Margin card on the farm HUD, the plan-queue warning when a chore is
 * priced with a shocked input, and the journal Alerts tab.
 *
 * Analysis (Partially supported): supply shocks are modelled end to end
 * (active shocks, rationing, substitutes, multipliers and partial fills), and
 * the Market desk lists them while the order summary repeats a shock line, but
 * the Shop itself shows only catalog base prices with no shock badge,
 * availability, substitute or effective price, and there is no quote drawer,
 * margin card or shock history.
 */
const prompt = loadPrompt('sales-prompts/05-supply-shock-pricing-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every shocked input shows the multiplier, the affected category and an expected end.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: shock details only appear in a Market desk list when a shock is active; there is no per-input shock card and no shock history.',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Input prices')).toBeVisible();
    await expect(office.getByText(/Catalog list price/)).toBeVisible();
    await expect(office.getByText(/supply shock/i).first()).toBeVisible();
    await expect(office.getByText(/shock history/i).first()).toBeVisible();
  });

  test('The quote drawer explains the final price line by line.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no quote drawer; the Input price split is a one-line summary without sources or as-of dates.',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('button', { name: /quote details/i }).first(),
    ).toBeVisible();
  });

  test('Rationing and substitutes are shown before the order, including a partial-fill preview.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the order dialog has no rationing panel, substitute comparison or partial-fill split.',
    );
    await startFarm(page);
    const action = await openAction(page, 'order-input');
    await expect(action.getByText(/substitute/i).first()).toBeVisible();
    await expect(action.getByText(/can ship today/i).first()).toBeVisible();
  });

  test('The margin card shows how a shock changes enterprise profitability.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no Margin card comparing enterprise margin before and after a shock or a break-even line.',
    );
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/break-even/i).first()).toBeVisible();
    await expect(office.getByText(/margin card/i).first()).toBeVisible();
  });

  test('The same seed produces the same shocks and the same quotes.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no shock history or replay surface to compare two runs of the same seed.',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/shock history/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or shock id appears on a Shop card or order dialog; the shock reads as a category and a percent.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the shock list prints the raw shockId in monospace beside the category and severity.',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: /shop shock card/i }),
    ).toBeVisible();
  });

  test("The order dialog repeats the effective unit price and shock line next to the quantity choice, and the receipt's multiplier matches the preview exactly.", async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the order dialog carries no shock line or effective unit price, so the receipt cannot match a preview.',
    );
    await startFarm(page);
    const action = await openAction(page, 'order-input');
    await expect(action.getByText(/supply factor|shock ×/i).first()).toBeVisible();
  });

  test('Quantity is bounded by availability and unit-labelled, and a partial fill is split in the preview as well as the receipt.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the order quantity has no availability bound display and no partial-fill split.',
    );
    await startFarm(page);
    const action = await openAction(page, 'order-input');
    await expect(action.getByText(/available: \d+/i).first()).toBeVisible();
    await expect(action.getByText(/back-ordered/i).first()).toBeVisible();
  });

  test('An out-of-stock product is disabled with a stated reason and a notify action, never shown at $0.00.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no out-of-stock row with a notified reason or notify-me action.',
    );
    await startFarm(page);
    const action = await openAction(page, 'order-input');
    await expect(action.getByText(/sold out until day/i).first()).toBeVisible();
  });

  test('At 360 px the quote drawer and order dialog have no horizontal overflow and axe is clean for serious/critical.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no quote drawer, and the order dialog has no 360 px guarantee.',
    );
    await startFarm(page);
    const action = await openAction(page, 'order-input');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(action.getByText(/quote drawer/i).first()).toBeVisible();
  });
});
