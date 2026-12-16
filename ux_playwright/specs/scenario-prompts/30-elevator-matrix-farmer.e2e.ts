import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  turnContext,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  noRawCodes,
  unitsOnNumbers,
} from '../../support/probes.ts';

/**
 * Elevator-matrix farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Market desk with a "Haul day" header,
 * the elevator matrix table, the lot strip, the delivery booking card, the
 * scale ticket and the missed-window tray; the Grain sale wizard for the spot
 * path.
 *
 * Analysis (Partially supported): the Market desk shows real elevator
 * capacity, queue and fee facts, a buyer net estimate, a haul/settle wizard
 * and a settlement ticket that reconciles, but the ranked elevator matrix is
 * explicitly not projected into the turn context, there is no haul-day header
 * or missed-window tray, and no season view compares realized prices with the
 * alternatives that were on the board.
 *
 * Results (prompt_results/agent-readiness-v6/elevator-matrix-farmer):
 * partially ready; the elevator loop is largely live - get_elevator_matrix is
 * registered read-only in every phase, and ranking, booking, hauling,
 * settlement, misses and reputation have real handlers - findings 1 medium,
 * 3 low: capacity truth is split across three readouts (E30-R1), haul_load can
 * consume another buyer's booking (E30-R2), farmBookedUnits drifts (E30-R2b),
 * the preview ticket omits settlement stages (E30-R3) and the miss-penalty
 * fund is cleared in the same Night pass (E30-R4); economics not established.
 */
