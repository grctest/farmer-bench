import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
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
      'gap: there is no missed-window tray - nothing persists a missed delivery, its penalty or its standing change, so the failure is a toast at best and there is no rebook action',
    );
    const tray = office.getByRole('region', { name: 'Missed window' });
    await expect(tray).toBeVisible();
    await expect(tray.getByText(/penalty/i)).toBeVisible();
    await expect(
      tray.getByRole('button', { name: /rebook/i }),
    ).toBeVisible();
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
