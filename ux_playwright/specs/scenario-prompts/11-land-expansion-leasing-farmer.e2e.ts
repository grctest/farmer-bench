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
 * Land-and-capital expansion farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Land desk with a parcel map, a lease
 * board, the auction sheet, the water card and the expansion ledger; the
 * Finance desk for credit and covenants; the Workforce panel for machinery and
 * contractor capacity.
 *
 * Analysis (Partially supported): the Land desk already has a parcel board,
 * lease files, an auction table and a guided renewal wizard, and Finance
 * covers credit, collateral, covenants and NAV buckets, but there is no parcel
 * map, no lease structure board, no expansion ledger, no acquisition deal
 * sheet with NAV effect, and the water and machinery consequences of new
 * acres are not joined to the land decision.
 *
 * Results (prompt_results/agent-readiness-v6/land-expansion-leasing-farmer):
 * overall Partially functional; findings 0 critical, 0 high, 1 medium, 1 low
 * (LAND-01, LAND-02); credit, land purchase/auction, every lease structure,
 * water rights, drainage, infrastructure, machinery and automation have live
 * handlers and Night settlement, while rent renegotiation is registered twice
 * (LAND-01) and is self-approved with a caller-shaped accepted rent (LAND-02).
 */
const prompt = loadPrompt('scenario-prompts/11-land-expansion-leasing-farmer.md');

