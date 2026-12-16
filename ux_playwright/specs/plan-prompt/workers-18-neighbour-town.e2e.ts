import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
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
 * Neighbour town (Milltown) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Neighbours directory card for Milltown,
 * the Donate to town action, the town events feed and the standing history.
 *
 * Analysis (Partially supported): Milltown is a real donation counterparty
 * with standing, a daily intake cap, a donation history and a town board with
 * events and rumours; but there is no Milltown card, no donation dialog that
 * names the destination or checks its reach, no non-cash preview, and the
 * town's events are not connected to the town's relationship.
 *
 * Results (prompt_results/entity-readiness/workers/neighbour-farmer):
 * partially functional; findings 0 high, 2 medium, 4 low; NF-03 leaves the
 * neighbour unclassified as a counterparty, NF-04 refuses no trade on standing,
 * and NF-05 makes a farm neighbour ineligible for donations while the town
 * stays eligible.
 */
const prompt = loadPrompt('plan-prompt/workers-18-neighbour-town.md');

/** Open the Farm office on one desk and return the dialog. */
async function desk(page: Page, tab: string): Promise<Locator> {
  await openOffice(page, tab);
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can donate to Milltown and see that produce gifts earn no cash.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    await expect(office.getByText('Milltown').first()).toBeVisible();
    test.fail(
      true,
      'gap: the donation form is generic - nothing says a produce gift is non-cash, and there is no Milltown card or Donate to town action',
    );
    await expect(office.getByText(/No cash for produce gifts/i)).toBeVisible();
  });

  test('The distance limit is checked and explained before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    await expect(office.getByText('Milltown').first()).toBeVisible();
    // Engine authority (stage 1): the published rules carry the town's
    // distance and the 5 km reach the dialog never shows.
    const { sessionId } = await createSession(page.request);
    try {
      const turn = await submitTurn(page.request, sessionId, [
        { name: 'get_community', args: {} },
      ]);
      expect(turn.ok).toBe(true);
      const details = turn.results[0]?.details as
        | {
            donationRules?: { townMaxDistanceKm?: number };
            neighbours?: readonly {
              name?: string;
              kind?: string;
              distanceKm?: number;
              bearing?: string;
            }[];
          }
        | undefined;
      expect(details?.donationRules?.townMaxDistanceKm).toBe(5);
      const town = details?.neighbours?.find((entry) =>
        entry.name?.includes('Milltown'),
      );
      expect(town?.kind).toBe('town');
      expect(town?.distanceKm).toBe(2.5);
      expect(town?.bearing).toBe('south');
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the reach check is invisible until refusal - the dialog never shows Milltown 2.5 km within the 5 km reach, and the refusal sentence does not mention distance',
    );
    await expect(
      office.getByText(/Within town reach|out of the town.s range/i).first(),
    ).toBeVisible();
  });

  test('Standing changes are visible and persist.', async ({ page }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    // Standing and its causes are published, though not as a timeline.
    await expect(
      office.getByRole('heading', { name: 'Standing causes' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the standing strip lists a current band and a flat causes list, with no donation timeline that persists the changes; NF-04 keeps standing a bounded +/-5% price band with no hostile refusal',
    );
    await expect(
      office.getByRole('region', { name: /standing history/i }),
    ).toBeVisible();
  });

  test('A town donation is clearly distinct from a food-bank donation and from a sale.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    // Each record already carries its own relation sentence.
    await expect(office.getByText(/Town and local community/i)).toBeVisible();
    await expect(office.getByText(/Food bank: accepts donations/i)).toBeVisible();
    test.fail(
      true,
      'gap: destinations are only free-text record descriptions - there is no donation flow that names the town, the food bank and a sale side by side; NF-05 confirms the outlets are food bank and town only, never a sale',
    );
    await expect(
      office.getByRole('heading', { name: /Donate to Milltown/i }),
    ).toBeVisible();
  });

  test('Rejected donations leave inventory unchanged.', async ({ page }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    await expect(office.getByRole('heading', { name: 'Inventory' })).toBeVisible();
    // Engine authority (NF-05): a donation to a farm neighbour is refused
    // before any cash move; only food bank and town are outlets.
    const { sessionId } = await createSession(page.request);
    try {
      const before = await sessionDetail(page.request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const refused = await submitTurn(page.request, sessionId, [
        {
          name: 'donate',
          args: {
            neighbourId: 'neighbour-hansen',
            amountCents: 100,
            actingAs: 'owner',
          },
        },
      ]);
      expect(refused.ok, 'a farm neighbour is not a donation outlet').toBe(false);
      expect(refused.code).toBe('INVALID_COUNTERPARTY');
      const after = await sessionDetail(page.request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a refused donation posts nothing',
      ).toBe(cashBefore);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: no donation can be attempted from the UI, so no rejection or inventory guarantee is exercised or shown',
    );
    await expect(office.getByText(/lot kept|inventory unchanged/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or town id appears on the town card; it reads "Milltown, town".', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    await expect(office.getByText('Milltown').first()).toBeVisible();
    await plainLanguage(page);
    test.fail(
      true,
      'gap: records print the raw id in mono and the kind separately - there is no Milltown card reading "Milltown, town"',
    );
    await expect(office.getByText('Milltown, town').first()).toBeVisible();
  });

  test('Quantity and cash amounts are bounded and unit-labelled, and the distance check re-runs whenever the destination changes.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    await expect(office.getByText('Relationship board')).toBeVisible();
    test.fail(
      true,
      'gap: no donation quantity or cash amount fields exist, and no destination picker re-runs a distance check',
    );
    await expect(office.getByLabel(/quantity/i).first()).toBeVisible();
  });

  test('The donation dialog restates destination, distance result, standing gain and "No cash for produce gifts" before confirm, and ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    await expect(office.getByText('Milltown').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no donation dialog, no preview with destination, distance or standing gain, and no in-dialog donation receipt',
    );
    await expect(
      office.getByRole('region', { name: /donation receipt/i }),
    ).toBeVisible();
  });

  test('A cash gift and a produce gift are never summed into one line.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Money');
    await expect(
      office.getByRole('heading', { name: 'NAV breakdown' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no cash-gift or produce-gift lines exist - the donation form has one generic shape and the receipt sums cents lines only',
    );
    await expect(office.getByText(/cash gift/i).first()).toBeVisible();
    await expect(office.getByText(/produce gift/i).first()).toBeVisible();
  });

  test('At 360 px the card and dialog do not overflow horizontally, axe is clean of serious/critical violations, and a test names the out-of-range block.', async ({
    page,
  }) => {
    await startFarm(page);
    await desk(page, 'Neighbours');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no town donation dialog or out-of-range block to exercise - an out-of-range donation maps to the generic INVALID_COUNTERPARTY sentence',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/too far for this delivery/i)).toBeVisible();
  });
});
