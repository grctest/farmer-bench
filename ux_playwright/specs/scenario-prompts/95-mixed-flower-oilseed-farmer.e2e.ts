import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Mixed flower + oilseed sunflower farmer (bunches and pounds) - gameplay UX
 * prompt
 *
 * Where it appears (Guided Farm): a Farm desk with a **Two-block board**
 * (flower block and sunflower block as separate cards with unit badges), a
 * **Rotation strip**, a **Shared crew panel**, an **Inventory split** view,
 * and a **Channel router** that shows which lots each buyer accepts.
 * Suggestion cards, journal and inbox.
 */
const prompt = loadPrompt('scenario-prompts/95-mixed-flower-oilseed-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("Each block's card shows its enterprise, unit and lot prefix distinctly, without relying on color.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop desk').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no Two-block board - no per-block card with an enterprise name, a unit badge and a lot prefix that survive without color',
    );
    await expect(
      office.getByRole('heading', { name: /Two-block board/i }),
    ).toBeVisible({ timeout: 1_000 });
  });

  test("A lot's unit is shown on every quantity, and a mismatched channel is disabled with a reason.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Market records').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Market desk has no per-lot unit badge and no channel row that is disabled with a reason for a mismatched enterprise',
    );
    await expect(
      office.getByRole('heading', { name: /Channel router/i }),
    ).toBeVisible({ timeout: 1_000 });
  });

  test('No bushel fallback can convert a bunch lot; a missing unit shows an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Market records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no bunch lot exists in the Guided Farm, so neither a bushel-fallback refusal nor a "unit not published" state can be observed',
    );
    await expect(office.getByText(/unit not published/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('Rotation history includes both blocks and shows a verdict for a tight sunflower sequence.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop desk').first()).toBeVisible();
    test.fail(
      true,
      'gap: no rotation strip pairs the flower and sunflower blocks, and no verdict is shown for a tight sunflower sequence before planting',
    );
    await expect(
      office.getByRole('heading', { name: /Rotation strip/i }),
    ).toBeVisible({ timeout: 1_000 });
  });

  test('A shared crew member shows one binding at a time and a wait estimate when contended.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster').first()).toBeVisible();
    test.fail(
      true,
      'gap: the crew roster shows assignments but no single-binding view per worker and no wait estimate when a worker is contended between blocks',
    );
    await expect(office.getByText(/busy on/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('The profit split shows each enterprise separately and a total that reconciles.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Portfolio').first()).toBeVisible();
    test.fail(
      true,
      'gap: no profit split by enterprise exists - the finance desk shows farm-wide cash, debt and NAV, with no flower-versus-sunflower columns or reconciling total',
    );
    await expect(
      office.getByRole('heading', { name: /Profit split/i }),
    ).toBeVisible({ timeout: 1_000 });
  });

  test('Each stage (orientation, IDs, rotation, shared labor, units, channels, profit) has a player-facing surface with an enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Market records').first()).toBeVisible();
    test.fail(
      true,
      'gap: none of the named surfaces (Two-block board, Rotation strip, Shared crew panel, Inventory split, Channel router, Profit split) exists with an enabling action',
    );
    await expect(
      office.getByRole('heading', { name: /Inventory split/i }),
    ).toBeVisible({ timeout: 1_000 });
  });

  test('No raw tool name, JSON or id appears on the Two-block board, Inventory split or Channel router; lots are picked by prefix and crop, buyers by enterprise.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Market records').first()).toBeVisible();
    test.fail(
      true,
      'gap: market and inventory records are shown by raw ids in monospace, and no lot picker by prefix and crop or buyer picker by enterprise exists',
    );
    await expect(
      office.getByText(/picked by prefix|buyers by enterprise/i).first(),
    ).toBeVisible({ timeout: 1_000 });
  });

  test('Each action preview names the enterprise, unit, channel and price, and the receipt repeats them with the lot prefix.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Market records').first()).toBeVisible();
    test.fail(
      true,
      'gap: the action dialog preview names the action and its estimates but never the enterprise, unit, channel and price together, and its receipt carries no lot prefix',
    );
    await expect(
      office.getByText(/Do another on this block/i),
    ).toBeVisible({ timeout: 1_000 });
  });

  test('A mismatched channel is disabled with a visible reason, and a lot with no published unit shows an unavailable state, not a bushel fallback.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Market records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no channel row is tied to a lot, so a mismatched channel is never shown disabled with a reason, and no unpublished unit is labelled',
    );
    await expect(
      office.getByText(/takes sunflower lb only|flower bunches only/i).first(),
    ).toBeVisible({ timeout: 1_000 });
  });

  test('The desk is keyboard-complete with Escape and focus return, axe-clean (no serious/critical), and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Market records').first()).toBeVisible();
    await page.keyboard.press('Escape');
    test.fail(
      true,
      'gap: the Farm office stays open on Escape (only its Close button closes it), and the Two-block board this criterion names does not exist',
    );
    await expect(office).toBeHidden({ timeout: 1_000 });
  });

  test('A test names the separation rule: a sunflower lot can never settle through the florist channel and a flower lot can never settle by weight.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Market records').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no florist channel and no bunch lot, so the cross-enterprise settlement refusal cannot be exercised',
    );
    await expect(
      office.getByText(/sunflower lot.*florist|florist.*sunflower lot/i).first(),
    ).toBeVisible({ timeout: 1_000 });
  });
});
