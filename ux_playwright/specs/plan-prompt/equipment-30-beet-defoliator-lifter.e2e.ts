import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Beet defoliator + lifter set - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a shop card with "Specialist T3", width,
 * ac/h, sugar-beet-only scope, hp, three prices and a 42-day delivery pill; a
 * co-op contract card; a pre-lift dialog; a clamp panel; a settlement sheet;
 * nightly clamp lines.
 *
 * Analysis (Partially supported): the set is a real catalog machine, the clamp
 * actions and root-store tools exist, and sugar/tare quality is computed at
 * harvest, but no player surface shows sugar, tare, clamp days, frost
 * protection choices or a settlement that explains the pay, so the
 * contract-to-co-op story is invisible.
 *
 * Results (prompt_results/entity-readiness/equipment/beet-defoliator-lifter):
 * partially functional; the lift/clamp loop is source-verified end to end and
 * economics are not established; findings 4 medium (BEET-01 the co-op contract
 * is a 0.8x price fallback, not a gate, BEET-02 full-clamp preflight is
 * bushel-only, COLD-EXPOSURE-CAP, USED-BASIS) and 2 low (COLD-WEAR-VALUE,
 * LAYUP-DEAD-BRANCH).
 */
const prompt = loadPrompt('plan-prompt/equipment-30-beet-defoliator-lifter.md');

