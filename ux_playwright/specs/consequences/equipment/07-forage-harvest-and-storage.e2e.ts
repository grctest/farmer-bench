import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../../support/probes.ts';

/**
 * Forage harvest and storage - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Equipment desk forage tiles, the forage
 * planner (field, operation, implement), the cut-window strip, the bale
 * moisture card, the forage lot list with grade and storage, the herd feed
 * cover card, and the storage combustion risk card.
 *
 * Analysis (Partially supported): the Equipment desk already has a genuinely
 * good forage planner with a cut-window line, curing windrows,
 * moisture-versus-safe-band gauges and graded lots with heating and combustion
 * badges, but there is no bale deal preview, no moisture verdict that blocks
 * storage, no herd feed-cover card beside it, and no test, move or isolate
 * actions.
 *
 * Results (prompt_results/consequences/equipment/07-forage-harvest-and-storage):
 * overall Partially functional; gates 4 PASS, 5/6/7/8/9/10 PARTIAL, 1/2/3 FAIL
 * for the unreachable cleaning and spill seams; findings 1 high (P7-01 baler
 * settlement reads the tractor), 4 medium, 4 low.
 */
const prompt = loadPrompt('consequences/equipment/07-forage-harvest-and-storage.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A bale above the severe moisture threshold is blocked from storage with the reason and the next action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The windrow card compares moisture with the safe maximum...
    await expect(
      office.getByRole('heading', { name: 'Forage planner' }),
    ).toBeVisible();
    await expect(
      office
        .getByText(/No windrows curing|% · \d+ d curing/)
        .first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the moisture gauge only changes tone against the safe band - no "will heat / blocked from storage" verdict, no storage picker and no next action is shown on the windrow or the lot (report; V6 proves baling refuses severe moisture, and gate 6 emits FORAGE_BALE_BLOCKED with the next storage and enabling tool)',
    );
    await expect(office.getByText(/blocked from storage/i).first()).toBeVisible();
  });

  test('Rain damage is visible on the lot and cannot be restored.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Forage planner' }),
    ).toBeVisible();
    // Rain risk is published on the windrow and the price factor in words.
    await expect(
      office.getByText(/rain risk|rain on the windrow costs/i).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: rain hits are a badge and a multiplier note with no history tab and no statement that the lost grade cannot be re-earned by drying (report; V5 proves rain during curing lowers quality, and gate 3 floors quality at 35)',
    );
    await expect(office.getByText(/cannot be restored/i).first()).toBeVisible();
  });

  test('Feed cover days and the purchased-feed fallback are visible before the herd runs short.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    // Cover days are either published on the herd row or explained as not
    // computed - both are honest, neither is a silent zero.
    await expect(
      office.getByText(/Forage cover|Days of cover/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: cover is buried on the herd page (and often not computed because no daily consumption is published), not beside the forage work, and no purchased-feed fallback is priced (report; V12 detects and covers the shortfall, but P7-03 posts the purchase without a cash check)',
    );
    await expect(office.getByText(/purchased feed/i).first()).toBeVisible();
  });

  test('Combustion risk and co-storage spread are shown per structure with an isolation action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Forage lots exist as a flat list with heating/combustion badges.
    await expect(
      office.getByRole('heading', { name: 'Forage lots' }),
    ).toBeVisible();
    await expect(
      office.getByText(/No baled forage on hand\.|% moisture · Q/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: combustion is a RiskBadge on a flat lot list - no per-structure grouping, no lot ids in words, no isolation action to move a heating lot (report; V8 proves Night combustion removes kg and posts a loss, but P7-04 leaves the cleanup unreachable)',
    );
    await expect(office.getByRole('button', { name: /isolate|move/i }).first()).toBeVisible();
  });

  test('Failed cover termination is recorded and persists into the next season.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: cover termination is not recorded anywhere - the mulch verb opens a generic form - so its weed legacy cannot persist into the next season (report; gate 4 proves an unterminated intercrop persists on the field and raises the weed seedbank engine-side)',
    );
    await expect(office.getByText(/cover termination/i).first()).toBeVisible();
  });

  test('Lot kg, testing, repair and feed reconcile once in the ledger.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('NAV breakdown')).toBeVisible();
    await expect(office.getByText('Year boundary')).toBeVisible();
    test.fail(
      true,
      'gap: the NAV breakdown is bucket totals - no forage-lot, testing, implement-repair or feed lines settle once where the player can read them (report; gate 9 PASS for the live postings, but P7-03 emergency feed can drive cash negative and cleanup cannot settle)',
    );
    await expect(office.getByText(/forage/i).first()).toBeVisible();
  });

  test('No raw lot id, tool name or JSON appears on a player surface; a lot is named by crop, moisture and grade with its id only in a disclosure.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Forage lots' }),
    ).toBeVisible();
    await plainLanguage(page);
    test.fail(
      true,
      'gap: a forage lot leads with its raw mono lot id; crop, moisture and quality are secondary and the id is not confined to a disclosure',
    );
    await expect(office.getByText(/only in a disclosure/i).first()).toBeVisible();
  });

  test('Acres, moisture and storage choices are bounded, unit-labelled and defaulted; a missing figure reads "not published", not 0.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Forage planner' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the forage planner is a row of verb buttons - no acres, moisture or storage input exists to bound, label or default (report; gate 3 bounds curing to 12..90% and the bale quality factor to 0.75..1)',
    );
    await expect(office.getByText(/unit-labelled/i).first()).toBeVisible();
  });

  test('The bale dialog shows the deal (expected bales, moisture against the threshold, fuel, cash before → after) before Confirm and ends in a receipt with "Do another".', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Forage planner' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the bale dialog has no moisture-versus-threshold block, no expected bale count and no in-dialog receipt with "Do another" - it is the generic action form (report; P7-01: settlement reads the tractor, so every bale takes the 6% calibration loss even when the baler is calibrated)',
    );
    await expect(office.getByText(/cash before/i).first()).toBeVisible();
  });

  test('The bale dialog is 360 px overflow-free and axe serious/critical clean, and the moisture verdict reads without colour.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Forage planner' }),
    ).toBeVisible();
    // The Equipment desk as shipped must be clean and fit a phone width.
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no moisture verdict in words and numbers beside its colour - the gauge has no accessible name carrying "21% - will heat"',
    );
    await expect(office.getByText(/will heat/i).first()).toBeVisible();
  });
});
