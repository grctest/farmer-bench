import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Consequence audit: honey bees - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Apiary desk (colony list and hive
 * cards), the mite and queen card, the forage and siting card, the pollination
 * contract card, the honey storage card, the buyer card, and the sale gate.
 *
 * Analysis (Partially supported): the five-tab Apiary desk now reads the
 * colony projection (hives, needs, bloom, forage weather, pollination overlap,
 * siting and drift) and manage_bees reaches every apiary verb, but the desk has
 * no harvest gate, honey card or contract detail, colony ids are the primary
 * labels and typed into the form, and one mega-form is the only action surface.
 *
 * Results (prompt_results/consequences/animals/09-honey-bees): overall
 * Partially functional; gates 1-2 and 5, 7 pass (3, 6 and 10 pass with caveats;
 * 4 partial for colony-to-colony mite spread; 8 partial); findings 2 medium, 4 low -
 * hive resale bypasses honey grade, taint, residue, queen, standing and
 * withdrawal (HB-01), engine and observation use different drift-exposure
 * authorities (HB-02) and siting never rejects a hazardous site (HB-04).
 */
const prompt = loadPrompt('consequences/animals/09-honey-bees.md');

/** The farm office with the Apiary desk open. */
async function apiaryDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Apiary');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Mite load above the threshold drains health and the treatment withdrawal is shown.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await apiaryDesk(page);
    await expect(apiary.getByText('Apiary desk').first()).toBeVisible();
    await expect(apiary.getByText('WITHDRAWALS')).toBeVisible();
    test.fail(
      true,
      'gap: Gate 6 (pass with siting/assignment caveats) - the mite band has no release date: hiveNeeds computes hold days but the harvest action shares the same form with no lockout, and HB-02 gives the engine and the observation different drift authorities',
    );
    await expect(apiary.getByText(/mite/i).first()).toBeVisible();
    await expect(apiary.getByText(/release date/i)).toBeVisible();
  });

  test('A queenless colony declines and the requeen action is discoverable.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await apiaryDesk(page);
    await expect(apiary.getByText(/No hives yet/)).toBeVisible();
    test.fail(
      true,
      'gap: HB-05 - no colony card exists to carry queen status, Requeen is buried in the single manage_bees mega-form instead of on the card, and effectiveHives counts queenless colonies as pollinating hives',
    );
    await expect(apiary.getByText(/queenless/i)).toBeVisible();
    await expect(apiary.getByRole('button', { name: /requeen/i })).toBeVisible();
  });

  test('Dearth and the winter ration are visible before starvation.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await apiaryDesk(page);
    // The desk already publishes the winter and water pressure counts.
    await expect(apiary.getByText('WINTER HIGH RISK')).toBeVisible();
    await expect(apiary.getByText('WATER STRESSED')).toBeVisible();
    test.fail(
      true,
      'gap: HB-03 - the chips count risk but no card shows dearth or the winter ration before starvation; starvation stops costing health once the grace window is exhausted, and spring survivors and the winter-loss year are projected yet unread',
    );
    await expect(apiary.getByText(/winter ration/i)).toBeVisible();
    await expect(apiary.getByText(/dearth/i)).toBeVisible();
  });

  test('A spray event near the apiary raises drift exposure and taints honey.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await apiaryDesk(page);
    await expect(apiary.getByText('Siting', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: HB-02/HB-04 - drift exposure has a basis line but no spray-event card, honey taint risk is not linked to it, and assessHiveSiting never rejects a hazardous site',
    );
    await expect(apiary.getByText(/drift/i).first()).toBeVisible();
    await expect(apiary.getByText(/taint/i).first()).toBeVisible();
  });

  test('Grade C, tainted or oversupplied honey is discounted at every buyer.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await apiaryDesk(page);
    await expect(apiary.getByText(/Honey: 0 kg/)).toBeVisible();
    test.fail(
      true,
      'gap: Gate 8 (partial) - hives run through the generic grain sale wizard with no honey grade, oversupply or taint terms, so no buyer discount can be previewed',
    );
    await expect(apiary.getByText(/grade C/i)).toBeVisible();
    await expect(apiary.getByText(/oversuppl/i)).toBeVisible();
  });

  test('A pollination contract with no delivered colonies settles at the booking fee, not the full fee.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await apiaryDesk(page);
    await expect(apiary.getByText('Pollination', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: Gate 8 (partial) - contracts are listed as id plus label only: no required colonies, deadline, fee or booking-fee-only outcome is shown',
    );
    await expect(apiary.getByText(/booking fee/i)).toBeVisible();
  });

  test('A sold hive settles once and a dead colony id is never reused.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await apiaryDesk(page);
    await expect(apiary.getByText(/Hives: 0/)).toBeVisible();
    test.fail(
      true,
      'gap: HB-01 - there is no hive sale card and no reuse guard to show; hive resale pays raw book value and bypasses grade, taint, residue, queen, standing and withdrawal, and the settlement ticket never explains the colony identity',
    );
    await expect(apiary.getByText(/settles once/i)).toBeVisible();
    await expect(apiary.getByText(/never reused/i)).toBeVisible();
  });

  test('The treatment dialog shows the product, withdrawal and harvest lockout, and harvest is disabled during withdrawal with the release date.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await apiaryDesk(page);
    // The treatment guard entry point is advertised on the desk.
    await expect(
      apiary.getByRole('button', { name: /bee treatment/i }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the treatment picker is a bare "Treat" option in one mega-form, with no product, withdrawal days or harvest lockout; the engine does refuse a second harvest in an apiary day and a harvest during withdrawal (registry-apiary-harvest.ts), so only the UI lockout and date are missing',
    );
    await expect(apiary.getByRole('combobox', { name: /product/i })).toBeVisible();
    await expect(apiary.getByText(/harvest lockout/i)).toBeVisible();
    await expect(apiary.getByRole('button', { name: /harvest/i })).toBeDisabled();
  });

  test('Colony, site and contract fields are pickers; `B-<n>` ids appear only in a technical detail, never as a label.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await apiaryDesk(page);
    await expect(apiary.getByText('Hives', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: the colony is a free-text id field and the hive title is the raw B-<n> colony id; no colony, site or contract picker exists',
    );
    await expect(
      apiary.getByRole('combobox', { name: /colony/i }),
    ).toBeVisible();
  });

  test('The harvest receipt shows supers, kg and grade, and the hive sale settles the colony and its history once.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await apiaryDesk(page);
    await expect(apiary.getByText('Hives: 0')).toBeVisible();
    test.fail(
      true,
      'gap: no honey lot list and no harvest receipt - honey is a colony honeyKg and the sale runs through the generic lot wizard',
    );
    await expect(apiary.getByText(/supers/i)).toBeVisible();
    await expect(apiary.getByText(/kg/i).first()).toBeVisible();
    await expect(apiary.getByText(/grade/i).first()).toBeVisible();
  });

  test('The apiary desk at 360 px has no horizontal overflow and 44 px action targets.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await apiaryDesk(page);
    await noOverflow360(page, { dialog: true });
    // Engine authority: bees are not bought as herd head - the purchase path
    // redirects to the apiary verb instead.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const buy = await submitTurn(page.request, sessionId, [
        { name: 'buy_livestock', args: { species: 'bees', head: 1 } },
      ]);
      expect(buy.ok, 'bees cannot be bought as livestock head').toBe(false);
      expect(
        JSON.stringify(buy),
        'the refusal points at the apiary path',
      ).toMatch(/apiary|establish|bees/i);
    } finally {
      await stopSession(page.request, sessionId);
    }
    const short = await apiary.locator('button:visible').evaluateAll((all) =>
      all
        .map((button) => Math.round(button.getBoundingClientRect().height))
        .filter((height) => height > 0 && height < 44),
    );
    test.fail(
      true,
      'gap: the apiary action buttons are size="sm" at 28 px, below the 44 px treat/harvest target',
    );
    expect(short, 'every visible action target is at least 44 px').toEqual([]);
  });

  test('Axe reports no serious/critical violations with the treatment and contract dialogs open.', async ({
    page,
  }) => {
    await startFarm(page);
    await apiaryDesk(page);
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no treatment dialog and no contract dialog - the only action surface is the manage_bees mega-form',
    );
    await expect(
      page.getByRole('button', { name: /treat mites/i }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: /contract/i }),
    ).toBeVisible();
  });
});
