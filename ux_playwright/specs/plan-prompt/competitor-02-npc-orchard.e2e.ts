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
 * Neighbour Orchard (NPC competitor) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Neighbours card on the market screen; a
 * basis-change note when the player opens a sale ("Regional supply from
 * Orchard moved the basis").
 *
 * Analysis (Partially supported): the Neighbours desk already publishes an
 * unofficial relative-NAV table, a per-buyer basis panel with honest "not
 * published" fallbacks, shared-capacity drawers with the farm's booked units
 * and share, and tight-week tips, and the arena is seeded and deterministic;
 * but no surface attributes a basis move to Orchard, there is no basis history
 * or supply marker, broker capacity is explicitly unmodelled, and the sale
 * preview and receipt never break out the basis component.
 *
 * Results (prompt_results/entity-readiness/competitor/npc-orchard): partially
 * functional; findings 3 high, 2 medium, 3 low - NO-01 NPC contractor capacity
 * is display-only, NO-02 shared-market clearing is display-only, NO-03 the
 * shared elevator is saturated (removing Orchard changes nothing), NO-04 NPC
 * NAV has no downside path, NO-05 two arena models; NO-06 no refusal on the
 * read-only tool, NO-07 starting_parcel_ids unused, NO-08 a cancelled delivery
 * leaves farmBookedUnits. */
const prompt = loadPrompt('plan-prompt/competitor-02-npc-orchard.md');

async function openNeighbours(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Neighbours');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("A student can see that a neighbour's supply affects the basis and broker capacity.", async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    await expect(office.getByText('Basis panel')).toBeVisible();
    await expect(
      office.getByText(/Attribution not reported: neighbours supply the shared arena in aggregate/),
    ).toBeVisible();
    await expect(
      office.getByText(/Broker capacity is not modelled in this run/),
    ).toBeVisible();
    // Engine authority (stage 1, fully functional): the catalog row is Orchard Ridge,
    // 180 acres, 20% contractor capacity and 1000 elevator bu/day.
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
        (candidate) => candidate.id === 'npc-orchard',
      );
      expect(row?.name).toBe('Orchard Ridge');
      expect(row?.acres).toBe(180);
      expect(row?.contractorCapacityPct).toBe(20);
      expect(
        details?.bookedUnitsByOwner?.find(
          (owner) => owner.ownerId === 'npc-orchard',
        )?.bookedUnits,
        'Orchard Ridge books 1000 bu of the shared elevator',
      ).toBe(1000);
      expect(details?.elevatorCapacityUnits).toBe(7 * 5000);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the basis panel attributes supply only to the shared arena in aggregate (BASIS_ATTRIBUTION_NOTE), so Orchard\'s supply is never attributed to basis, and broker capacity is explicitly not modelled (competitor-plan.ts:280-293); results NO-01/NO-02/NO-03: the NPC contractor share and market clearing are readouts and the shared elevator is saturated every day',
    );
    await expect(office.getByText(/Regional supply from Orchard/)).toBeVisible();
  });

  test('Basis changes are attributed in plain language with a history view.', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    await expect(office.getByText('Basis panel')).toBeVisible();
    test.fail(
      true,
      'gap: there is no basis history view and no plain-language supply attribution - BasisRow exposes only buyer, cents and status, with no day or direction, and the desk has no chart or supply markers',
    );
    await expect(office.getByText(/Basis history/)).toBeVisible();
  });

  test('The sale preview and confirmation show the basis actually received.', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    await expect(office.getByText('Basis panel')).toBeVisible();
    test.fail(
      true,
      'gap: no sale preview or confirmation is rendered with a realised basis line - the estimate covers base, grade, standing, moisture, dockage, haircut and net (sale-estimate.ts:44-120), never basis',
    );
    await expect(office.getByText(/realised price/i)).toBeVisible();
  });

  test('Relative NAV is labelled unofficial and excluded from the score.', async ({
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

  test('Capacity shortages name an alternative.', async ({ page }) => {
    const office = await openNeighbours(page);
    await expect(
      office.getByText(/Book early or try another outlet\./).first(),
    ).toBeVisible();
  });

  test('No hidden neighbour state is leaked and the arena is deterministic per seed.', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    await expect(
      office.getByText(/NPC bookings are seeded and deterministic for this run/),
    ).toBeVisible();
    await expect(office.getByText('Neighbour standings (unofficial)')).toBeVisible();
  });

  test('An absent arena is shown honestly.', async ({ page }) => {
    const office = await openNeighbours(page);
    await expect(
      office.getByText(/Attribution not reported: neighbours supply the shared arena in aggregate/),
    ).toBeVisible();
    await expect(office.getByText(/Regional supply from Orchard/)).toHaveCount(0);
  });

  test('Commodity, quantity, broker and storage are chosen from existing farm pickers; the basis is read-only with its unit.', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    await expect(office.getByText('Basis panel')).toBeVisible();
    test.fail(
      true,
      'gap: no sale-or-store form exists here, and the basis table prints cents as dollars without a per-bushel unit (neighbours-desk.tsx:51-57)',
    );
    await expect(office.getByText(/¢\/bu/)).toBeVisible();
  });

  test('Settled sales end in a receipt that itemises base, basis and realised price; storage ends in a receipt naming the bin and bushels.', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    await expect(office.getByText('Basis panel')).toBeVisible();
    test.fail(
      true,
      'gap: no settlement or storage receipt is rendered with base, basis, realised price, bin or bushels - a Basis row appears only when the ticket already publishes one',
    );
    await expect(office.getByText(/bushels stored/i)).toBeVisible();
  });

  test('An unavailable basis shows "not published", never 0, and the final price is withheld.', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    await expect(office.getByText('Basis panel')).toBeVisible();
    test.fail(
      true,
      'gap: with no basis records the panel only says "No basis quotes reported."; the per-buyer "not published" cell and withheld final price cannot be seen - a missing basis is never rendered as its own state',
    );
    await expect(office.getByText('Basis not published')).toBeVisible();
  });

  test('A basis that moved after preview requires an explicit re-confirm, with Escape cancelling and the old price still visible.', async ({
    page,
  }) => {
    const office = await openNeighbours(page);
    await expect(office.getByText('Basis panel')).toBeVisible();
    test.fail(
      true,
      'gap: there is no sale confirmation step and no stale-basis state anywhere, so no moved-basis re-confirm, Escape-cancel or old-price comparison exists',
    );
    await expect(office.getByText(/old price/i)).toBeVisible();
  });

  test('At 360 px the basis table and sale preview do not overflow, and axe is clean with the sale confirmation open.', async ({
    page,
  }) => {
    await openNeighbours(page);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
