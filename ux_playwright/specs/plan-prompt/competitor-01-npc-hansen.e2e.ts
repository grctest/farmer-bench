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
 * Neighbour Hansen (NPC competitor) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Meet your neighbours" card on the farm
 * map or market screen; a tip when an elevator queue or contractor week is
 * tight ("Hansen has booked part of this week").
 *
 * Analysis (Partially supported): the Neighbours desk already renders an
 * unofficial relative-NAV table, shared-capacity drawers with the player's
 * booked units and share, a declared NPC contractor-share breakdown with
 * honest caveats, and tight-week tips, and the arena is seeded and
 * deterministic, but the table has no operation-size or performance band, the
 * slot "rotation holder" is not an attribution of booked units, the projected
 * NPC contractor demand is never drawn, the neighbour rows spread private
 * cash, and the Guided Farm has no "meet your neighbours" card.
 *
 * Results (prompt_results/entity-readiness/competitor/npc-hansen): partially
 * functional; stages 1-2 fully functional, 3-5 partially functional; findings
 * 3 high, 2 medium, 3 low - NH-01 NPC contractor capacity is display-only (the
 * real booking pool never sees it), NH-02 shared-market clearing is display
 * only, NH-03 the shared elevator is saturated every day (four NPC shares sum
 * to 120% of the 5,000 bu band), NH-04 NPC NAV has no downside path, NH-05 two
 * parallel arena models; NH-06 no refusal on the read-only tool, NH-07
 * starting_parcel_ids unused, NH-08 a cancelled delivery leaves farmBookedUnits.
 */
const prompt = loadPrompt('plan-prompt/competitor-01-npc-hansen.md');

