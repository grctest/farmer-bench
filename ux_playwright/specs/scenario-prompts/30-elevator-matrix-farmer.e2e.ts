import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noEngineIds, noOverflow360 } from '../../support/probes.ts';

/**
 * Elevator-matrix farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Market desk with a "Haul day" header,
 * the elevator matrix table, the lot strip, the delivery booking card, the
 * scale ticket and the missed-window tray; the Grain sale wizard for the spot
 * path.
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
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Settlement destinations' }),
    ).toBeVisible();
    await expect(
      office.getByRole('button', { name: 'Rank buyers' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the destination board lists receiving days and capacity only; no ranked net matrix with bid, adjustments, freight and queue is rendered - the ranking lives inside the get_elevator_matrix tool',
    );
    await expect(
      office.getByRole('region', { name: /^Elevator matrix$/ }),
    ).toBeVisible();
  });

  test('The best-net row explains why it beats a higher posted bid.', async ({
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
      'gap: there is no best-net row and no explanation of net against the highest posted bid; the board shows no bids at all',
    );
    await expect(office.getByText(/best net/i).first()).toBeVisible();
  });

  test('A booking shows freight, queue estimate and capacity before confirm, and cannot double-book the same lot.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided haul & settle' }).click();
    await expect(office.getByText('Haul & settle').first()).toBeVisible();
    test.fail(
      true,
      'gap: the delivery step shows capacity and a bare quantity; freight, a queue estimate range and a double-booking guard are not shown before confirm',
    );
    const review = office.getByRole('button', { name: 'Review' });
    if (await review.isEnabled().catch(() => false)) await review.click();
    await expect(
      office.getByRole('region', { name: /^Booking preview$/ }),
    ).toBeVisible();
  });

  test('The scale ticket itemizes every discount, dockage and premium with its source, and reconciles to paid bushels and cash.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('tab', { name: 'Tickets' })).toBeVisible();
    test.fail(
      true,
      'gap: no scale ticket with per-line discounts, dockage and premiums exists; a selected ticket shows generic fields and a net, with no paid-bushel reconciliation',
    );
    await expect(
      office.getByRole('region', { name: /^Scale ticket$/ }),
    ).toBeVisible();
  });

  test('Remaining lot bushels are visible after a partial settlement.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('tab', { name: 'Tickets' })).toBeVisible();
    test.fail(
      true,
      'gap: no lot passport or remaining-bushels line is shown after a settlement; the delivery table reports remaining units only per booking',
    );
    await expect(office.getByText(/remaining bushels/i).first()).toBeVisible();
  });

  test('A missed delivery window shows the penalty and standing effect, and a rebook path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('tab', { name: 'Tickets' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no missed-window tray; a missed delivery shows no penalty amount, standing change or rebook action',
    );
    await expect(
      office.getByRole('region', { name: /^Missed window$/ }),
    ).toBeVisible();
  });

  test('Rejection codes (`SLOT_FULL`, `NOT_AT_ELEVATOR`, `DELIVERY_REQUIRED`) appear as plain-language refusals with the next action.', async ({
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
      'gap: no refusal surface translates delivery rejection codes into sentences with a next action',
    );
    await expect(
      office.getByRole('region', { name: /^Delivery refusals$/ }),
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
    test.fail(
      true,
      'gap: quantity is defaulted from the lot but has no bu unit chip of its own and no slot-based bound; no delivery day field is offered',
    );
    const review = office.getByRole('button', { name: 'Review' });
    if (await review.isEnabled().catch(() => false)) await review.click();
    await expect(office.getByLabel('Quantity to deliver')).toBeVisible();
    await expect(office.getByText(/¢\/bu|\$\/bu/).first()).toBeVisible();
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
      office.getByRole('region', { name: /^Booking card$/ }),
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
      'gap: there is no matrix row to return focus to; axe and 360 px are checked on the Market desk dialog instead',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: /^Elevator matrix$/ }),
    ).toBeVisible();
  });

  test('A test names the behaviour: the best-net row always explains its rank against the highest posted bid.', async ({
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
      'gap: the board publishes no ranked rows, so no row explains its rank against the highest posted bid',
    );
    await expect(
      office.getByText(/ranked against the highest posted bid/i).first(),
    ).toBeVisible();
  });
});
