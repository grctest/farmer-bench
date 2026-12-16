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
 * Direct channels - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Market > Direct channels board (CSA,
 * farm stand, food hub); a Channel card with standing and capacity; an order
 * list; the packing action; the sale receipt.
 *
 * Analysis (Partially supported): the engine models channels properly
 * (standing-scaled premium, daily capacity, packing labour, certification
 * gate, standing deltas) and the guided sale can route to sell_direct with a
 * dry-run preview, but the dashboard has no channel board, no capacity meter,
 * no packing panel, no standing drawer, and the channel itself is a free-text
 * field rather than a named picker.
 *
 * Results (prompt_results/agent-sales-readiness-v2/38-direct-channel-farmer):
 * partial; findings 3 high, 5 medium, 4 low - daily capacity is bypassable
 * across crops/units (H1), livestock direct sales pay a flat premium (H2),
 * direct standing can only rise and a miss is permanent (H3), the channel read
 * publishes the headline not the effective premium (M1) and the certification
 * gate ignores crop coverage and names no enabling tool (M2).
 */
const prompt = loadPrompt('sales-prompts/38-direct-channel-farmer.md');

/** The farm office with the Market desk open. */
async function marketDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Market');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Each direct channel shows its premium, standing, remaining capacity and gate status.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the engine returns effectivePremiumPct, soldToday, remainingCapacity, gateSatisfied and enablingTool, but no dashboard component renders a channel board or card',
    );
    await expect(
      office.getByRole('region', { name: 'Channel board' }),
    ).toBeVisible();
  });

  test('A sale above the daily capacity is refused with the remaining amount shown.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: CAPACITY_EXCEEDED carries the remaining amount, but capacity is never displayed before a sale and the remaining figure arrives only as a bare number in the refusal details',
    );
    await expect(
      office.getByRole('region', { name: 'Capacity refusal' }),
    ).toBeVisible();
  });

  test('Packing labour is deducted from the receipt and visible before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await office.getByRole('button', { name: 'Guided sale' }).click();
    await expect(office.getByText(/Pick the lot to sell/)).toBeVisible();
    test.fail(
      true,
      'gap: labour is charged in cash on commit (directLabourCostCents) but the pre-sale estimate shows only lot quality - no packing panel, labour minutes or cost line exists before or after commitment',
    );
    await expect(office.getByText('Packing labour')).toBeVisible();
  });

  test('Standing changes from on-time, late and unfulfilled deliveries and is visible.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: directStandingDelta is applied on delivery, but no channel standing or delivery outcome is shown changing it - the buyer board shows a different, counterparty standing model',
    );
    await expect(
      office.getByRole('region', { name: 'Standing drawer' }),
    ).toBeVisible();
  });

  test("Tomorrow's premium estimate reflects the standing change.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no channel premium or next-day estimate exists, so standing cannot be shown feeding tomorrow\'s premium',
    );
    await expect(office.getByText(/tomorrow's premium/i)).toBeVisible();
  });

  test('A certification-locked channel explains the requirement and links to the fix.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    // Engine authority (stage 6): the food hub names the certification it
    // needs before any quantity or lot is considered.
    const { sessionId } = await createSession(page.request);
    try {
      const refused = await submitTurn(page.request, sessionId, [
        {
          name: 'sell_direct',
          args: { channel: 'food_hub', crop: 'corn', quantity: 100 },
        },
      ]);
      expect(refused.ok, 'the food hub refuses an uncertified seller').toBe(
        false,
      );
      expect(refused.results[0]?.code).toBe('CERTIFICATION_REQUIRED');
      expect(refused.results[0]?.details?.['required']).toBe('local_csa');
      test.fail(
        true,
        'gap: M2 - CERTIFICATION_REQUIRED names local_csa but carries no enablingTool, so nothing links the refusal to the certification flow',
      );
      expect(refused.results[0]?.details?.['enablingTool']).toBe(
        'apply_certification',
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: CERTIFICATION_REQUIRED has no locked-channel card, no requirement line and no link to the certification desk - and the certification desk never says which channels a programme unlocks',
    );
    await expect(
      office.getByRole('link', { name: /certification requirements/i }),
    ).toBeVisible();
  });

  test('The player cannot enter a premium or price.', async ({ page }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await office.getByRole('button', { name: 'Guided sale' }).click();
    await expect(
      office.getByRole('spinbutton', { name: /premium|price/i }),
      'no premium or price control is offered',
    ).toHaveCount(0);
    await expect(
      office.getByRole('textbox', { name: /premium|price/i }),
      'no premium or price control is offered',
    ).toHaveCount(0);
  });

  test('The result appears in the journal and inbox and links to the order and receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('tab', { name: /^Journal/ }).click();
    const turns = page.getByRole('region', { name: /Journal turns/ });
    await expect(turns).toBeVisible();
    test.fail(
      true,
      'gap: no journal or inbox entry links a direct-channel result to its order and receipt',
    );
    await expect(turns.getByRole('link', { name: /order/i })).toBeVisible();
  });

  test('No raw tool name, JSON or channel id appears on the channel board, order list or receipt; channels are named and customers are shown by name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no channel board or order list is rendered - the nine catalog channels are never named, customers have no names, and the channel is typed later as an id in a free-text input',
    );
    await expect(office.getByRole('region', { name: 'Order list' })).toBeVisible();
  });

  test("The quantity field is bounded by the lot and today's remaining capacity, unit-labelled and defaulted, and an over-entry names the remaining amount.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await office.getByRole('button', { name: 'Guided sale' }).click();
    await expect(office.getByText(/Pick the lot to sell/)).toBeVisible();
    test.fail(
      true,
      'gap: no direct-sale quantity field exists, and the grain quantity input has no remaining-capacity bound, unit chip or over-entry message',
    );
    await expect(office.getByText(/remaining today/i)).toBeVisible();
  });

  test('The sale review shows premium at current standing, capacity remaining, labour and net before Confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await office.getByRole('button', { name: 'Guided sale' }).click();
    await expect(office.getByText(/Pick the lot to sell/)).toBeVisible();
    test.fail(
      true,
      'gap: the sale preview has no premium, capacity or labour lines - it shows only the client-side estimate from lot quality',
    );
    await expect(
      office.getByRole('region', { name: 'Sale review' }),
    ).toBeVisible();
  });

  test('The sale ends in an in-dialog receipt that reconciles gross, premium, labour, fees and net, and the capacity meter updates in place.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await office.getByRole('button', { name: 'Guided sale' }).click();
    await expect(office.getByText(/Pick the lot to sell/)).toBeVisible();
    test.fail(
      true,
      'gap: the wizard hands off to the generic action dialog, whose receipt lists up to four cents keys - there is no direct-sale receipt with premium, labour and capacity, and no capacity meter to update',
    );
    await expect(
      office.getByRole('button', { name: 'Sell another' }),
    ).toBeVisible();
  });

  test("The premium is labelled as today's, with the standing effect stated as tomorrow's estimate.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no channel premium is shown, so it is neither labelled as today\'s nor tied to tomorrow\'s standing estimate',
    );
    await expect(office.getByText(/today's premium/i)).toBeVisible();
  });

  test('A test names the capacity clamp: a sale above remaining capacity is refused or clamped to it, never accepted.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no player surface states or proves the capacity clamp - the engine refuses with CAPACITY_EXCEEDED but the sale flow never shows capacity or the clamp',
    );
    await expect(office.getByText(/clamped to capacity/i)).toBeVisible();
  });
});
