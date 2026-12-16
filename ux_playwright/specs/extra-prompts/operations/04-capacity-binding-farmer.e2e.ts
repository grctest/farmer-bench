import type { Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import {
  openOffice,
  openTray,
  sessionDetail,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Capacity-binding farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Planting desk - a three-step strip
 * (Intent -> Slot -> Seed), a field and machine picker, a live capacity line,
 * and the order card that changes from Queued to Bound to Working. The Capacity
 * board shows free slots per phase.
 *
 * Analysis (Partially supported): the engine already treats an order as a
 * reservation and charges seed only at binding, and the Crew tab publishes a
 * capacity board plus a fairness-aware queue, but the Planting desk has no
 * capacity line, no Intent/Slot/Seed strip, no order card with held versus
 * spent seed, no queue position and no binding receipt.
 *
 * Results (prompt_results/agent-extra-readiness/operations/capacity-binding-farmer):
 * binding is real and seed is not spent early; findings 0 critical, 0 high,
 * 0 medium, 4 low - the queued-order-spends-seed seam is refuted (creation is
 * seed-neutral, a queued order holds place without seed, a bound order deducts
 * exactly once through a persisted order-id guard), but capacity derivation is
 * catalog-aware in some callers and blind in others (FB-04-01), truck-fleet
 * slots are not enforced at activation (FB-04-02), phase window hours disagree
 * with the uniform tick cadence (FB-04-03) and seed settled at binding is not
 * reversed when a bound order is cancelled before work (FB-04-04).
 */
const prompt = loadPrompt('extra-prompts/operations/04-capacity-binding-farmer.md');

/** The Crops desk, where a planting order starts from a crop card. */
async function cropsDesk(page: Page) {
  await openOffice(page, 'Crops');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office).toBeVisible();
  return office;
}

/** The Crew tray's Work orders desk with the Capacity board. */
async function capacityBoard(page: Page) {
  await openTray(page, 'Crew');
  await expect(page.getByText('Work orders').first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Capacity' })).toBeVisible();
  return page
    .locator('[data-slot="card"]')
    .filter({ hasText: 'Work orders' })
    .first();
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Creating an order never spends seed; the barn count is unchanged until binding.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    // Seed inventory and a planting entry point are both published today.
    await expect(office.getByText('Seed lots & population')).toBeVisible();
    await expect(
      office.getByRole('button', { name: /^Plant / }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no Planting desk with an intent step, so no surface represents "ordered but not planted"; the generic plant action dialog shows no held-versus-spent seed state or barn count',
    );
    await expect(page.getByText(/Seed in the barn/)).toBeVisible();
  });

  test('An active order is bound to a real scheduler slot, and the capacity shown matches what can bind.', async ({
    page,
  }) => {
    await startFarm(page);
    const board = await capacityBoard(page);
    // The board reads the engine's slot totals and current load.
    await expect(board.getByText(/\d+ crew slots/)).toBeVisible();
    await expect(board.getByText(/\d+ machine slots/)).toBeVisible();
    await expect(board.getByText(/\d+ serviceable trucks?/)).toBeVisible();
    await expect(board.getByText(/active \d+/)).toBeVisible();
    await expect(board.getByText(/queued \d+/)).toBeVisible();
    await expect(
      board.getByText(/Crew-hour bar and overhead reserve are not published/),
    ).toBeVisible();
    // Results (stage 2): capacity is derived from live state - crew is
    // 1 + employed, and every count is a real non-negative number.
    const sessionId = new URL(page.url()).searchParams.get('session') ?? '';
    const detail = await sessionDetail(page.request, sessionId);
    const capacity = (
      detail.context as unknown as {
        capacity?: {
          active?: number;
          queued?: number;
          paused?: number;
          machineSlots?: number;
          crewSlots?: number;
          serviceableTrucks?: number;
        };
      }
    )?.capacity;
    expect(capacity, 'the served context publishes capacity').toBeDefined();
    expect(
      capacity?.crewSlots ?? 0,
      'capacity always includes the farmer',
    ).toBeGreaterThanOrEqual(1);
    for (const count of [
      capacity?.active,
      capacity?.queued,
      capacity?.paused,
      capacity?.machineSlots,
      capacity?.serviceableTrucks,
    ]) {
      expect(count ?? 0, 'a capacity count is never negative').toBeGreaterThanOrEqual(0);
    }
    test.fail(
      true,
      'gap: the capacity board lists totals only - there is no per-order slot binding and no free-versus-bound split per phase, so the shown capacity cannot be matched to what an order binds (results FB-04-01: catalog-aware and catalog-blind capacity callers disagree; FB-04-02: truck-fleet slots are not enforced at activation; FB-04-03: phase hours disagree with the tick cadence)',
    );
    await expect(board.getByText(/bound to slot/i).first()).toBeVisible();
  });

  test('Binding spends seed exactly once and produces a receipt with the order id.', async ({
    page,
  }) => {
    await startFarm(page);
    await cropsDesk(page);
    test.fail(
      true,
      'gap: there is no binding step in the UI and no seed receipt with an order id; the engine can bind through a work-order call but the player never sees held versus spent (results FB-04-04: seed settled at binding is not reversed when a bound order is cancelled before any work)',
    );
    await expect(
      page.getByText(/Seed spent: \d+ bags? on day \d+/),
    ).toBeVisible();
  });

  test('A queued order keeps its place and can be cancelled without losing seed.', async ({
    page,
  }) => {
    await startFarm(page);
    await capacityBoard(page);
    test.fail(
      true,
      'gap: an order card with a queue position and a cancel verb does not exist; the desk only shows engine status words and aggregate queued counts (results stage 6: a queued order is seed-safe - only bound activation consumes seed)',
    );
    await expect(page.getByText(/queued - no seed spent/i)).toBeVisible();
  });

  test('Field, crop and machine are pickers, and the seed amount is bounded in bags with a default and the barn count beside it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(
      office.getByRole('button', { name: /^Plant / }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no order form exists with field, crop and machine pickers and a bags-of-seed input bounded by the barn count with a default',
    );
    await expect(
      page.getByRole('spinbutton', { name: /bags|seed/i }),
    ).toBeVisible();
  });

  test('The order button states whether it will queue or bind, and the seed consequence, before it is pressed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(
      office.getByRole('button', { name: /^Plant / }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no order button that predicts queue-versus-bind or states the seed consequence; the plant dialog offers no such summary',
    );
    await expect(
      page.getByRole('button', {
        name: /Queue - seed stays in the barn|Place and bind/,
      }),
    ).toBeVisible();
  });

  test('Both outcomes end in a receipt: "queued - no seed spent" with a position, or a one-line binding receipt with the order id.', async ({
    page,
  }) => {
    await startFarm(page);
    await capacityBoard(page);
    test.fail(
      true,
      'gap: neither outcome receipt exists - there is no queue receipt with a position and no binding receipt with an order id',
    );
    await expect(page.getByText(/queued - no seed spent/)).toBeVisible();
  });

  test('At 360 px the Planting desk has no horizontal overflow and the primary button keeps a 44 px target.', async ({
    page,
  }) => {
    await startFarm(page);
    await noOverflow360(page);
    test.fail(
      true,
      'gap: there is no Planting desk, and the dock and HUD buttons are 28-32 px tall, below the 44 px target',
    );
    const short = await page
      .getByRole('main')
      .locator('button:visible')
      .evaluateAll((all) =>
        all
          .map((button) => Math.round(button.getBoundingClientRect().height))
          .filter((height) => height > 0 && height < 44),
      );
    expect(short, 'every visible control is at least 44 px').toEqual([]);
  });

  test('Axe reports no serious or critical violations; the three-step strip is readable as text, not color alone.', async ({
    page,
  }) => {
    await startFarm(page);
    await capacityBoard(page);
    test.fail(
      true,
      'gap: the three-step Intent / Slot / Seed strip does not exist, so neither its text form nor its axe state can be checked',
    );
    await expect(
      page.getByText(/Intent done, Slot waiting, Seed held/),
    ).toBeVisible();
    await axeClean(page);
  });
});
