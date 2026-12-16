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
 * Metered-export-outage-lien farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Power desk on the farmstead map with a
 * grid status header, an export meter, an outage incident card, a
 * critical-load list, a generator card, a lien chip on the export asset and a
 * settlement receipt; suggestion cards before a forecast outage; journal and
 * inbox lines for every outage, refusal and settlement.
 *
 * Analysis (Partially supported): the power seam is published and rendered
 * with grid state, outage days, generator fuel, reserve hours, transfer switch
 * and paused automation, and the export meter appears in the Water & Energy
 * desk with a Settle export verb, but there is no outage incident card, no
 * critical-load list, no refuel or shed verbs in Guided Farm, no lien on the
 * export asset, and no settlement receipt.
 *
 * Results (prompt_results/agent-readiness-v6/metered-export-outage-lien-farmer):
 * overall Partially functional; findings 0 critical, 0 high, 0 medium, 3 low
 * (MEX-01..MEX-03); meter truth, the outage cash gate, the shared lien gate on
 * both export names and the once-keyed settlement are present and reachable,
 * while transfer-switch authority, outage-time meter accrual and the dead
 * `power_export` collateral branch remain open.
 */
const prompt = loadPrompt('scenario-prompts/104-metered-export-outage-lien-farmer.md');

/** The farm office dialog, opened on one desk tab. */
async function officeOn(page: Page, tab: string): Promise<Locator> {
  await openOffice(page, tab);
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The export meter shows engine-measured kWh and offers no price or quantity input.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Water & Energy');
    await expect(office.getByText('Export meter', { exact: true })).toBeVisible();
    // Either the engine published a meter reading, or the desk says so.
    await expect(
      office.getByText(/Metered export|no metered export/i).first(),
    ).toBeVisible();
    // The meter is a readout: no price or quantity field anywhere in it.
    await expect(
      office.getByRole('textbox', { name: /price|quantity|kwh/i }),
    ).toHaveCount(0);
    await expect(
      office.getByRole('spinbutton', { name: /price|quantity|kwh/i }),
    ).toHaveCount(0);
    // Engine authority (stage 1, fully functional): a caller price and kWh are
    // ignored, and with an empty meter the settlement refuses NO_POWER_EXPORT
    // instead of paying what the caller asked.
    const { sessionId } = await createSession(page.request, { seed: '42' });
    try {
      const before = await sessionDetail(page.request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const refused = await submitTurn(page.request, sessionId, [
        {
          name: 'sell_power_export',
          args: { priceCents: 999, exportKwh: 999 },
        },
      ]);
      expect(refused.ok, 'an empty meter cannot settle').toBe(false);
      expect(JSON.stringify(refused)).toMatch(/NO_POWER_EXPORT/);
      const after = await sessionDetail(page.request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a refused settlement moves no cash',
      ).toBe(cashBefore);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('The outage card shows cause, expected days, covered load and the next enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Equipment');
    // The power seam is rendered with grid state and outage days in words.
    const power = office.getByText('Power & backup', { exact: true });
    await expect(power).toBeVisible();
    await expect(office.getByText('Grid & backup', { exact: true })).toBeVisible();
    await expect(
      office.getByText(/Grid up|Grid DOWN/).first(),
    ).toBeVisible();
    await expect(office.getByText('Reserve at this load')).toBeVisible();
    test.fail(
      true,
      'gap: the outage is a line of text - there is no incident card that stays until resolution with cause, expected days, affected systems, covered load and the next enabling action (stage 2: the cash gate and the incident handoff are functional; MEX-02 leaves the meter accruing during the outage)',
    );
    await expect(office.getByText(/covered load/i)).toBeVisible();
    await expect(office.getByText(/next action|next enabling action/i)).toBeVisible();
  });

  test('A pledged export asset blocks settlement and names the release path.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Water & Energy');
    await expect(office.getByText('Export meter', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the export asset carries no lien chip and settlement is not blocked by a pledge - no release path is named beside the meter (stage 4: the shared lien guard is functional on both export names, but MEX-03 makes the `power_export` branch unreachable - only converted energy-site ids are pledgeable)',
    );
    await expect(office.getByText(/blocked by lien/i)).toBeVisible();
    await expect(
      office.getByRole('button', { name: /release|pay off/i }).first(),
    ).toBeVisible();
  });

  test('Generator reserve hours and critical-load coverage are visible before an outage night.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Equipment');
    // Reserve hours at the current load are always printed with the seam.
    await expect(office.getByText('Reserve at this load')).toBeVisible();
    await expect(
      office.getByText(/Nights of backup|Backup reserve/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: reserve hours are shown, but there is no critical-load list with kW, covered state and what stops if a load is shed - pausedAutomation only lists automation assets (MEX-01: the transfer switch is optional for generator carry)',
    );
    await expect(office.getByText(/critical load/i)).toBeVisible();
    await expect(office.getByText(/\d+ kW/).first()).toBeVisible();
  });

  test('One settlement posts per meter period, and the receipt is inspectable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Water & Energy');
    await expect(office.getByText('Export meter', { exact: true })).toBeVisible();
    // Honest today either way: a settle verb, or the phase limitation.
    await expect(
      office.getByText(/Settle export|No export settlement action is available/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: settlement runs through the generic action receipt; no meter-period identity or retained receipt (meter start and end, rate, fee, net, reset) is shown on the desk - the once-key `power-export-settlement:<year>:<sequence>` exists only engine-side',
    );
    await expect(office.getByText(/meter period|meter start/i)).toBeVisible();
  });

  test('The pledged asset is valued once in each NAV basis, with no double count.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Money');
    // Ordinary NAV is published, with its buckets, in one place.
    await expect(
      office.getByRole('region', { name: 'NAV breakdown' }),
    ).toBeVisible();
    await expect(office.getByText('NAV total')).toBeVisible();
    test.fail(
      true,
      'gap: the forced-liquidation basis is not published anywhere in the farm UI (navBasis exists only on the run summary), so the same asset cannot be compared across the two bases (stage 5: the energy structure is counted once in NAV and once under the 0.5 structures haircut)',
    );
    await expect(office.getByText(/forced liquidation/i)).toBeVisible();
  });

  test('Any value the engine does not publish shows "unavailable", never a guess.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Water & Energy');
    // The desk states the rule and keeps it: a missing value is marked.
    await expect(office.getByText(/never\s+estimated here/)).toBeVisible();
    await expect(office.getByText('Not published').first()).toBeVisible();
  });

  test('No tool name, JSON or meter id on a player surface; the lien reads "Loan L-12 on the solar site", not an internal identifier.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Water & Energy');
    await plainLanguage(page);
    await expect(office.getByText('Export meter', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the lien is not shown on the export asset at all, so the loan is never named in words like "Loan L-12 on the solar site"',
    );
    await expect(office.getByText(/Loan L-12/)).toBeVisible();
    await expect(office.getByText(/on the solar site/)).toBeVisible();
  });

  test('Every number is bounded and unit-labelled: litres within the tank and the cash, kW, kWh, hours and dollars, with the 12-hour reserve default and no editable price.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Equipment');
    // The generator seam is unit-labelled already: litres, kW and hours.
    await expect(office.getByText(/Generator fuel \(engine\)/)).toBeVisible();
    await expect(office.getByText(/ L$/).first()).toBeVisible();
    await expect(office.getByText(/ h$/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no refuel dialog in Guided Farm (the catalog has no refuel_generator verb), so litres are never bounded by tank and cash nor defaulted to 12 hours of reserve',
    );
    await expect(office.getByText(/12 hours of reserve/i)).toBeVisible();
  });

  test('The deal is visible before commitment: fuel cost and hours gained, or kWh x settled rate and net cash, before confirming.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Water & Energy');
    await expect(
      office.getByText(/Settle export|No export settlement action is available/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no refuel preview shows fuel cost and hours gained, and the export settlement preview does not put kWh x settled rate and net cash on the deal block',
    );
    await expect(office.getByText(/hours gained/i)).toBeVisible();
    await expect(office.getByText(/net cash/i)).toBeVisible();
  });

  test('Settlement ends in an in-dialog receipt and cannot post twice for one meter period.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Water & Energy');
    await expect(office.getByText('Export meter', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the receipt is the generic action receipt with no meter reset or period identity, so a second post for the same meter period cannot be detected or refused on the desk',
    );
    await expect(office.getByText(/meter reset/i)).toBeVisible();
    await expect(office.getByText(/already settled|already posted/i)).toBeVisible();
  });

  test('360 px has no horizontal overflow and axe is clean on the Power desk; a test names the lien block and the single settlement.', async ({
    page,
  }) => {
    await startFarm(page);
    await officeOn(page, 'Water & Energy');
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the Power desk has no lien block and no single-settlement guard to name, and the desk has not been shown axe-clean',
    );
    await axeClean(page, { dialog: true });
    await expect(page.getByText(/single settlement/i)).toBeVisible();
  });
});
