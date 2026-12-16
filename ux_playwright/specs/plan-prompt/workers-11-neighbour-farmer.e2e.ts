import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
  turnContext,
  type CallSpec,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Neighbour farmer (Hansen Family Farm) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Neighbours directory, the neighbour
 * detail card, trade and lend/borrow dialogs, complaint prompts and the
 * elevator slot board.
 *
 * Analysis (Partially supported): the shared Counterparty panel already gives
 * each neighbour a standing gauge, a band word, per-event causes with signed
 * deltas, a linked history and terms warnings, and the Neighbours desk adds
 * shared-capacity and unofficial standings tables, but the detail omits the
 * published distance and bearing, trade and equipment-loan terms have no
 * preview or obligation banner, complaints have no response path, and
 * neighbours and competitors still share one table.
 *
 * Results (prompt_results/entity-readiness/workers/neighbour-farmer): overall
 * partially functional; findings 0 critical, 0 high, 2 medium, 4 low - no
 * neighbour-notification gate before a spray (NF-01) and lend/borrow moves no
 * machine capacity (NF-02).
 */
const prompt = loadPrompt('plan-prompt/workers-11-neighbour-farmer.md');

/** Open the Farm office on the Neighbours desk. */
async function openNeighbours(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Neighbours');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByText('Neighbour standings (unofficial)'),
  ).toBeVisible();
  return office;
}

/**
 * Submit one turn through the API and wait for it to settle. The turn
 * endpoint answers before the engine finishes, so the next turn id is the
 * signal that the receipt exists.
 */
async function submitAndSettle(
  page: Page,
  sessionId: string,
  calls: readonly CallSpec[],
): Promise<{ readonly ok?: boolean; readonly code?: string }> {
  const before = await turnContext(page.request, sessionId);
  await submitTurn(page.request, sessionId, calls);
  await expect
    .poll(async () => (await turnContext(page.request, sessionId)).turnId, {
      timeout: 30_000,
    })
    .not.toBe(before.turnId);
  const detail = await sessionDetail(page.request, sessionId);
  const inbox = (detail.inbox ?? []) as readonly {
    readonly ok?: boolean;
    readonly code?: string;
  }[];
  return inbox[inbox.length - 1] ?? {};
}