/** The dealer list with the beet set selected, showing its compare table. */
async function shopRow(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: 'Shop', exact: true }).click();
  const shop = page.getByRole('dialog', { name: 'Farm shop' });
  await shop.getByRole('button', { name: 'equipment', exact: true }).click();
  await shop
    .locator('ul button', { hasText: 'Beet defoliator + lifter set' })
    .first()
    .click();
  return shop;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can go from contract to delivered roots without touching JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const shop = await shopRow(page);
    await expect(shop.getByText('Beet defoliator + lifter set').first()).toBeVisible();
    await shop.getByRole('button', { name: 'Close' }).click();
    await openOffice(page, 'Storage');
    test.fail(
      true,
      'gap: no beet season card joins contract, clamp and next action - the pieces are scattered across marketing, storage and finance desks',
    );
    await expect(page.getByRole('region', { name: 'Beet season card' })).toBeVisible();
  });

  test('The 42-day lead is shown before buying/leasing.', async ({ page }) => {
    await startFarm(page);
    const shop = await shopRow(page);
    await expect(shop.getByText('42 day lead')).toBeVisible();
    // Engine authority (stage 2): the set is T3 and an unqualified operator is
    // refused with the training path, no cash moved.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const result = await submitTurn(request, sessionId, [
        { name: 'buy_machine', args: { equipmentId: 'beet_defoliator_lifter' } },
      ]);
      expect(result.ok, 'an unqualified operator cannot buy T3 kit').toBe(
        false,
      );
      expect(result.code).toBe('TIER_NOT_QUALIFIED');
      expect(JSON.stringify(result)).toMatch(/equipment_training/);
      expect(
        (await sessionDetail(request, sessionId)).context?.finance?.cashCents ??
          0,
        'a refused T3 purchase posts no cash',
      ).toBe(cashBefore);
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: the lead is a dealer line - it never meets the lifting window (September 20 - November 15) and no tracker follows the arrival',
    );
    await expect(page.getByRole('region', { name: 'Delivery tracker' })).toBeVisible();
  });

  test('Sugar-beet-only scope and 200 hp are enforced and explained.', async ({
    page,
  }) => {
    await startFarm(page);
    const shop = await shopRow(page);
    // The scope is printed as a raw engine id; hp is absent from the row.
    await expect(shop.getByText('Crops: sugar_beet')).toBeVisible();
    test.fail(
      true,
      'gap: the scope is a raw id line and the 200 hp requirement is never shown (powerHp is null in the dealer row)',
    );
    await expect(shop.getByText(/Sugar beet only/)).toBeVisible();
    await expect(shop.getByText(/200 hp/)).toBeVisible();
  });

  test('The no-contract state is visible and its consequence is real, not hidden.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    test.fail(
      true,
      'gap: co-op records live on the neighbours/finance desks and no beet card carries a red no-contract state; BEET-01 means the engine never refuses an unsigned beet sale - market-sale-paths prices it at the 0.8x spot fallback - so the UI must not promise a stricter gate than the engine enforces',
    );
    await expect(page.getByText(/No contract - roots may be refused/)).toBeVisible();
  });

  test('Clamp days and frost protection visibly change sugar/tare.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: clamp holding is a hidden regime - the desk shows one clamp word and one flat-cost protect button, with no sugar/tare line and no 10-30 day band',
    );
    await expect(page.getByRole('region', { name: 'Clamp panel' })).toBeVisible();
    await expect(page.getByText(/sugar/i).first()).toBeVisible();
    await expect(page.getByText(/tare/i).first()).toBeVisible();
  });

  test('The settlement sheet explains how sugar and tare became dollars.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    test.fail(
      true,
      'gap: SettlementTicket renders whatever the engine returns, but sugar and tare are not on the lot view, so the sheet cannot explain the pay',
    );
    await expect(page.getByRole('region', { name: 'Settlement sheet' })).toBeVisible();
  });

  test('Refusals are specific and non-destructive.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    test.fail(
      true,
      'gap: clamp refusals are engine codes (INVALID_CLAMP_HOLD_DAYS) and no receipt shows roots and cash unchanged; BEET-02 means a full clamp is not in the harvest preflight because BIN_FULL sums only capacityUnit bu structures while root stores are cwt',
    );
    await expect(page.getByRole('region', { name: 'Refusal receipt' })).toBeVisible();
  });

  test('Service/repair/lay-up/resale are reachable and settle once.', async ({
    page,
  }) => {
    await startFarm(page);
    await shopRow(page);
    test.fail(
      true,
      'gap: the set is not owned in the opening fleet, so no detail page with service, repair, lay-up or resale can be reached',
    );
    await expect(page.getByRole('region', { name: 'Service history' })).toBeVisible();
  });

  test('The AI cockpit can replay the same chain and show refusals.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: the AI cockpit only shows a generic decision trace with tool rounds and no economics',
    );
    await expect(page.getByRole('region', { name: 'AI run trace' })).toBeVisible();
  });

  test('No raw clamp, contract or machine id appears on a player surface; the clamp and contract are picked with human labels.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    test.fail(
      true,
      'gap: the storage desk prints raw structure and lot ids in mono, and no clamp or contract picker with human labels exists',
    );
    await noEngineIds(page);
  });

  test('Delivery dates are bounded to the contract window, and a disabled day states why.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    test.fail(
      true,
      'gap: no delivery date picker is bounded to a contract window, so no disabled day can state its reason',
    );
    await expect(
      page.getByRole('region', { name: 'Delivery date picker' }),
    ).toBeVisible();
    await expect(page.getByText(/outside the contract window/)).toBeVisible();
  });

  test('Sugar %, tare % and clamp days are unit-labelled and shown against their bands before delivery.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    test.fail(
      true,
      'gap: sugar and tare never reach a player surface - the bands live in the engine crop-quality path',
    );
    await expect(page.getByText(/sugar .*%/i)).toBeVisible();
    await expect(page.getByText(/tare .*%/i)).toBeVisible();
  });

  test('The settlement sheet is an in-dialog receipt that shows how sugar and tare became dollars.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    test.fail(
      true,
      'gap: the in-dialog settlement receipt carries no sugar or tare lines, so the pay cannot be explained',
    );
    await expect(
      page.getByRole('region', { name: 'Settlement receipt' }),
    ).toBeVisible();
  });

  test('A test asserts an unprotected frost night changes the clamp\'s sugar line while a protected one does not.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    test.fail(
      true,
      'gap: there is no nightly clamp narrative and no sugar line to change - frost protection is one flat-cost action with no band or effect',
    );
    await expect(page.getByText(/frost risk tonight/i)).toBeVisible();
  });
});