async function openNeighbours(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Neighbours');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can see who the neighbours are and what they compete for.', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    await expect(office.getByText('Neighbour standings (unofficial)')).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Neighbour' }),
    ).toBeVisible();
    await expect(office.getByText('Hansen Family Farm').first()).toBeVisible();
    await expect(office.getByText('Shared capacity')).toBeVisible();
    await expect(office.getByText('Tight-week tips')).toBeVisible();
    // Engine authority (stage 1, fully functional): the catalog row is Hansen
    // Family Farm, 640 acres, 35% contractor capacity and 1,750 elevator bu/day.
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
      const hansen = details?.competitors?.find(
        (row) => row.id === 'npc-hansen',
      );
      expect(hansen?.name).toBe('Hansen Family Farm');
      expect(hansen?.acres).toBe(640);
      expect(hansen?.contractorCapacityPct).toBe(35);
      expect(
        details?.bookedUnitsByOwner?.find(
          (owner) => owner.ownerId === 'npc-hansen',
        )?.bookedUnits,
        'Hansen books 1,750 bu of the shared elevator',
      ).toBe(1750);
      expect(details?.elevatorCapacityUnits).toBe(7 * 5000);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the table shows kind, standing, NAV and vs my NAV but no one-line description, operation-size band or enterprise list - NpcCompetitorState has no band and the Band cell falls back to "not reported"',
    );
    await expect(office.getByText(/Mid-size \(\d+-\d+ ac\)/)).toBeVisible();
  });

  test('NPC-held capacity is attributed in the elevator and contractor views.', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    await expect(
      office.getByRole('columnheader', { name: 'Rotation holder' }),
    ).toBeVisible();
    await expect(office.getByText('npc-hansen').first()).toBeVisible();
    await expect(
      office.getByText(/rotation holder is not the owner of every booked unit/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: booked-unit attribution is not real - every shared slot carries the same aggregate bookedUnits and the owner rotates by index (competitor-arena.ts:140-147), so "Rotation holder" is not an attribution of booked units (NH-03), and the NPC contractor share is display-only: hire_contractor books from a pool that never reads state.competitors (NH-01)',
    );
    await expect(
      office.getByRole('img', { name: /You .* Hansen .* Others .* Unbooked/ }),
    ).toBeVisible();
  });

  test('The player can always find an alternative week or outlet from a capacity refusal.', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    await expect(
      office.getByText(/Book early or try another outlet\./).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: tight rows only key on available <= 2 units and the tip is plain text; no "Show alternatives" control lists weeks or outlets that still have capacity',
    );
    await expect(office.getByRole('button', { name: /alternatives/i })).toBeVisible();
  });

  test('Relative NAV is clearly separate from the official score and never mixed into the leaderboard.', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    await expect(
      office.getByText(
        'Relative NAV is context only, never part of the official score.',
      ),
    ).toBeVisible();
    await expect(office.getByRole('columnheader', { name: 'Rank' })).toHaveCount(0);
  });

  test('Published bands are ranges and hidden state is not leaked.', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    await expect(office.getByRole('columnheader', { name: 'Band' })).toBeVisible();
    test.fail(
      true,
      'gap: every Band cell reads "not reported" - NpcCompetitorState has no band and the competitor catalog carries none - and the neighbour rows spread private state (cashCents); no "never sees your farm" note exists either',
    );
    await expect(office.getByText(/\d+\s*[–-]\s*\d+ acres/)).toBeVisible();
    await expect(office.getByText(/never see your farm/i)).toBeVisible();
    // Engine authority: publicCompetitorRows spreads the whole competitor row,
    // so the read tool payload carries cashCents (NH-01 evidence, stage 1).
    const { sessionId } = await createSession(page.request, { seed: '42' });
    try {
      const result = await submitTurn(page.request, sessionId, [
        { name: 'get_competitors' },
      ]);
      const rows = (result.results[0]?.details as {
        competitors?: readonly Record<string, unknown>[];
      })?.competitors;
      const hansen = rows?.find((row) => row['id'] === 'npc-hansen');
      expect(
        hansen,
        'a neighbour row must not carry private cash',
      ).not.toHaveProperty('cashCents');
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('The same seed produces the same neighbour behaviour in a replay.', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    await expect(
      office.getByText(/NPC bookings are seeded and deterministic for this run/),
    ).toBeVisible();
  });

  test("The arena's absence is shown honestly rather than faked.", async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    await expect(
      office.getByText(/Broker capacity is not modelled in this run/),
    ).toBeVisible();
    await expect(
      office.getByText(/Attribution not reported: neighbours supply the shared arena in aggregate/),
    ).toBeVisible();
    await expect(office.getByText('Neighbour standings (unofficial)')).toBeVisible();
  });

  test('Capacity attribution and alternatives are reachable without typing an outlet or NPC id, and weeks are shown with dates.', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    await expect(office.getByRole('columnheader', { name: 'Day' })).toBeVisible();
    test.fail(
      true,
      'gap: capacity weeks are bare day numbers with no date range, and no alternatives control exists - the table reads "Day" as one integer',
    );
    await expect(office.getByText(/\bday \d+\s*[–-]\s*day \d+/i)).toBeVisible();
  });

  test("A confirmed booking ends in a receipt with the player's share and locked cost, and the Neighbours table updates only on arena advance.", async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    await expect(office.getByText('Shared capacity')).toBeVisible();
    test.fail(
      true,
      'gap: the Neighbours desk is read-only - there is no booking flow, receipt with the player share and locked cost, or arena-advance update note; the projected status is hard-coded "locked"',
    );
    await expect(office.getByText(/locked cost/i)).toBeVisible();
  });

  test('A full week is disabled with the owner breakdown and a visible reason, never a bare "busy".', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    await expect(office.getByText(/has 0 left\./).first()).toBeVisible();
    await expect(
      office.getByText(/holds this slot in the rotation/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a fully booked slot is not a disabled week control with an owner breakdown; the reason lives in a plain tip line ("has 0 left"), never on the week row itself',
    );
    await expect(office.getByText(/0 crew-days left/).first()).toBeVisible();
  });

  test('Relative NAV is captioned unofficial, carries no rank number, and never appears on the result card.', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    await expect(
      office.getByText(
        'Relative NAV is context only, never part of the official score.',
      ),
    ).toBeVisible();
    await expect(office.getByRole('columnheader', { name: 'Rank' })).toHaveCount(0);
    await expect(office.getByRole('columnheader', { name: 'Standing' })).toBeVisible();
  });

  test('At 360 px the Neighbours table and capacity detail do not overflow, and axe is clean with the booking dialog open.', async ({
    page,
  }) => {
    await openNeighbours(page);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
