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
 * NPC-competitor benchmark farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Neighbour board on the farmstead map with
 * competitor cards, a shared-capacity strip, a rank card labelled "relative,
 * unofficial", and a route-around suggestion; contention chips on elevator and
 * contractor forms; journal lines when a slot is taken.
 *
 * Analysis (Partially supported): the Neighbours desk already publishes an
 * unofficial NAV table, pooled elevator capacity with NPC owner shares and
 * tight-week prose, but nothing says the competitors are scripted, there is no
 * rank, no contention on a booking form and no route-around, and the arena
 * summary `get_competitors` already computes never reaches a Guided surface.
 *
 * Results (prompt_results/agent-readiness-v6/npc-competitor-benchmark-farmer):
 * overall Partially functional; findings 0 critical, 1 high, 0 medium, 1 low
 * (NPC-01, NPC-02); the arena opens from catalog state, advances once per day,
 * books shared elevator slots that really gate deliveries and reports relative
 * rank without touching the official score, while contractor contention is
 * only published (NPC-01) and buyer offers ignore NPC occupancy the booking
 * gate enforces (NPC-02).
 */
const prompt = loadPrompt('scenario-prompts/109-npc-competitor-benchmark-farmer.md');

/** The farm office dialog opened on the Neighbours desk. */
async function neighboursDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Neighbours');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Competitors are labelled scripted and expose no private farm state.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await neighboursDesk(page);
    await expect(
      office.getByText('Neighbour standings (unofficial)', { exact: true }),
    ).toBeVisible();
    // Only published figures are tabled: NAV, standing, band - no private state.
    await expect(office.getByRole('table').first()).toBeVisible();
    test.fail(
      true,
      'gap: every competitor row reads like an ordinary neighbour - there is no "scripted" label and no provenance on the row',
    );
    await expect(office.getByText(/scripted/i).first()).toBeVisible();
  });

  test('Relative rank is labelled unofficial and is absent from the official board.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await neighboursDesk(page);
    // The unofficial separation is already stated in words.
    await expect(
      office.getByText(
        'Relative NAV is context only, never part of the official score.',
      ),
    ).toBeVisible();
    // Engine authority (stage 5): the rank is an ordinal over published NAV,
    // one row per competitor plus the farm, and it replays deterministically.
    const { sessionId } = await createSession(page.request, { seed: '42' });
    try {
      const read = await submitTurn(page.request, sessionId, [
        { name: 'get_competitors' },
      ]);
      expect(read.ok, `the arena readout should answer: ${read.code}`).toBe(
        true,
      );
      const details = read.results[0]?.details ?? {};
      const rows = (details['relativeNavRows'] ?? []) as readonly {
        id: string;
        rank: number;
        navCents: number;
        isFarm?: boolean;
      }[];
      const competitors = (details['competitors'] ?? []) as readonly unknown[];
      const farm = rows.find((row) => row.isFarm);
      expect(farm, 'the farm is ranked beside the arena').toBeDefined();
      expect(
        rows.length,
        'every competitor gets one rank row',
      ).toBe(competitors.length + 1);
      expect(farm?.rank ?? 0, 'rank is an ordinal').toBeGreaterThanOrEqual(1);
      expect(farm?.rank ?? 0).toBeLessThanOrEqual(rows.length);
      const again = await submitTurn(page.request, sessionId, [
        { name: 'get_competitors' },
      ]);
      expect(
        JSON.stringify(again.results[0]?.details?.['relativeNavRows']),
        'the same state ranks the same way under replay',
      ).toBe(JSON.stringify(details['relativeNavRows']));
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: there is no relative rank ordinal, no field size and no basis or as-of date - the table only shows "vs my NAV"',
    );
    await expect(
      office.getByText(/relative rank, not an official score/i),
    ).toBeVisible();
  });

  test('A contended slot shows who holds it and a documented alternative.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await neighboursDesk(page);
    await expect(office.getByText('Shared capacity', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: tight-week tips end in prose ("Book early or try another outlet") - no row names the NPC holder of a slot with a next opening, and no alternative is prefilled',
    );
    await expect(office.getByText(/next free/i).first()).toBeVisible();
    await expect(
      office.getByRole('button', { name: /alternatives/i }).first(),
    ).toBeVisible();
  });

  test('Arena state is deterministic under replay and resets for a new season.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await neighboursDesk(page);
    await expect(
      office.getByText('Neighbour standings (unofficial)', { exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the arena is not explained - the desk never says the season opens a fresh arena or that competitors reset, and no arena summary is published to a Guided surface',
    );
    await expect(office.getByText(/new season|next season/i)).toBeVisible();
  });

  test('If contractor contention is published but not applied, the UI says so instead of implying a wait.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await neighboursDesk(page);
    await expect(office.getByText('Shared capacity', { exact: true }).first()).toBeVisible();
    // Engine authority (stage 3): the contractor share is computed and
    // published - but NPC-01 shows the booking path never consumes it.
    const { sessionId } = await createSession(page.request, { seed: '42' });
    try {
      const read = await submitTurn(page.request, sessionId, [
        { name: 'get_competitors' },
      ]);
      expect(read.ok, `the arena readout should answer: ${read.code}`).toBe(
        true,
      );
      const shared = (read.results[0]?.details?.['sharedCapacity'] ?? {}) as {
        farmContractorSharePct?: number;
      };
      expect(
        typeof shared.farmContractorSharePct,
        'the farm contractor share is a published number',
      ).toBe('number');
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: no chip or note marks NPC contractor contention as advisory - the broker gap is only a footnote and npcContractorCapacityPct is read by no component (NPC-01: shareArenaCapacity has no caller in the booking path)',
    );
    await expect(office.getByText(/advisory/i).first()).toBeVisible();
  });

  test('No tool name, JSON or competitor id on the arena; competitors are named with a "scripted" label.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await neighboursDesk(page);
    await plainLanguage(page);
    test.fail(
      true,
      'gap: there is no arena card, and competitor rows are not named with a "scripted" label - the table falls back to raw record ids where no label exists',
    );
    await expect(office.getByText(/scripted/i).first()).toBeVisible();
  });

  test('Every number is bounded and unit-labelled: load within truck and stored bushels, slots, hours and dollars, with tabular figures.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await neighboursDesk(page);
    // Dollars are printed as money in tabular figures on the standings table.
    await expect(office.getByText(/\$\d/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no booking form with a load bounded by truck and stored bushels, and no slots/hours strip with units - only NAV dollars exist',
    );
    await expect(office.getByText(/bushels?/i).first()).toBeVisible();
    await expect(office.getByText(/\bhours?\b/i).first()).toBeVisible();
  });

  test('The deal is visible before commitment: slots left, holders, wait, cost and alternatives before booking.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await neighboursDesk(page);
    await expect(office.getByText('Shared capacity', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no booking preview names slots left, holders, wait, cost and alternatives together - the elevator queue is only a table and the contractor wizard shows a bare remaining-capacity percent',
    );
    await expect(office.getByText(/slots left/i)).toBeVisible();
    await expect(office.getByText(/wait/i).first()).toBeVisible();
  });

  test('The booking ends in-dialog with the slot or queue position and the rank change labelled unofficial.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await neighboursDesk(page);
    await expect(office.getByText('Shared capacity', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no booking receipt keeps the slot or queue position with a rank change labelled unofficial - rank does not exist yet',
    );
    await expect(office.getByText(/queue position/i)).toBeVisible();
    await expect(office.getByText(/relative, unofficial/i)).toBeVisible();
  });

  test('360 px has no horizontal overflow and axe is clean; a test names that the relative rank never enters the official board.', async ({
    page,
  }) => {
    await startFarm(page);
    await neighboursDesk(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no relative rank to keep out of the official board, and the Neighbours desk has not been shown axe-clean',
    );
    await axeClean(page, { dialog: true });
    await expect(page.getByText(/official board/i)).toBeVisible();
  });
});
