import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice, openTray } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';

/**
 * Purchases that actually add hands and machines - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Capacity card on the Farm board (slots
 * per phase, idle slots, contributors); the Machinery desk and Crew panel;
 * the Shop purchase preview; the dispatch ticker.
 *
 * Analysis (Partially supported): the Capacity board shows the engine's crew
 * and machine slot totals, and the equipment desk shows condition and
 * out-of-service state, but there is no per-contributor binding, pending
 * delivery chip, slot delta in a purchase preview, idle warning or throughput
 * compare.
 */
const prompt = loadPrompt('extra-prompts/interaction/03-capacity-rebind-farmer.md');

/** The Crew tray, where the Capacity board is rendered above the work queue. */
async function capacityBoard(page: Page): Promise<void> {
  await startFarm(page);
  await openTray(page, 'Crew');
  await expect(page.getByText('Work orders')).toBeVisible();
}

/** The Farm office with the Equipment (Machinery) desk open. */
async function machineryDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Fleet', { exact: true }).first()).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The capacity shown on the card equals what the scheduler dispatches in the same tick.', async ({
    page,
  }) => {
    await capacityBoard(page);
    // The board does publish the slot totals and the active/queued/paused
    // counts the scheduler works from.
    await expect(page.getByText(/\d+ crew slots/)).toBeVisible();
    await expect(page.getByText(/\d+ machine slots/)).toBeVisible();
    await expect(page.getByText(/active \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: the Capacity board shows slot totals and active/queued/paused counts, but no dispatched count for the tick, so the two numbers cannot be compared',
    );
    await expect(page.getByText(/dispatched this (phase|tick)/i)).toBeVisible();
  });

  test('A machine bought mid-run raises slots after delivery without restarting the run, and a hire raises crew slots when available.', async ({
    page,
  }) => {
    const office = await machineryDesk(page);
    await expect(
      office.getByRole('region', { name: 'Equipment fleet summary' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Fleet and Capacity surfaces show only current totals; no before/after rebind readout appears for a delivery or a hire',
    );
    await expect(
      office.getByText(/slots? after delivery|\+\d+ slots?/i),
    ).toBeVisible();
  });

  test('Any unit excluded from capacity (broken, undelivered, laid up, injured hand) is listed with a reason.', async ({
    page,
  }) => {
    const office = await machineryDesk(page);
    // The fleet summary already counts the excluded units...
    const summary = office.getByRole('region', {
      name: 'Equipment fleet summary',
    });
    await expect(summary.getByText('Out of service')).toBeVisible();
    await expect(summary.getByText('Laid up')).toBeVisible();
    // ...but never lists one with its slot count and an exclusion reason.
    test.fail(
      true,
      'gap: Fleet rows carry Down and Laid up badges, but no unit is listed with its slot count and an exclusion reason such as undelivered, in shop or injured',
    );
    await expect(
      office.getByText(/in shop until day|adds no slots until day/i),
    ).toBeVisible();
  });

  test('The throughput compare shows dispatched and settled counts before and after a purchase from engine values.', async ({
    page,
  }) => {
    await capacityBoard(page);
    test.fail(
      true,
      'gap: there is no throughput compare of dispatched and settled orders before and after a purchase; per-phase dispatched/settled history is not on the wire',
    );
    await expect(page.getByText(/throughput compare/i)).toBeVisible();
  });

  test('The purchase preview names the delivery day and that no slot exists before it, before the player pays.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Shop', exact: true }).click();
    const shop = page.getByRole('dialog', { name: 'Farm shop' });
    await expect(shop).toBeVisible();
    // The shop does state the delivery rule and shows delivery days.
    await expect(shop.getByText(/orders arrive next morning/)).toBeVisible();
    test.fail(
      true,
      'gap: the shop only says orders arrive next morning; the machinery comparison shows delivery days but no slot delta and no "no slot before delivery" line',
    );
    await expect(shop.getByText(/slots? when delivered/i)).toBeVisible();
  });

  test('Every contributor chip shows the unit, its condition and the slots it provides, and an excluded unit shows why.', async ({
    page,
  }) => {
    await capacityBoard(page);
    await expect(page.getByText(/\d+ serviceable trucks?/)).toBeVisible();
    test.fail(
      true,
      'gap: there are no contributor chips; the Capacity board prints only aggregate crew/machine/truck totals, so no unit is tied to the slot it provides',
    );
    await expect(page.getByText(/contributor chips?/i)).toBeVisible();
  });

  test("The capacity bar's used, idle and reserve segments are each labelled in text.", async ({
    page,
  }) => {
    await capacityBoard(page);
    // The desk is explicit that the bar and reserve are not published.
    await expect(
      page.getByText(/Crew-hour bar and overhead reserve are not published/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: capacity is a row of dot pips plus totals; used, idle and reserve segments are not labelled, and the overhead reserve is declared unpublished',
    );
    await expect(page.getByText(/idle \d+/i)).toBeVisible();
  });

  test("The receipt's slot delta matches the Capacity card once the machine is delivered.", async ({
    page,
  }) => {
    const office = await machineryDesk(page);
    await expect(office.getByText('Machines').first()).toBeVisible();
    test.fail(
      true,
      'gap: purchases end in a generic action receipt with no slot delta, so there is nothing to match against the Capacity card',
    );
    await expect(
      office.getByText(/slot delta|\+\d+ slots? when delivered/i),
    ).toBeVisible();
  });

  test('A test would fail if a purchase raised slots before delivery.', async ({
    page,
  }) => {
    const office = await machineryDesk(page);
    await expect(office.getByText('Avg condition')).toBeVisible();
    test.fail(
      true,
      'gap: no pending-delivery slot state is exposed, so a test cannot observe slots before and after delivery',
    );
    await expect(office.getByText(/pending chip|pending slots?/i)).toBeVisible();
  });
});
