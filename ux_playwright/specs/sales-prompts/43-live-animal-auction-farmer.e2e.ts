import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Live animal auction - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an "Auction day" event card on the calendar;
 * an animal card with "Consign to auction"; a reserve-setting dialog; the
 * results screen; inbox settlement.
 *
 * Analysis (Partially supported): manage_livestock action:auction runs a real
 * sealed-bid ring that settles commission, shrink and yardage through the
 * shared cull-settlement seam, but the reserve is fixed by the engine at 85% of
 * the welfare-adjusted base, the caller's reserve is discarded, no bid ladder
 * or pre-commit deduction block is projected, and an unsold lot returns the
 * herd unchanged with no fee posted.
 *
 * Results (prompt_results/agent-sales-readiness-v2/43-live-animal-auction-farmer):
 * partial; findings 2 high, 6 medium, 4 low - a reserve-failed auction records
 * no loss (H1), the reserve is engine-set, private and caller-uncontrollable
 * (H2), AUCTION_UNSOLD names no recovery tool (M1), the pre-listing quote uses
 * a different price basis (M3) and transport discounts proceeds without a
 * freight cost (M5).
 */
const prompt = loadPrompt('sales-prompts/43-live-animal-auction-farmer.md');

/** The farm office with the Market desk open. */
async function marketDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Market');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** The farm office with the Animals desk open. */
async function animalsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can consign an animal, set a reserve and read the result without JSON or tool names.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByRole('group', { name: /^Herd / }).first()).toBeVisible();
    // Engine authority (stages 1-3): the pre-listing quote is a read-only
    // ladder with a reference price and the cull alternative named.
    const { sessionId } = await createSession(page.request);
    try {
      const quote = await submitTurn(page.request, sessionId, [
        { name: 'get_auction_quote', args: { head: 3 } },
      ]);
      expect(quote.ok, `the auction quote answers: ${quote.code}`).toBe(true);
      const details = quote.results[0]?.details ?? {};
      expect(details['kind']).toBe('livestock');
      expect(details['head']).toBe(3);
      expect(details['referenceCentsPerHead']).toEqual(expect.any(Number));
      expect(details['enablingTool']).toBe('cull_livestock');
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: there is no auction sheet, consignment step, reserve control or results screen - the herd board offers at most three action chips per herd',
    );
    await expect(
      office.getByRole('region', { name: 'Auction sheet' }),
    ).toBeVisible();
  });

  test('Commission, shrink, yardage and transport are itemized before and after the sale.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: commission bps, yardage per head, shrink percent and the transport multiplier all resolve only inside the result - no deduction table itemizes them on either side of the sale',
    );
    await expect(office.getByText('Yardage')).toBeVisible();
  });

  test('A reserve-met sale posts net cash after deductions, and the ticket reconciles.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no auction sale can be run from the dashboard, so no net cash posting or reconciling ticket exists',
    );
    await expect(
      office.getByRole('region', { name: 'Results panel' }),
    ).toBeVisible();
  });

  test('A reserve-failed sale leaves the animal unsold, records the loss and keeps it visible in the inbox.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: AUCTION_UNSOLD returns the herd unchanged with no fee or transport posted - there is no unsold outcome card, no recorded loss and no inbox trace',
    );
    await expect(office.getByText('UNSOLD - reserve not met')).toBeVisible();
  });

  test('Reserve guidance shows a plausible range and the consequences of setting it too high.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the reserve is fixed at 85% of the welfare-adjusted base and the caller reserve is echoed as ignored - the UI cannot offer a guidance band or unsold-odds note honestly',
    );
    await expect(office.getByText(/recent similar lots/i)).toBeVisible();
  });

  test('The animal is removed from the herd only when the sale actually settles.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByRole('group', { name: /^Herd / }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no consignment or settlement state is projected, so nothing can show the animal held until the hammer settles',
    );
    await expect(office.getByText(/removed on settlement/i)).toBeVisible();
  });

  test('The same seed produces the same bids on a replay, so a student can retry a decision fairly.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: bids are seeded per herd, day and phase, but the result carries only the winning bid and no replay surface shows the same ladder twice',
    );
    await expect(office.getByRole('button', { name: 'Replay bids' })).toBeVisible();
  });

  test('No caller-supplied price is ever editable in the UI.', async ({ page }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await office.getByRole('button', { name: 'Guided sale' }).click();
    await expect(
      office.getByRole('spinbutton', { name: /price|reserve/i }),
      'no price or reserve control is offered',
    ).toHaveCount(0);
    await expect(
      office.getByRole('textbox', { name: /price|reserve/i }),
      'no price or reserve control is offered',
    ).toHaveCount(0);
  });

  test('No raw tool name, JSON, lot id or auction id appears on the auction sheet, consignment dialog or results; animals are named by tag and lots by species and head count.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no auction surfaces exist, and market records list raw ids without animal tags or species/head-count lot names',
    );
    await expect(office.getByText(/head of cattle/i)).toBeVisible();
  });

  test('The reserve is bounded, unit-labelled and defaulted to the middle of the suggested band, and one value backs both the slider and the field.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no reserve control, slider or band - the engine sets the reserve and discards the caller value',
    );
    await expect(office.getByRole('slider', { name: /reserve/i })).toBeVisible();
  });

  test('The consignment review shows the estimated gross, each deduction tagged estimate, the net if sold and the loss if unsold before Confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no consignment review exists with estimated gross, tagged deductions, net if sold and loss if unsold - and the Review dry run spoils the ring by showing the exact hammer',
    );
    await expect(
      office.getByRole('region', { name: 'Consignment review' }),
    ).toBeVisible();
  });

  test('The results settle on an in-dialog receipt that itemizes every deduction and reconciles to the net posted.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no in-dialog results receipt itemizing deductions against the posted net - appliedFees is not even in the settlement label map',
    );
    await expect(
      office.getByRole('button', { name: 'Consign another' }),
    ).toBeVisible();
  });

  test('An unsold outcome is a recorded loss with the fees shown, not a silent return.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: unsold is free today - AUCTION_UNSOLD returns the unchanged state, so there is no fee or transport loss to record or show',
    );
    await expect(office.getByText(/fees already spent/i)).toBeVisible();
  });

  test('A test names the reserve gate: a bid below the reserve cannot settle a sale, and the unsold fees are still charged.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the reserve gate is not playable from the UI - no bid ladder, no below-reserve refusal and no unsold fee can be observed',
    );
    await expect(office.getByText(/below the reserve/i)).toBeVisible();
  });
});