/** Inventory as published in the raw turn context, for rollback checks. */
function inventoryJson(detail: { readonly context?: unknown }): string {
  const context = detail.context as { readonly inventory?: unknown };
  return JSON.stringify(context.inventory ?? {});
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can trade with a neighbour and see standing affect the price without reading JSON.', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    await expect(office.getByText('Standing strip')).toBeVisible();
    test.fail(
      true,
      'gap: standing is visible, but there is no trade sheet with a standing-adjusted unit price, spot comparison or cash-after line before confirm; results: the engine prices sell at 0.95 + standing/1000 and buy at 1 - (standing - 50)/1000, a bounded ±5% band, and standing +1 mirrors after each trade (stage-2)',
    );
    await expect(office.getByText(/standing-adjusted/i)).toBeVisible();
  });

  test('The neighbour relationship and the competing NPC farm are never shown as the same entity.', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    await expect(office.getByText('Hansen Family Farm').first()).toBeVisible();
    test.fail(
      true,
      'gap: the competitor table mixes neighbour and competitor records by kind regex, separated only by a chip and a Kind column - no card says "Competing farm"; results: neighbour-hansen and npc-hansen are distinct records (state.neighbours vs state.competitors), but counterpartyKind returns unknown for the neighbour (NF-03)',
    );
    await expect(office.getByText(/Competing farm/)).toBeVisible();
  });

  test('A complaint lowers standing visibly and offers an actionable repair path.', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    test.fail(
      true,
      'gap: complaints appear only as retrospective cause rows, with no respond action beside them and no standing-delta preview; results: each complaint lowers standing by its kind/magnitude and mirrors reputation, and respond_to_complaint funds a priced mitigation (stage-3)',
    );
    await expect(office.getByText(/repair path/i)).toBeVisible();
  });

  test('Lend/borrow creates a return obligation that stays visible until the machine comes back.', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    test.fail(
      true,
      'gap: equipment loans have no surface at all - share_equipment and return_equipment are reachable only through the tool index, and no row tracks an outstanding loan or due day; results: NF-02 - borrowing only pays cash and records a loan (no machine joins capacity) and lending never removes the machine from dispatch',
    );
    await expect(office.getByText(/outstanding obligation/i)).toBeVisible();
  });

  test('A shared elevator slot shows contention and fairness, and cannot be double-booked.', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    await expect(office.getByText('Shared capacity')).toBeVisible();
    test.fail(
      true,
      'gap: capacity is a read-only table - there is no slot booking control on the board where contention is shown and no fairness verdict; results: NPC bookings really occupy the shared slots and a farm booking is refused SLOT_FULL with nextAvailableDay, so contention and no-double-booking are engine-enforced (stage-4)',
    );
    await expect(office.getByText(/cannot be double-booked/i)).toBeVisible();
  });

  test('A rejected trade leaves inventory and cash unchanged.', async ({
    page,
  }) => {
    await startFarm(page);
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const inventoryBefore = inventoryJson(before);
      const outcome = await submitAndSettle(page, sessionId, [
        {
          name: 'trade_with_neighbour',
          args: {
            action: 'buy',
            neighbour_id: 'nobody',
            product: 'corn',
            quantity: 1,
          },
        },
      ]);
      expect(outcome.ok, 'a trade with an unknown neighbour is refused').toBe(
        false,
      );
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a rejected trade moves no cash',
      ).toBe(cashBefore);
      expect(
        inventoryJson(after),
        'a rejected trade moves no inventory',
      ).toBe(inventoryBefore);
      expect(
        outcome.code,
        'the refusal carries a specific code',
      ).toBeTruthy();
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('No raw tool name, JSON or counterparty id appears on a neighbour surface; the Hansen neighbour and the competing farm each carry a plain role label.', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    test.fail(
      true,
      'gap: the desk prints raw counterparty and NPC ids (e.g. npc-hansen) and only the neighbour has a role - the competing farm carries no plain label',
    );
    await expect(office.getByText(/Competing farm/)).toBeVisible();
  });

  test('Trade quantity is bounded by available stock, unit-labelled, and the price preview is labelled as standing-adjusted before confirm.', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    test.fail(
      true,
      'gap: there is no trade sheet with a bounded quantity or a standing-adjusted price preview - trade is only a schema form; results: the handler validates neighbour, kind, product, quantity and funds before any mutation and derives the price itself, so a caller cannot set it (stage-5/6)',
    );
    await expect(
      office.getByRole('spinbutton', { name: /Quantity/i }),
    ).toBeVisible();
  });

  test('The trade and lend sheets end in an in-dialog receipt with money and standing lines and a "Do another" action.', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    test.fail(
      true,
      'gap: no trade or lend sheet exists, so there is no receipt with money and standing lines or a Do another action',
    );
    await expect(office.getByRole('button', { name: /Do another/ })).toBeVisible();
  });

  test('The standing delta and its reason appear together, and an unknown stock value reads "not published", never zero.', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    test.fail(
      true,
      'gap: the cause list carries signed deltas but no trade surface pairs a delta with its reason, and no stock value is shown at all in a trade context',
    );
    await expect(office.getByText(/stock .*not published/i)).toBeVisible();
  });

  test('At 360 px the neighbour cards and sheets do not overflow horizontally, axe is clean of serious/critical violations, and a test names the return-obligation banner behaviour.', async ({
    page,
  }) => {
    await openNeighbours(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no lend sheet or return-obligation banner to exercise, and the cards are a desk inside the office dialog',
    );
    await axeClean(page, { dialog: true });
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('button', { name: /Return machine/ }),
    ).toBeVisible();
  });
});
