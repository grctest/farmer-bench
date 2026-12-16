import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  advanceSession,
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Delivery enforcement - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Market header with a policy chip ("Delivery
 * required" / "Instant settlement"); the sale dialog; the delivery checklist
 * card; the receipt.
 *
 * Analysis (Partially supported): the engine already enforces delivery on runs
 * with hauling infrastructure and refuses an early settlement with
 * DELIVERY_REQUIRED plus an enabling tool, and Book → Haul → Settle is
 * modelled end to end; but the dashboard never states the policy before the
 * sale, has no three-row checklist or path-bearing receipt, and cannot compare
 * the instant and delivered outcomes.
 *
 * Results (prompt_results/agent-sales-readiness-v2/32-delivery-enforcement-farmer):
 * functional with material defects; findings 1 high, 5 medium, 3 low -
 * `sell_spot` uses a weaker private flag than `deliveryEnforcementEnabled` and
 * silently drops `scheduleHaul` (H32-01), a delivered lot has two settlement
 * paths (M32-01), the `scheduleHaul` route charges no freight (M32-02),
 * `DELIVERY_REQUIRED` carries no structured enabling tool (M32-03) and the
 * policy is not observable before acting (M32-04).
 */
const prompt = loadPrompt('sales-prompts/32-delivery-enforcement-farmer.md');

/** The farm office with the Market desk open. */
async function marketDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Market');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The delivery policy is visible before the player starts a sale.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no policy chip exists - the market header is a row of record counts, and the enforcement flag is returned only inside a tool result, never projected into the desk',
    );
    await expect(office.getByText('Delivery required')).toBeVisible();
  });

  test('A delivery-required sale cannot post cash until booking and haul are complete.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await office.getByRole('button', { name: 'Guided sale' }).click();
    await expect(office.getByText(/Pick the lot to sell/)).toBeVisible();
    // Engine authority (stage 4): the ticket cannot post until the grain is in
    // elevator storage; the refusal names the haul and the work order.
    const { sessionId } = await createSession(page.request);
    try {
      const refused = await submitTurn(page.request, sessionId, [
        { name: 'settle_elevator', args: { lotId: 'L-002' } },
      ]);
      expect(refused.ok, 'settlement before the haul is refused').toBe(false);
      expect(refused.results[0]?.code).toBe('NOT_AT_ELEVATOR');
      expect(refused.results[0]?.details?.['enablingTool']).toBe('haul_load');
      expect(refused.results[0]?.details?.['nextTool']).toBe(
        'activate_work_order',
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the engine enforces delivery (sell_spot checks hauler infrastructure, haul_load needs a same-day booking and settle_elevator needs the lot at the elevator), but the sale dialog does not know the policy and cannot show or block the cash posting',
    );
    await expect(
      office.getByRole('region', { name: 'Delivery checklist' }),
    ).toBeVisible();
  });

  test('The rejection for a missing booking names the enabling action and links to it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Market records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: DELIVERY_REQUIRED carries enablingTool: haul_load but the outcome banner renders a raw "Open haul_load" button, not an in-dialog rejection card with a "Book now" prefilled with the lot',
    );
    await expect(office.getByRole('button', { name: 'Book now' })).toBeVisible();
  });

  test('An instant-settlement run clearly says no delivery was required.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no "Instant settlement - no delivery was required" copy exists anywhere in the client - a direct sale simply posts, so a sale with no truck movement looks like a bug',
    );
    await expect(office.getByText('Instant settlement')).toBeVisible();
  });

  test('The receipt shows which path was taken and links the booking and ticket.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Market records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the settlement receipt carries ticket, lot, day and net only - it names no path and links no booking, because the persisted receipt has no booking reference',
    );
    await expect(office.getByText(/Delivered: booking/i)).toBeVisible();
  });

  test('The delivery checklist reflects the real state of the sale.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided haul & settle' }).click();
    // The wizard models the chain from status text and names its steps.
    await expect(
      office.getByRole('list', { name: 'Steps' }),
    ).toContainText('Lot');
    await expect(
      office.getByText(/Pick the lot to deliver/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no Booked / Hauled / Settled row set - the wizard derives the next link from status text and hands off to the generic action dialog, closing after it opens the next action',
    );
    await expect(office.getByText('Not booked')).toBeVisible();
  });

  test('The player can compare instant versus delivered outcomes for the same lot.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await office.getByRole('button', { name: 'Guided sale' }).click();
    await expect(office.getByText(/Pick the lot to sell/)).toBeVisible();
    test.fail(
      true,
      'gap: the sale wizard shows one estimate per lot and never puts the instant net beside the delivered net - the only buyer comparison scales a net quote by standing, with neither freight nor delivery delay in it',
    );
    await expect(office.getByText('Direct spot: instant')).toBeVisible();
  });

  test('The result appears in the journal and inbox and can be inspected.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('tab', { name: /^Journal/ }).click();
    const turns = page.getByRole('region', { name: /Journal turns/ });
    await expect(turns).toBeVisible();
    test.fail(
      true,
      'gap: the journal renders the result code and lines, but no delivery-path result carries a policy label that can be inspected',
    );
    await expect(turns.getByRole('link', { name: /delivery/i })).toBeVisible();
  });

  test("No raw booking id, ticket id or tool name appears on the checklist; references appear only in the receipt's path line.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Market records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no checklist and no receipt path line - entity pickers label counterparties with the id itself and the outcome banner prints raw detail keys and the code',
    );
    await expect(office.getByText(/^booking #\d+/)).toBeVisible();
  });

  test('Quantities are bounded to the lot and windows are limited to open days; the freight and settlement day are stated before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await office.getByRole('button', { name: 'Guided sale' }).click();
    await expect(office.getByText(/Pick the lot to sell/)).toBeVisible();
    // Engine authority (stage 4): the receiving window is bounded to open days
    // and hours even though the dashboard's day picker is a plain number.
    const { sessionId } = await createSession(page.request);
    try {
      for (let step = 0; step < 2; step += 1) {
        await advanceSession(page.request, sessionId, 'phase');
      }
      const outOfHours = await submitTurn(page.request, sessionId, [
        {
          name: 'schedule_delivery',
          args: { dest: 'spot_elevator', bushels: 100, deliveryDay: 1 },
        },
      ]);
      expect(outOfHours.ok, 'an evening booking is refused').toBe(false);
      expect(outOfHours.results[0]?.code).toBe('OUT_OF_HOURS');
      expect(outOfHours.results[0]?.details?.['phase']).toBe('evening');
      expect(outOfHours.results[0]?.details?.['reason']).toBe(
        'the elevator has no receiving slot in this phase',
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the sale quantity is bounded only when a lot exists, the booking day is a plain 1-365 number (the engine alone bounds it to receiving hours), and freight and a settlement day are never restated in the dialog',
    );
    await expect(office.getByText(/settlement day/i)).toBeVisible();
  });

  test('The policy, the freight and the two nets are readable before the player chooses between the instant and delivered paths.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await office.getByRole('button', { name: 'Guided sale' }).click();
    await expect(office.getByText(/Pick the lot to sell/)).toBeVisible();
    test.fail(
      true,
      'gap: no screen puts the instant net beside the delivered net for one lot, and the dialog shows neither the policy nor freight',
    );
    await expect(office.getByText(/delivered net/i)).toBeVisible();
  });

  test('Settling ends on an in-dialog receipt naming the path taken, and a test names the enforcement: a delivery-required sale posts no cash before booking and haul.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: settling goes through the generic action dialog, whose receipt names no path, and no surface states the enforcement rule that a delivery-required sale posts no cash before booking and haul',
    );
    await expect(
      office.getByText(/no cash before booking and haul/i),
    ).toBeVisible();
  });

  test('The sale dialog is axe-clean, has no horizontal overflow at 360 px, and the checklist states are words, not colours.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await office.getByRole('button', { name: 'Guided sale' }).click();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(office.getByText(/Pick the lot to sell/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no delivery checklist, so its states are not words, and the compare panel does not exist to stack at 360 px',
    );
    await expect(
      office.getByRole('list', { name: 'Delivery checklist' }),
    ).toBeVisible();
  });
});
