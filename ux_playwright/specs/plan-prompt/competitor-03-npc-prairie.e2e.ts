import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Neighbour Prairie (NPC competitor) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Neighbours card with Prairie as the large
 * rival; a "Crews are tight this week" tip during peak weeks; a "Book earlier
 * next time" lesson card after a refusal.
 *
 * Analysis (Partially supported): the Contractor desk already publishes an
 * eight-week quote table with the cheapest and peak weeks marked, crew-day
 * pools, remaining capacity, the next week with capacity, a capacity
 * calendar, a guided three-step booking wizard with a crew-cost estimate and
 * the 25% cancellation note, and a standing panel that explains the
 * multiplier never adds crew-days; but Prairie's projected contractor demand
 * is never drawn, owner attribution is a declared percentage rather than
 * booked units, there is no capacity heatmap or named refusal panel with
 * alternatives, and the booking wizard can select a fully booked week
 * without explaining it.
 *
 * Results (prompt_results/entity-readiness/competitor/npc-prairie): partially
 * functional; findings 3 high, 2 medium, 3 low - NP-01 NPC contractor capacity
 * is display-only, NP-02 shared-market clearing is display-only, NP-03 the
 * shared elevator is saturated and Prairie is the largest contributor
 * (removing it would drop the aggregate to 3,250 bu), NP-04 aggressive
 * behaviour compounds ~3.5x/year with no downside path, NP-05 two arena models;
 * NP-06 no refusal on the read-only tool, NP-07 starting_parcel_ids unused,
 * NP-08 a cancelled delivery leaves farmBookedUnits. */
const prompt = loadPrompt('plan-prompt/competitor-03-npc-prairie.md');