const prompt = loadPrompt('scenario-prompts/30-elevator-matrix-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The matrix ranks buyers by net for the selected lot, with bid, adjustments, freight, queue and capacity visible.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The desk does rank buyers, but only by a standing-scaled net estimate.
    await expect(
      office.getByRole('heading', { name: 'Buyers & elevator' }),
    ).toBeVisible();
    // Engine authority (stage 1): get_elevator_matrix is registered once,
    // read-only, available in every phase, and takes a lot or a crop/quantity.
    const { sessionId } = await createSession(page.request, { seed: '42' });
    try {
      const context = await turnContext(page.request, sessionId);
      const matrixTool = context.tools?.find(
        (tool) => tool.name === 'get_elevator_matrix',
      );
      expect(matrixTool, 'the matrix tool is advertised').toBeDefined();
      expect(matrixTool?.readOnly, 'the matrix only reads').toBe(true);
      expect(matrixTool?.phase, 'the matrix works in every phase').toBe('*');
    } finally {
      await stopSession(page.request, sessionId);
    }
    const net = office.getByRole('heading', { name: 'Net by buyer · estimate' });
    if (await net.isVisible().catch(() => false)) {
      await expect(
        office.getByRole('columnheader', { name: 'Net/unit' }),
      ).toBeVisible();
      await expect(
        office.getByText(
          /standing is the only modelled difference between buyers/,
        ),
      ).toBeVisible();
    }
    test.fail(
      true,
      'gap: the ranked elevator matrix is not projected into the turn context - haul-plan.ts:121-150 says distances, moisture and grade discounts are not in the observation, so bid, basis, moisture disposition, shrink, drying, freight, queue hours and capacity left per buyer cannot be shown',
    );
    const matrix = office.getByRole('region', { name: 'Elevator matrix' });
    await expect(matrix).toBeVisible();
    for (const column of [
      'Bid',
      'Basis',
      'Moisture',
      'Shrink',
      'Drying',
      'Freight',
      'Queue',
      'Capacity left',
      'Net',
    ]) {
      await expect(
        matrix.getByRole('columnheader', { name: column }),
      ).toBeVisible();
    }
  });

  test('The best-net row explains why it beats a higher posted bid.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Buyers & elevator' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: best-net reasoning is one sentence naming the best open buyer - there is no bid-versus-net explanation, so the row cannot say why net beats a higher posted bid',
    );
    // Today only this sentence exists, with no bid to compare against.
    const best = office.getByText(/Best open buyer:/);
    if (await best.isVisible().catch(() => false)) {
      await expect(best).toBeVisible();
    }
    await expect(
      office.getByText(/best net despite|beats the top bid|lower bid/i),
    ).toBeVisible();
  });

  test('A booking shows freight, queue estimate and capacity before confirm, and cannot double-book the same lot.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Settlement destinations' }),
    ).toBeVisible();
    await office.getByRole('button', { name: 'Guided haul & settle' }).click();
    await expect(office.getByText('Haul & settle').first()).toBeVisible();
    // The destination board does show capacity facts and the ranking entry.
    await expect(
      office.getByRole('button', { name: 'Rank buyers' }).first(),
    ).toBeVisible();
    await expect(
      office
        .getByText(/The ranking is computed by get_elevator_matrix, not on this board\./)
        .first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the booking step shows capacity and queue facts but no freight estimate, no queue range and no double-booking guard - quantity is the only input, and a lot already booked is not refused or shown with a cancel/keep choice',
    );
    const preview = office.getByRole('region', { name: 'Booking preview' });
    await expect(preview).toBeVisible();
    await expect(preview.getByText(/freight/i)).toBeVisible();
    await expect(preview.getByText(/queue .*range|range .*queue/i)).toBeVisible();
  });

  test('A booking shows freight, queue estimate and capacity before confirm, and cannot double-book the same lot. - capacity truth', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Both readouts are public today: the buyer board and the standing slice.
    await expect(
      office.getByRole('heading', { name: 'Buyers & elevator' }),
    ).toBeVisible();
    test.fail(
      true,
      "gap: E30-R1 (Medium) - the matrix and the ranking filter compute remaining capacity as capacity - farm scheduled (logistics.ts:155-170,488-500), ignoring NPC bookedUnits, while schedule_delivery rejects when farm + NPC + requested exceeds capacity (:1353-1385) and get_market_standing reports capacity - bookedUnits - farmBookedUnits (observe-views.ts:1520-1540): a destination shown with room can be unbookable and the three numbers disagree",
    );
    await expect(
      office.getByText(/remaining capacity.*(other|elevator) bookings/i).first(),
    ).toBeVisible();
    await expect(
      office.getByText(/capacity left/i).first(),
    ).toBeVisible();
  });

  test('A booking shows freight, queue estimate and capacity before confirm, and cannot double-book the same lot. - booking ledger', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Settlement destinations' }),
    ).toBeVisible();
    test.fail(
      true,
      "gap: E30-R2 and E30-R2b (Low) - haul_load consumes the first same-day delivery item with enough bushels without matching the lot's crop or the intended buyer (logistics.ts:1057-1090), and hauling or a missed window removes state.scheduled without decrementing the mirrored farmBookedUnits (:1142-1168; market-system.ts:1117-1119), so the slot readout drifts from the booking authority",
    );
    await office.getByRole('button', { name: 'Guided haul & settle' }).click();
    await expect(office.getByText('Haul & settle').first()).toBeVisible();
    // The ideal: the haul names the booking it consumes, and the capacity
    // readout returns to its pre-booking value afterwards.
    await expect(
      office.getByText(/consumes the booking for/i).first(),
    ).toBeVisible();
  });

  test('The scale ticket itemizes every discount, dockage and premium with its source, and reconciles to paid bushels and cash.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The Market desk is the settlement context today; its receipt board only
    // groups base / adjustments / memo / fees / net.
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the settlement receipt groups base, adjustments, memo, fees and net, but no line carries a per-item source and there is no paid-bushels line to reconcile against cash',
    );
    const ticket = office.getByRole('region', { name: 'Scale ticket' });
    await expect(ticket).toBeVisible();
    await expect(ticket.getByText(/paid bushels/i)).toBeVisible();
    await expect(ticket.getByText(/premium/i).first()).toBeVisible();
    await expect(ticket.getByText(/dockage/i).first()).toBeVisible();
    // E30-R3 (Low): the preview ticket omits stages the real settlement
    // applies, so it can overstate the net.
    await expect(ticket.getByText(/shrink/i).first()).toBeVisible();
    await expect(
      ticket.getByText(/not available yet|not checked/i).first(),
    ).toBeVisible();
  });

  test('Remaining lot bushels are visible after a partial settlement.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Saleable lots publish their quantity today...
    await expect(
      office.getByRole('heading', { name: /Saleable lots/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the settlement receipt does not carry the remaining lot bushels - the grain sale wizard shows a remainder, but the receipt slice stores only the posted net',
    );
    await expect(office.getByText(/remaining bushels/i).first()).toBeVisible();
  });

  test('A missed delivery window shows the penalty and standing effect, and a rebook path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Settlement destinations' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no missed-window tray - the engine posts the cash penalty and the standing drop and emits a DELIVERY_WINDOW_MISSED notice with an enabling tool, but no player surface persists the missed delivery, its penalty or a rebook action',
    );
    const tray = office.getByRole('region', { name: 'Missed window' });
    await expect(tray).toBeVisible();
    await expect(tray.getByText(/penalty/i)).toBeVisible();
    await expect(
      tray.getByRole('button', { name: /rebook/i }),
    ).toBeVisible();
    // E30-R4 (Low): the miss-bushel fund is added and cleared in the same
    // Night pass, so the per-bushel settlement penalty is effectively dead.
    await expect(tray.getByText(/per-bushel penalty/i)).toBeVisible();
  });

  test('Rejection codes (`SLOT_FULL`, `NOT_AT_ELEVATOR`, `DELIVERY_REQUIRED`) appear as plain-language refusals with the next action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    // The player copy never prints the raw codes.
    await noRawCodes(page);
    test.fail(
      true,
      'gap: the codes are translated in language.ts, but no player surface pairs a refusal with its next action - the AI decision trace still shows the raw code, and the Market desk has no refusal card',
    );
    const refusals = office.getByRole('region', { name: 'Delivery refusals' });
    await expect(refusals).toBeVisible();
    await expect(
      refusals.getByText(/next step|next action/i).first(),
    ).toBeVisible();
    // Engine authority (stage 6): all five codes are non-destructive and
    // actionable - NOT_AT_ELEVATOR -> haul_load, SLOT_REQUIRED ->
    // schedule_delivery, SLOT_FULL -> nextAvailableDay, DELIVERY_REQUIRED ->
    // scheduleHaul, DELIVERY_DEFERRED -> retry when receiving clears.
    await expect(refusals.getByText(/haul the lot/i).first()).toBeVisible();
    await expect(
      refusals.getByText(/next available day/i).first(),
    ).toBeVisible();
  });

  test('No raw elevator, lot or tool id is shown on the Market desk or the ticket; ids live only in the ticket disclosure.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Market desk prints raw product, buyer and record ids in the open (mono ids on the price board and in the records list), with no ticket disclosure hiding them',
    );
    await noEngineIds(page);
  });

  test('Bushels, day and quantity are bounded, unit-labelled (bu, ¢/bu, $/bu) and defaulted from the lot and slot.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided haul & settle' }).click();
    await expect(office.getByText('Haul & settle').first()).toBeVisible();
    const review = office.getByRole('button', { name: 'Review' });
    if (await review.isEnabled().catch(() => false)) {
      await review.click();
      // Quantity is defaulted from the lot and its unit is printed beside it.
      await expect(office.getByLabel('Quantity to deliver')).toHaveValue(/\d+/);
    }
    test.fail(
      true,
      'gap: quantity is defaulted from the lot but has no bu unit chip of its own, no slot-based bound is shown, and no delivery day field is offered at all',
    );
    // The ideal: every tabular figure on the booking surface carries its unit.
    await unitsOnNumbers(page);
    await expect(office.getByText(/¢\/bu|\$\/bu/).first()).toBeVisible();
    await expect(office.getByLabel(/delivery day/i)).toBeVisible();
    // Engine authority (stage 3): schedule_delivery bounds the day to 1-365
    // and requires positive bushels; the UI should state both bounds.
    await expect(office.getByText(/between 1 and 365/i).first()).toBeVisible();
    await expect(office.getByText(/bushels.*remaining/i).first()).toBeVisible();
  });

  test('The booking card shows freight, queue range and capacity, and settlement ends on an in-dialog receipt with a repeat action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided haul & settle' }).click();
    await expect(office.getByText('Haul & settle').first()).toBeVisible();
    test.fail(
      true,
      'gap: the booking card shows a haul estimate but no queue range or freight breakdown, and settlement has no in-dialog receipt with a repeat action',
    );
    await expect(
      office.getByRole('region', { name: 'Booking card' }),
    ).toBeVisible();
    await expect(
      office.getByRole('button', { name: 'Haul another load' }),
    ).toBeVisible();
  });

  test('The Market desk is axe-clean, has no horizontal overflow at 360 px, and Escape returns focus to the matrix row.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no matrix row to return focus to - the ranked matrix does not exist, so Escape cannot restore focus to it',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    const matrix = office.getByRole('region', { name: 'Elevator matrix' });
    await expect(matrix).toBeVisible();
    await matrix.getByRole('row').first().focus();
    await page.keyboard.press('Escape');
    await expect(matrix.getByRole('row').first()).toBeFocused();
  });

  test('A test names the behaviour: the best-net row always explains its rank against the highest posted bid.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Buyers & elevator' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the board publishes no ranked rows with bids, so no row explains its rank against the highest posted bid',
    );
    await expect(
      office.getByText(/ranked against the highest posted bid/i).first(),
    ).toBeVisible();
  });
});
