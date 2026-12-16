import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Elevator buyer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Elevator screen, the Sell grain flow,
 * the Slot calendar, the Queue board and the Settlement ticket.
 *
 * Analysis (Partially supported): the sale path already previews a
 * ticket-shaped estimate, applies a moisture and traceability gate, names
 * buyer standing and price multipliers, shows elevator capacity, queue days
 * and shared slots, and settles through a receipt with a reconciliation check;
 * but there is no week slot calendar with booking, no queue position, no
 * drying-gain comparison, no freight line in the sale estimate, and elevator
 * negotiation is not joined to the sale flow.
 *
 * Results (prompt_results/entity-readiness/workers/elevator-buyer): partially
 * functional; findings 1 high, 2 medium, 4 low; ELEV-H1 lets a negotiated sale
 * settle without the lien, food-safety or severe-moisture gates, ELEV-M2 prints
 * a moisture discount settlement never charges, and ELEV-L2 makes the two slot
 * reads disagree.
 */
const prompt = loadPrompt('plan-prompt/workers-14-elevator-buyer.md');

/** Open the Farm office on one desk and return the dialog. */
async function desk(page: Page, tab: string): Promise<Locator> {
  await openOffice(page, tab);
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the guided sale wizard and return the office dialog. */
async function saleWizard(page: Page): Promise<Locator> {
  const office = await desk(page, 'Market');
  await office.getByRole('button', { name: 'Guided sale' }).click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can sell a lot and explain the net from the ticket without reading JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await saleWizard(page);
    await expect(
      office.getByRole('heading', { name: /^Sell / }),
    ).toBeVisible();
    await expect(office.getByText('Nothing is committed here')).toBeVisible();
    const ticket = office.getByRole('region', { name: 'Settlement ticket' });
    if ((await ticket.count()) > 0) {
      // With a saleable lot the wizard previews the ticket with its net row.
      await expect(ticket.getByText('Net settlement')).toBeVisible();
      await expect(
        ticket.getByText('estimate - not a promise'),
      ).toBeVisible();
    } else {
      await expect(
        office.getByText('No saleable lots in storage.'),
      ).toBeVisible();
    }
    // The elevator buyer is a counterparty only: the standing key is
    // `elevator`, addressed through the `elevator-staff` contact string.
    const { sessionId } = await createSession(page.request);
    try {
      const standing = await submitTurn(page.request, sessionId, [
        { name: 'get_reputation', args: { counterpartyId: 'elevator' } },
      ]);
      expect(
        standing.ok,
        `the elevator standing should answer: ${standing.code}`,
      ).toBe(true);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('Moisture, grade, dockage and handling are visible before the player commits.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await saleWizard(page);
    // The estimate is honest about what settles later.
    await expect(
      office.getByText(
        'Estimate only: final grade, dockage and fees settle on the elevator ticket.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the sale estimate has no handling or freight line - handling (3 c/bu) appears only on the haul - and each row has no "why"; ELEV-M2 also prints a moisture discount line that settlement never charges',
    );
    const ticket = office.getByRole('region', { name: 'Settlement ticket' });
    await expect(ticket.getByText('Handling')).toBeVisible();
    await expect(ticket.getByText('Freight')).toBeVisible();
    await expect(ticket.getByText(/why/i).first()).toBeVisible();
  });

  test('Operating hours and slot contention are visible, and a slot cannot be double-booked.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    // Queue days, pooled bookings and free units are published...
    await expect(
      office.getByRole('heading', { name: 'Elevator queue' }),
    ).toBeVisible();
    await expect(office.getByText(/units booked/)).toBeVisible();
    // Engine authority (stage 4): seven rolling days at 5,000 units/day,
    // shared with NPC bookings, and free capacity is the arithmetic remainder.
    const { sessionId } = await createSession(page.request);
    try {
      const slotsTurn = await submitTurn(page.request, sessionId, [
        { name: 'get_elevator_slots', args: {} },
      ]);
      expect(slotsTurn.ok).toBe(true);
      const slots = slotsTurn.results[0]?.details as
        | {
            slots?: readonly unknown[];
            capacityUnits?: number;
            bookedUnits?: number;
            availableUnits?: number;
          }
        | undefined;
      expect(slots?.slots?.length, 'seven rolling days are published').toBe(7);
      expect(
        slots?.capacityUnits,
        'the arena cap is 5,000 bu per day',
      ).toBe(7 * 5000);
      expect(
        slots?.availableUnits,
        'free units are capacity minus the pooled bookings',
      ).toBe(
        Math.max(0, (slots?.capacityUnits ?? 0) - (slots?.bookedUnits ?? 0)),
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: operating hours are absent from ElevatorView (the player meets them only as a refusal), and the slot board is read-only with no week calendar, Book or Cancel; ELEV-L2 assigns the same aggregate NPC booking to all seven days and the two slot reads disagree on free units',
    );
    await expect(office.getByText(/receiving hours|open hours/i)).toBeVisible();
    await expect(
      office.getByRole('button', { name: /^Book/ }).first(),
    ).toBeVisible();
  });

  test('Standing affects terms and the effect is stated.', async ({ page }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    await expect(
      office.getByRole('heading', { name: 'Buyer standing' }),
    ).toBeVisible();
    // Each buyer card states the price terms standing buys.
    const terms = office.getByText('Price terms');
    const empty = office.getByText(
      'No buyer standing reported for this run.',
    );
    await expect(terms.or(empty).first()).toBeVisible();
  });

  test('A ticket cannot be replayed for a second payment.', async ({ page }) => {
    await startFarm(page);
    const office = await desk(page, 'Settlement');
    await expect(office.getByRole('tab', { name: 'Tickets' })).toBeVisible();
    await expect(
      office.getByRole('button', { name: 'Guided haul & settle' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the engine refuses a replayed ticket (ALREADY_SETTLED against the persisted state-derived ticket id) but explainCode has no ALREADY_SETTLED entry and the Settlement receipt board has no per-ticket paid stamp, so a replay is never explained in words; `elevator-staff` also reports a stale duplicate reputation record (ELEV-L1)',
    );
    await expect(office.getByText(/already paid/i).first()).toBeVisible();
  });

  test('A rejected or docked lot shows a specific reason and a next action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await saleWizard(page);
    await expect(
      office.getByText(
        'Estimate only: final grade, dockage and fees settle on the elevator ticket.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: drying is an amber sentence quoting the moisture dock - there is no "dry first and gain about $X" comparison, and the gate remedy names manage_storage action:dry_batch rather than a player action (a severe-moisture lot is refused as ELEVATOR_REJECTED)',
    );
    const gate = office.getByRole('region', { name: /Sale gate/ });
    if ((await gate.count()) > 0) {
      await expect(gate.getByText(/Moisture/).first()).toBeVisible();
    }
    await expect(office.getByText(/dry first/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or lot id appears on the elevator surfaces; the ticket rows use words ("Moisture shrink", "Handling") with a "why" on each.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    await plainLanguage(page);
    await office.getByRole('button', { name: 'Guided sale' }).click();
    test.fail(
      true,
      'gap: lots are listed by raw lot id in mono, the ticket rows are named "Moisture"/"Moisture discount" rather than the promised words, and no row carries a "why"',
    );
    const ticket = office.getByRole('region', { name: 'Settlement ticket' });
    await expect(ticket.getByText('Moisture shrink')).toBeVisible();
    await expect(ticket.getByText(/why/i).first()).toBeVisible();
  });

  test('Moisture, grade and queue position are numbers plus words, and the ETA is labelled an estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    await expect(
      office.getByRole('heading', { name: 'Elevator queue' }),
    ).toBeVisible();
    // Queue days are published as a bare number today.
    await expect(office.getByText(/days/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the queue KPI is a bare day count with no farm position, no ETA range and no "estimated wait" label; ELEV-L2 publishes the same queue depth for every day',
    );
    await expect(office.getByText(/estimated wait/i).first()).toBeVisible();
    await expect(office.getByText(/your position/i).first()).toBeVisible();
  });

  test('The net and cash-after line are beside Confirm, and the settlement ticket is the in-dialog receipt with a paid stamp and "Sell another".', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await saleWizard(page);
    const ticket = office.getByRole('region', { name: 'Settlement ticket' });
    if ((await ticket.count()) > 0) {
      await expect(ticket.getByText('Net settlement')).toBeVisible();
    }
    test.fail(
      true,
      'gap: the net sits in the preview panel rather than beside Confirm, and the receipt has no paid stamp and no "Sell another"',
    );
    await expect(
      office.getByRole('button', { name: 'Sell another' }),
    ).toBeVisible();
    await expect(office.getByText(/paid/i).first()).toBeVisible();
    await expect(office.getByText(/cash after/i).first()).toBeVisible();
  });

  test('A ticket marked paid cannot be re-run, and a test names that behaviour.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Settlement');
    await expect(
      office.getByRole('heading', { name: 'Settlement receipts' }).or(
        office.getByText('No settlement receipts persisted yet.'),
      ).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no paid ticket exists in the UI, so the replay block cannot be exercised or named (the engine guard is ALREADY_SETTLED on the persisted ticket id)',
    );
    await expect(
      office.getByText(/This ticket is already paid/i),
    ).toBeVisible();
  });

  test('The ticket table stays readable at 360 px with no page-level horizontal overflow, and axe reports no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no elevator settlement ticket table in the flow - only the estimate summary - so the 360 px ticket region cannot be exercised',
    );
    await expect(
      office.getByRole('table', { name: /settlement ticket/i }),
    ).toBeVisible();
  });
});