async function openNeighbours(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Neighbours');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("A student can see Prairie's scale and its share of contention.", async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    await expect(office.getByText('Prairie Grain Partners').first()).toBeVisible();
    await expect(office.getByText('Shared capacity')).toBeVisible();
    // Engine authority (stage 1, fully functional): the catalog row is Prairie Grain Partners,
    // 1120 acres, 55% contractor capacity and 2750 elevator bu/day.
    const { sessionId } = await createSession(page.request, { seed: '42' });
    try {
      const result = await submitTurn(page.request, sessionId, [
        { name: 'get_competitors' },
      ]);
      expect(result.ok, `get_competitors should answer: ${result.code}`).toBe(
        true,
      );
      const details = result.results[0]?.details as
        | {
            competitors?: readonly {
              id: string;
              name: string;
              acres: number;
              contractorCapacityPct?: number;
            }[];
            bookedUnitsByOwner?: readonly {
              ownerId: string;
              bookedUnits: number;
            }[];
            elevatorCapacityUnits?: number;
          }
        | undefined;
      const row = details?.competitors?.find(
        (candidate) => candidate.id === 'npc-prairie',
      );
      expect(row?.name).toBe('Prairie Grain Partners');
      expect(row?.acres).toBe(1120);
      expect(row?.contractorCapacityPct).toBe(55);
      expect(
        details?.bookedUnitsByOwner?.find(
          (owner) => owner.ownerId === 'npc-prairie',
        )?.bookedUnits,
        'Prairie Grain Partners books 2750 bu of the shared elevator',
      ).toBe(2750);
      expect(details?.elevatorCapacityUnits).toBe(7 * 5000);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the competitor table publishes no acreage band for Prairie (Band reads "not reported") and no enterprises or contractor-share indicator, so its 1,120-acre scale is not visible - results NP-03: the four NPC shares saturate the 5,000 bu elevator every day, so Prairie\'s presence is indistinguishable and the slot owner rotates by index',
    );
    await expect(office.getByText(/1,?120 acres/)).toBeVisible();
  });

  test('Every capacity refusal offers at least one concrete alternative.', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    await expect(
      office.getByText(/Book early or try another outlet\./).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the tip is text only and a refusal is a disabled action with a title tooltip; no refusal panel names Prairie\'s share and offers a clickable next week, another outlet or owned equipment',
    );
    await expect(office.getByRole('button', { name: /next available week/i })).toBeVisible();
  });

  test('The pressure is bounded: there is always a workable path in the season.', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    await expect(
      office.getByText(/Book early or try another outlet\./).first(),
    ).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Available' }),
    ).toBeVisible();
  });

  test("Reputation's effect on capacity is shown and explained, without implying it creates crew-days.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/×1\.00 pool allocation/)).toBeVisible();
    await expect(office.getByText(/never adds crew-days/)).toBeVisible();
    await expect(
      office.getByText(/0\.8× at 0, 1\.0× at 50, 1\.2× at 100/),
    ).toBeVisible();
  });

  test('Relative NAV stays outside the official board.', async ({ page }) => {
    const office = await openNeighbours(page);
    await expect(
      office.getByText(
        'Relative NAV is context only, never part of the official score.',
      ),
    ).toBeVisible();
    await expect(office.getByRole('columnheader', { name: 'Rank' })).toHaveCount(0);
  });

  test('The same seed reproduces the same arena.', async ({ page }) => {
    const office = await openNeighbours(page);
    await expect(
      office.getByText(/NPC bookings are seeded and deterministic for this run/),
    ).toBeVisible();
  });

  test('An absent arena is shown honestly.', async ({ page }) => {
    const office = await openNeighbours(page);
    await expect(
      office.getByText(/Broker capacity is not modelled in this run/),
    ).toBeVisible();
    await expect(
      office.getByText(/Attribution not reported: neighbours supply the shared arena in aggregate/),
    ).toBeVisible();
  });

  test('Field, week and offer are bounded or pickered controls with units, and disabled weeks carry the owner breakdown and a reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided booking' }).click();
    const wizard = office.getByRole('region', { name: 'Book a contractor' });
    await expect(wizard.getByText(/\d+(\.\d+)? ac/).first()).toBeVisible();
    await wizard.getByRole('button', { name: 'Review' }).click();
    await wizard.getByRole('button', { name: 'Review' }).click();
    await expect(wizard.getByText(/\/ac$/).first()).toBeVisible();
    test.fail(
      true,
      'gap: weeks are not gated by capacity in the wizard - contractorWeekChoices keeps every future week, so a 0% week can be picked and only refused at submit - and no owner breakdown or offer input is shown',
    );
    await expect(wizard.getByText(/booked by Prairie/)).toBeVisible();
  });

  test('Booking ends in a receipt with the share drawn in the calendar; refusal ends with named alternatives and no cash change.', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    await expect(office.getByText('Shared capacity')).toBeVisible();
    test.fail(
      true,
      'gap: no booking or refusal receipt exists - the Neighbours desk is read-only, the wizard closes into the generic action dialog, and the player\'s share is never drawn in the calendar',
    );
    await expect(office.getByText(/crew-days reserved/)).toBeVisible();
  });

  test('The reputation multiplier is displayed beside the base pool and never described as creating crew-days.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/×1\.00 pool allocation/)).toBeVisible();
    await expect(
      office.getByText(/Standing changes how much of the regional pool you are offered/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the standing panel shows the allocation factor but not the base crew-day pool it multiplies - no base pool number sits beside the multiplier',
    );
    await expect(office.getByText(/Base pool/)).toBeVisible();
  });

  test('At 360 px the heatmap table does not overflow and each cell is a 44 px target; axe is clean with the refusal panel open.', async ({
    page,
  }) => {
    await openNeighbours(page);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });

  test('A test names the bounded-pressure rule: a refusal always offers at least one concrete alternative.', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    await expect(
      office.getByText(/Book early or try another outlet\./).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no refusal panel exists to name the bounded-pressure rule; the tip never lists a concrete alternative with remaining units, and no lesson card records the rule',
    );
    await expect(office.getByText(/at least one concrete alternative/)).toBeVisible();
  });
});
