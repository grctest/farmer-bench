import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Three-enterprise shared-capacity farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Capacity board on the farmstead map with
 * three enterprise lanes, a shared-resource strip, a contention dialog, a
 * shared-asset card and a settlement split table; suggestion cards when one
 * lane waits too long; journal and inbox lines for every arbitration and
 * settlement.
 *
 * Analysis (Partially supported): the Crew tray already shows one capacity
 * board with crew slots, machine slots, active/queued/paused counts and
 * per-enterprise fairness on the work-order queue, and the power seam is
 * shared across the farm, but there is no Capacity board on the map, no three
 * enterprise lanes, no contention dialog, no priority control in Guided Farm,
 * and no per-enterprise settlement split.
 */
const prompt = loadPrompt('scenario-prompts/105-three-enterprise-shared-capacity-farmer.md');

/** The Crew tray panel, where the capacity board lives. */
async function crewPanel(page: Page) {
  await openTray(page, 'Crew');
  return page.getByRole('tabpanel');
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Hands, fleet hours and power are shown as one shared pool across all three enterprises.', async ({
    page,
  }) => {
    await startFarm(page);
    const crew = await crewPanel(page);
    // One capacity board with the whole farm's slots on it.
    await expect(crew.getByText(/crew slots/)).toBeVisible();
    await expect(crew.getByText(/machine slots/)).toBeVisible();
    // It is honest about the parts the observation does not publish.
    await expect(
      crew.getByText(/Crew-hour bar and overhead reserve are not published/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: capacity is a count of slots, not a pool with committed and free hands-hours, fleet-hours and power across three enterprise lanes',
    );
    await expect(crew.getByText(/hands-hours/i)).toBeVisible();
    await expect(crew.getByText(/fleet-hours/i)).toBeVisible();
    await expect(crew.getByText(/power/i).first()).toBeVisible();
  });

  test('A losing work order shows why it lost and when it can resume.', async ({
    page,
  }) => {
    await startFarm(page);
    const crew = await crewPanel(page);
    await expect(crew.getByText(/crew slots/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no contention dialog or arbitration result - the queue only explains its ordering after the fact and never gives a loser a reason or a resume time',
    );
    await expect(crew.getByText(/waiting for hands/i)).toBeVisible();
    await expect(crew.getByText(/resume at \d/i)).toBeVisible();
  });

  test('The shared cooler or generator is debited once per use, visible in the card.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The generator's capacity, fuel and load are shown as one state.
    await expect(office.getByText('Power & backup', { exact: true })).toBeVisible();
    await expect(office.getByText('Reserve at this load')).toBeVisible();
    test.fail(
      true,
      'gap: no shared-asset card tags a cooler or generator use to an enterprise, so a single debit per use is not visible anywhere',
    );
    await expect(office.getByText(/debited once/i)).toBeVisible();
    await expect(office.getByText(/used by/i)).toBeVisible();
  });

  test('Each enterprise settles once and NAV counts every asset bucket once.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'NAV breakdown' }),
    ).toBeVisible();
    await expect(office.getByText('NAV total')).toBeVisible();
    test.fail(
      true,
      'gap: there is no per-enterprise settlement split reconciling each enterprise once against the NAV buckets',
    );
    await expect(office.getByText(/settlement split/i)).toBeVisible();
    await expect(office.getByText(/counts once|no double count/i)).toBeVisible();
  });

  test('Per-enterprise shared cost shows "unavailable" if the engine does not publish a split.', async ({
    page,
  }) => {
    await startFarm(page);
    const crew = await crewPanel(page);
    // The desk already labels what it cannot publish instead of guessing.
    await expect(
      crew.getByText(/Crew-hour bar and overhead reserve are not published/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no settlement split table exists, so a shared cost is never shown as one farm-level line labelled "not split per enterprise"',
    );
    await expect(
      crew.getByText(/not split per enterprise|unavailable/i).first(),
    ).toBeVisible();
  });

  test('Retiring an enterprise releases its share and leaves no orphaned orders.', async ({
    page,
  }) => {
    await startFarm(page);
    const crew = await crewPanel(page);
    await expect(crew.getByText(/crew slots/)).toBeVisible();
    test.fail(
      true,
      'gap: enterprises are domains the player never activates or retires from a lane card, so there is no release path and no orphaned-order check',
    );
    await expect(
      crew.getByRole('button', { name: /Retire/i }).first(),
    ).toBeVisible();
    await expect(crew.getByText(/orphaned/i)).toBeVisible();
  });

  test('No tool name, JSON or enterprise id on the Capacity board; lanes read "Dairy", "Greenhouse" and "Apiary".', async ({
    page,
  }) => {
    await startFarm(page);
    await crewPanel(page);
    await plainLanguage(page);
    test.fail(
      true,
      'gap: there is no Capacity board with Dairy, Greenhouse and Apiary lanes; work orders carry a raw enterprise badge instead',
    );
    const board = page.getByRole('region', { name: /Capacity board/i });
    await expect(board).toBeVisible();
    await expect(board.getByText('Dairy', { exact: true })).toBeVisible();
    await expect(board.getByText('Greenhouse', { exact: true })).toBeVisible();
    await expect(board.getByText('Apiary', { exact: true })).toBeVisible();
  });

  test("Every number is bounded and unit-labelled: hands-hours, kW, litres and dollars, with tabular figures and the day's totals beside each demand.", async ({
    page,
  }) => {
    await startFarm(page);
    const crew = await crewPanel(page);
    // The slots already carry their unit words.
    await expect(crew.getByText(/crew slots/)).toBeVisible();
    await expect(crew.getByText(/machine slots/)).toBeVisible();
    test.fail(
      true,
      'gap: there are no enterprise demands or day totals to bound and label; no hands-hours, kW or litre strip exists',
    );
    await expect(crew.getByText(/hands-hours/i)).toBeVisible();
    await expect(crew.getByText(/litres/i)).toBeVisible();
  });

  test('The deal is visible before commitment: the contention preview names the winner, the wait and the risk before a priority changes.', async ({
    page,
  }) => {
    await startFarm(page);
    const crew = await crewPanel(page);
    await expect(crew.getByText(/crew slots/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no contention preview and no priority control, so the winner, the wait and the risk are never shown before a change',
    );
    await expect(crew.getByText(/winner/i)).toBeVisible();
    await expect(crew.getByText(/risk/i).first()).toBeVisible();
  });

  test('Arbitration ends in an in-dialog result with the shared debit once, and a per-enterprise cost shows "unavailable" rather than a guess.', async ({
    page,
  }) => {
    await startFarm(page);
    const crew = await crewPanel(page);
    await expect(crew.getByText(/active \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: arbitration has no in-dialog result, no shared debit and no per-enterprise cost line to mark unavailable',
    );
    await expect(crew.getByText(/orders run|arbitration result/i)).toBeVisible();
    await expect(crew.getByText(/unavailable/i)).toBeVisible();
  });

  test("360 px has no horizontal overflow and axe is clean; a test names the loser's resume path.", async ({
    page,
  }) => {
    await startFarm(page);
    await crewPanel(page);
    await noOverflow360(page);
    test.fail(
      true,
      'gap: the Capacity board does not exist and the Crew tray has not been shown axe-clean, so the loser resume path cannot be named',
    );
    await axeClean(page);
    await expect(page.getByText(/resume/i).first()).toBeVisible();
  });
});
