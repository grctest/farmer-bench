import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openOffice,
  openTray,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
} from '../../support/probes.ts';

/**
 * Florist direct bunch sales - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Florist buyer" card on the Market board
 * with standing, premium and today's capacity; a Bunch Lot screen; a sale
 * dialog with a receipt-style breakdown; a standing tab; a delivery-slot
 * picker; an off-grade block.
 *
 * Analysis (Partially supported): a Florist bench shows the grade mix, the
 * bunch cap and the flower budget, and a florist settlement action exists, but
 * there is no buyer card with standing or premium, no price breakdown before
 * the sale, no capacity bound in the sale form, and no standing history or
 * receipt reconciling to capacity.
 *
 * Results (prompt_results/agent-sales-readiness-v2/59-florist-direct-bunch-farmer):
 * works with one high finding; findings 1 high, 2 medium, 2 low - a named
 * `lotId` bypasses the accepted-grade gate so a cull bunch can settle at the
 * florist premium (F1), bunching labour is cash-only at a provisional $18/h
 * literal (F2), livestock direct sales do not scale the premium by standing
 * (F3), the morning delivery slot is not enforced (F4) and caller price/grade
 * labels are ignored rather than rejected (F5).
 */
const prompt = loadPrompt('sales-prompts/59-florist-direct-bunch-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can bunch and sell flowers to the florist without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The Processing desk is reachable and the florist sale is a real action.
    await expect(office.getByText('Processing records').first()).toBeVisible();
    const action = await openAction(page, 'florist');
    await expect(action.getByLabel('Flower crop')).toBeVisible();
    await expect(action.getByRole('spinbutton', { name: /quantity/i })).toBeVisible();
    // But the sale form cannot see the bunch lot: it asks for a crop id.
    await expect(action.getByText(/vase life|grade/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the sale asks for a flower crop plus a quantity, not a named bunch lot - grade, stems left and vase life are invisible where the sale is decided',
    );
    await expect(action.getByText(/vase life|grade/i).first()).toBeVisible();
  });

  test('The price breakdown shows base, grade, standing and labour before the sale is confirmed.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'florist');
    // No breakdown exists anywhere: the bench explicitly marks the price
    // ladder as not published.
    await expect(action.getByText(/base price|grade adjustment|standing premium|labour/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the base market quote, grade haircut, standing premium and bunching labour are never shown together - the price ladder is explicitly not published and the form has no price lines',
    );
    await expect(action.getByText(/base price/i)).toBeVisible();
    await expect(action.getByText(/standing premium/i)).toBeVisible();
  });

  test('An off-grade bunch is blocked with a named reason and a next action.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'florist');
    await action.getByRole('button', { name: 'Review' }).click();
    // The refusal is a quality code with one enabling tool, and no route
    // buttons are offered beside it.
    await expect(
      action.getByText(/refused on quality|That did not go through|That is done/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F1 (High) - an off-grade lot is refused with QUALITY_REFUSED and sell_direct, but naming a lotId bypasses the accepted-grade gate entirely, and there is no cull-buyer card, no Route to compost and no See other buyers action beside it',
    );
    await expect(
      action.getByRole('button', { name: /route to compost|see other buyers/i }),
    ).toBeVisible();
  });

  test('The daily bunch capacity is visible before and after each sale.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'florist');
    // The capacity is settled engine-side but never projected into the dialog.
    await expect(action.getByText(/capacity|headroom|bunch cap/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: F4 - demandCapBunches, settledBunches and headroomBunches live only on the bench text line; the sale dialog shows no capacity before or after, there is no bar with a reset day, and the morning delivery slot is never enforced',
    );
    await expect(action.getByText(/capacity|headroom|bunch cap/i).first()).toBeVisible();
  });

  test('Standing changes are shown with the delivery outcome that caused them.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // No standing surface exists at all.
    await expect(office.getByText(/standing/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: there is no florist standing surface - no stars, band, history or delivery outcomes - and the standing delta is not returned to the client',
    );
    await expect(office.getByText(/standing/i).first()).toBeVisible();
  });

  test('A price typed in by the player has no effect, and the UI says so.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'florist');
    // The price is not an input at all (so it cannot take effect)...
    await expect(
      action.getByRole('spinbutton', { name: /price/i }),
    ).toHaveCount(0);
    // ...but nothing tells the player that.
    await expect(action.getByText(/price comes from the market/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: there is no price field, but no note either - the UI never says the florist price is engine-derived and a typed price is ignored',
    );
    await expect(action.getByText(/price comes from the market/i)).toBeVisible();
  });

  test('The result is visible in the journal/inbox and can be inspected from the buyer card.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    // The journal keeps the settlement, but there is no buyer card to
    // inspect it from.
    await expect(page.getByRole('region', { name: /Journal turns/ })).toBeVisible();
    await page.getByRole('button', { name: /^inbox/ }).click();
    await expect(page.getByRole('region', { name: /Journal inbox/ })).toBeVisible();
    test.fail(
      true,
      'gap: the result reaches the journal, but there is no florist buyer card and no delivery history to inspect it from',
    );
    await expect(page.getByRole('button', { name: /deliveries|standing/i })).toBeVisible();
  });

  test('A failed delivery leaves cash, inventory and standing unchanged and explains why.', async ({
    page,
  }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const recordsBefore = before.context?.records?.length;
      // An unknown crop is refused before any settlement.
      const result = await submitTurn(request, sessionId, [
        { name: 'settle_florist_demand', args: { cropId: 'ux-no-such-crop', quantity: 1 } },
      ]);
      expect(result.ok, 'the delivery is refused').toBe(false);
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a failed delivery leaves cash unchanged',
      ).toBe(cashBefore);
      expect(
        after.context?.records?.length,
        'a failed delivery leaves inventory unchanged',
      ).toBe(recordsBefore);
    } finally {
      await stopSession(request, sessionId);
    }
    // The refusal in the dialog is a bare code, not the reason in words.
    await startFarm(page);
    const action = await openAction(page, 'florist');
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(action.getByText(/unknown id/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the refusal names a code (UNKNOWN_ID), not the reason in words, and the standing is not even shown so its unchanged state is unprovable to the player',
    );
    await expect(action.getByText(/unknown id/i)).toBeVisible();
  });

  test('No lot id, buyer id or tool name appears on the buyer card or sale dialog; lots are picked from a named list.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    test.fail(
      true,
      'gap: the Processing records list prints raw record ids in mono and the florist sale form picks a crop id, not a named bunch lot',
    );
    await noEngineIds(page);
  });

  test('The quantity is bounded by lot and capacity, unit-labelled in bunches, and the price is read-only with the note that it comes from the market.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'florist');
    const quantity = action.getByRole('spinbutton', { name: /quantity/i });
    // min 1 only: no max, no unit chip, no market note.
    await expect(quantity).toHaveAttribute('min', '1');
    expect(await quantity.getAttribute('max'), 'no capacity bound').toBeNull();
    await expect(action.getByText(/bunch/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: quantity has min 1 and nothing else - no lot bound, no capacity bound, no "bunches" unit and no market-price note',
    );
    await expect(action.getByText(/bunch/i).first()).toBeVisible();
  });

  test('The full breakdown and remaining capacity are visible before Confirm, and an off-grade lot shows its reason.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'florist');
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(action.getByText(/remaining capacity|breakdown/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the Review is a generic dry-run envelope - no breakdown, no remaining capacity and no off-grade reason are shown before Confirm',
    );
    await expect(action.getByText(/remaining capacity/i)).toBeVisible();
  });

  test('The sale ends in an in-dialog receipt that reconciles to the capacity bar and standing tab, with "Sell another lot".', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'florist');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    await expect(action.getByText(/Receipt|That is done|That did not go through/)).toBeVisible();
    test.fail(
      true,
      'gap: the receipt keeps four cents lines and reconciles to no capacity bar or standing tab (neither exists), and the loop button is the generic do-another, not "Sell another lot"',
    );
    await expect(
      action.getByRole('button', { name: /sell another lot/i }),
    ).toBeVisible();
  });

  test('The sale flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'florist');
    await expect(action).toBeVisible();
    test.fail(
      true,
      'gap: there is no buyer card, lot picker, capacity bar or standing tab to keyboard through - the generic sale form is the only surface',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