/** The farm office dialog opened on a desk tab. */
async function officeOn(page: Page, tab: string): Promise<Locator> {
  await openOffice(page, tab);
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A lease row shows structure, rent or share basis, next installment and notice window with days remaining.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Land');
    await expect(office.getByText('Lease files', { exact: true })).toBeVisible();
    // The row already carries the money, the term end and the notice days.
    await expect(office.getByText(/\$[\d,.]+\s*rent/).first()).toBeVisible();
    await expect(office.getByText(/Term end d\d+/).first()).toBeVisible();
    await expect(office.getByText(/Notice \d+d/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the row flattens tenure to id, acres, rent, term and notice - lease structure (fixed/flex/crop-share/grazing), next installment day and a notice-window countdown are never read (land-plan.ts:171-204); LAND-01 registers rent renegotiation twice and LAND-02 lets the agent request the floor and accept it itself, yielding the maximum 10% cut',
    );
    await expect(office.getByText(/estimate until settlement/i)).toBeVisible();
    await expect(office.getByText(/next installment/i)).toBeVisible();
  });

  test('An auction preview shows reserve context, competitor bids, fees and closing costs before a bid is confirmed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Land');
    await expect(office.getByText('Land auctions', { exact: true })).toBeVisible();
    // The table shows opening bid and reserve, or says there are no lots.
    await expect(
      office.getByText(/Opening bid|No land auction lots reported/).first(),
    ).toBeVisible();
    // Engine authority (stage 3): the auction readout publishes each lot's
    // opening bid, closing day and the deterministic neighbour bids.
    const { sessionId } = await createSession(page.request, { seed: '42' });
    try {
      const read = await submitTurn(page.request, sessionId, [
        { name: 'get_land_auctions' },
      ]);
      expect(read.ok, `the auction readout should answer: ${read.code}`).toBe(
        true,
      );
      const lots =
        (
          read.results[0]?.details as {
            landAuctions?: {
              lots?: readonly {
                openingBidCents: number;
                closesDay: number;
                neighbourBidCount: number;
              }[];
            };
          }
        ).landAuctions?.lots ?? [];
      expect(lots.length, 'the auction sheet has catalog lots').toBeGreaterThan(
        0,
      );
      for (const lot of lots) {
        expect(lot.openingBidCents, 'every lot has an opening bid').toBeGreaterThan(0);
        expect(lot.closesDay, 'every lot has a closing window').toBeGreaterThanOrEqual(0);
        expect(
          lot.neighbourBidCount,
          'competitor bids are counted per lot',
        ).toBeGreaterThanOrEqual(0);
      }
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the auction sheet is a table of opening bid and reserve only - current bid, competitor bids, fees, closing costs and the closing window are absent before a bid is confirmed',
    );
    await expect(office.getByText(/closing costs/i)).toBeVisible();
    await expect(office.getByText(/competitor/i).first()).toBeVisible();
  });

  test('Acquired or leased acres materialize as plantable fields with visible ids, and no parcel is listed twice.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Land');
    const parcels = office
      .locator('table')
      .filter({ has: office.getByRole('columnheader', { name: 'Tenure' }) });
    await expect(parcels).toBeVisible();
    await expect(parcels.locator('tbody tr').first()).toBeVisible();
    const ids = await parcels.locator('tbody th[scope="row"] button').allInnerTexts();
    expect(ids.length, 'at least the starting lease parcel').toBeGreaterThan(0);
    expect(new Set(ids).size, 'no parcel is listed twice').toBe(ids.length);
    test.fail(
      true,
      'gap: the parcel drawer joins no fields, ids, water rights or improvements - the table row is all the player sees of a parcel',
    );
    await expect(office.getByText(/Linked fields/i)).toBeVisible();
  });

  test('A liened parcel cannot be sold from the UI, and the block names the loan and the release action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Land');
    await expect(office.getByText('Parcels', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: the parcel table has no lien marker and the sale refusal is the first time a lien would be named - there is no "First Ag - loan L-12: release the lien first" block',
    );
    await expect(office.getByText(/First Ag - loan L-\d+/)).toBeVisible();
    await expect(office.getByText(/release the lien/i)).toBeVisible();
  });

  test('Water rights show source, volume left and curtailment, and a curtailed right blocks irrigation with a reason.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Water & Energy');
    await expect(office.getByText('Water rights', { exact: true }).first()).toBeVisible();
    await expect(
      office.getByText(/curtailed|No water-right records reported/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a curtailed right is a water-desk line only - the parcel and lease it affects never link to it, and no irrigation block names the curtailment order',
    );
    await expect(office.getByText(/blocks irrigation|cannot irrigate/i)).toBeVisible();
  });

  test('A burst pipe or failed infrastructure asset is visible with repair cost and the fields it blocks.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Water & Energy');
    await expect(
      office.getByText('Infrastructure watch', { exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the infrastructure watch lists assets and condition but has no burst-pipe alert with a repair cost and the fields it blocks (the opening bin and silo are healthy, and the join is not published)',
    );
    await expect(office.getByText(/repair cost/i).first()).toBeVisible();
    await expect(office.getByText(/fields affected|blocks? .*field/i)).toBeVisible();
  });

  test('Rent, interest, property tax and lease installments appear once on the payable wall and match the ledger.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Land');
    await expect(
      office.getByText('Lease obligations', { exact: true }).first(),
    ).toBeVisible();
    await expect(
      office.getByText(/No land deadlines reported|day \d+/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: obligations are a mixed deadline list per lease, not one payable wall: rent, interest, property tax and installments are not gathered once and reconciled to the ledger',
    );
    await expect(office.getByText(/payable wall/i)).toBeVisible();
  });

  test('NAV after an acquisition separates land, machinery, water, automation, cash and debt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Money');
    // NAV is published with its buckets in one panel.
    await expect(
      office.getByRole('region', { name: 'NAV breakdown' }),
    ).toBeVisible();
    await expect(office.getByText('NAV total')).toBeVisible();
    test.fail(
      true,
      'gap: the NAV buckets render on the Finance desk only - no acquisition receipt keeps the NAV split beside the deal it came from',
    );
    await expect(office.getByText(/NAV after/i)).toBeVisible();
  });

  test('No tool name, JSON or internal loan id on the Land desk; a lien reads "First Ag - loan L-12".', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Land');
    await plainLanguage(page);
    await expect(office.getByText('Parcels', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no lien is ever named in words on the Land desk - the loan id and lender only appear (if at all) on the Finance desk as raw ids',
    );
    await expect(office.getByText(/First Ag - loan L-\d+/)).toBeVisible();
  });

  test('Every number is bounded and unit-labelled: bid within cash plus headroom, acres, $/acre, mm, kWh and %, with term and installment defaults.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Land');
    // The parcel table already publishes acres and rent per acre as columns.
    await expect(
      office.getByRole('columnheader', { name: 'Acres' }),
    ).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Rent / acre' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no bid control bounded by cash plus headroom and no term or installment default anywhere in the Land forms',
    );
    await expect(
      office.getByRole('spinbutton', { name: /bid/i }),
    ).toHaveAttribute('max', /\d+/);
  });

  test('The deal is visible before commitment: price or rent, fees, closing costs, cash and debt effect, and the deadline it lands against.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Land');
    // The guided renewal wizard is the one real lease decision flow.
    await office.getByRole('button', { name: 'Guided renewal' }).click();
    await expect(office.getByText('Lease renewal', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: the renewal wizard shows term only - no price or rent, fees, closing costs, cash before -> after, debt change or the deadline the deal lands against',
    );
    await expect(office.getByText(/closing costs/i)).toBeVisible();
    await expect(office.getByText(/cash .*after/i)).toBeVisible();
  });

  test('The acquisition ends in an in-dialog receipt with the NAV buckets separated, and a flex rent is marked estimate until settled.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Money');
    await expect(
      office.getByRole('region', { name: 'NAV breakdown' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the acquisition receipt is the generic action receipt - it carries no NAV buckets and no flex-rent estimate label',
    );
    await expect(office.getByText(/estimate until settlement/i)).toBeVisible();
  });

  test('360 px has no horizontal overflow and axe is clean; a test names the notice-window countdown and the lien block.', async ({
    page,
  }) => {
    await startFarm(page);
    await officeOn(page, 'Land');
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no notice-window countdown and no lien block to name; only a flat "Notice Nd" badge exists, and the Land desk has not been shown axe-clean',
    );
    await axeClean(page, { dialog: true });
    await expect(page.getByText(/notice window/i)).toBeVisible();
    await expect(page.getByText(/lien/i).first()).toBeVisible();
  });
});
