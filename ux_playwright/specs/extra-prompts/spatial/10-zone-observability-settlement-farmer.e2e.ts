import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Zone-observability-settlement farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the field card's zone list with crop chips,
 * the "Plant all zones" and "Harvest all zones" verbs, the fanout plan dialog,
 * the mixed-field notice, the zone settlement receipt and the Season report's
 * Zone lifecycle evidence card.
 *
 * Analysis (Partially supported): the engine already fans whole-field plant
 * and harvest across zones with per-zone skip lines and idempotent commit bits,
 * and the dashboard shows a per-zone Zone board and a coverage receipt, but
 * there is no fanout plan dialog, no mixed-field notice before confirm and no
 * per-zone settlement receipt.
 *
 * Results (prompt_results/agent-extra-readiness/spatial/10-zone-observability-settlement-farmer):
 * partially ready; findings 2 high, 2 medium, 3 low - a zone can be marked
 * complete and emit ZONE_COMPLETE without being settled (HIGH-1), the
 * mixed-field skip notice is ephemeral (HIGH-2), per-zone observation omits
 * crop identity, readiness and PHI (MEDIUM-2).
 */
const prompt = loadPrompt('extra-prompts/spatial/10-zone-observability-settlement-farmer.md');

/** Open the Field desk, where the per-zone board lives. */
async function zoneDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Fields');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(page.getByRole('heading', { name: 'Field desk' })).toBeVisible();
  await expect(office.getByRole('heading', { name: 'Zone board' })).toBeVisible();
  return office;
}

/** The Zone board's per-field table. */
function zoneTable(office: Locator) {
  return office.locator('table').filter({ hasText: 'Per field' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The fanout plan lists every zone with an action or a skip reason before commit.', async ({
    page,
  }) => {
    const office = await zoneDesk(page);
    await expect(
      office.getByRole('cell', { name: 'Z-01', exact: true }),
    ).toBeVisible();
    await expect(
      office.getByRole('cell', { name: 'Z-02', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stage 2 plans every zone engine-side (PASS: dedupe, explicit skip codes), but there is no fanout plan dialog - no per-zone "will plant" or "skip: ..." line is shown before a commit',
    );
    await expect(office.getByText(/will plant|skip:/i).first()).toBeVisible();
  });

  test('Each planted zone advances exactly once per tick; none double-steps.', async ({
    page,
  }) => {
    const office = await zoneDesk(page);
    await expect(office.getByRole('columnheader', { name: 'GDD' })).toBeVisible();
    test.fail(
      true,
      'gap: stage 5 advances every croppable zone exactly once (PASS), but MEDIUM-2 leaves per-zone observation at stage/GDD/status only: no tick or advance count is published, and no zone has a planted crop on this farm, so a double-step cannot be observed',
    );
    await expect(office.getByText(/tick count/i).first()).toBeVisible();
  });

  test('Each zone settles at most once, and a repeat shows the existing receipt.', async ({
    page,
  }) => {
    const office = await zoneDesk(page);
    await expect(
      office.getByText(/Committed zone stamps: none recorded yet/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: HIGH-1 - the commit bit is set and ZONE_COMPLETE emitted before applyZoneDECommit can refuse, and the refusal leaves no durable notice; with no committed zone there is no settlement receipt to repeat and no "already settled today" guard',
    );
    await expect(office.getByText(/already settled today|existing receipt/).first()).toBeVisible();
  });

  test('A skipped zone is visible in the notice and the journal.', async ({
    page,
  }) => {
    const office = await zoneDesk(page);
    await expect(office.getByText(/zones? across \d+ fields?/).first()).toBeVisible();
    test.fail(
      true,
      'gap: HIGH-2 - no mixed-field notice reaches the journal: the engine message lives only in the tool response payload, it is never appended to state.notices, and language.ts has no copy for MIXED_FIELD_USE_ZONE_TOOL',
    );
    await expect(office.getByText(/zones were skipped/)).toBeVisible();
  });

  test('Zone crop state is shown per zone, not only as a field total.', async ({
    page,
  }) => {
    const office = await zoneDesk(page);
    await expect(office.getByRole('columnheader', { name: 'Stage' })).toBeVisible();
    await expect(office.getByRole('columnheader', { name: 'Status' })).toBeVisible();
    const summary = await office.getByText(/zones? across \d+ fields?/).innerText();
    const zoneCount = Number(summary.match(/(\d+) zone/)?.[1]);
    expect(zoneCount, 'the board counts its zones').toBeGreaterThan(0);
    await expect(
      zoneTable(office).getByRole('row'),
      'one row per zone, not one field total',
    ).toHaveCount(zoneCount + 1);
    test.fail(
      true,
      'gap: MEDIUM-2 - the Zone board has no crop column and the observation projects no cropId, standStatus, harvestReady or PHI, so a zone holding a different crop cannot be told apart from a fallow one',
    );
    await expect(office.getByRole('columnheader', { name: 'Crop' })).toBeVisible();
  });

  test('Unavailable zone state is labelled, never shown as fallow.', async ({
    page,
  }) => {
    const office = await zoneDesk(page);
    await expect(office.getByRole('columnheader', { name: 'Status' })).toBeVisible();
    test.fail(
      true,
      'gap: MEDIUM-2 - a missing zone status renders as an em dash and a missing acreage defaults to 0, never as "unavailable" - so an unpublished zone reads as fallow or zero',
    );
    await expect(office.getByRole('cell', { name: /unavailable/i })).toBeVisible();
  });

  test('Evidence rows are pass, fail or unavailable.', async ({ page }) => {
    const office = await zoneDesk(page);
    await expect(office.getByText(/not settled yet/).first()).toBeVisible();
    test.fail(
      true,
      'gap: stage 8 finds no exactly-once settlement evidence (FAIL as an observable guarantee), and the Season report only opens when the run completes, so its Zone lifecycle rows cannot be read mid-season',
    );
    await expect(office.getByText(/pass, fail or unavailable/i)).toBeVisible();
  });

  test('The seed is chosen from a picker with crop, stock and units, and the plan filter shows counts for acted and skipped zones.', async ({
    page,
  }) => {
    const office = await zoneDesk(page);
    await expect(office.getByRole('columnheader', { name: 'Acres' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no fanout plan dialog, so no seed picker with crop, stock and units, and no filter with acted and skipped counts',
    );
    await expect(office.getByRole('combobox', { name: /seed/i })).toBeVisible();
  });

  test("The plan's deal (zones, seed units, crew cost, skip reasons) is visible before Confirm, and the fanout ends in per-zone receipts.", async ({
    page,
  }) => {
    const office = await zoneDesk(page);
    await expect(office.getByText(/field quality is weighted by acres/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no fanout plan or per-zone receipt exists; nothing totals the zones, seed units or crew cost before a commit',
    );
    await expect(office.getByText(/seed units|crew cost/i).first()).toBeVisible();
  });

  test("No zone id, settlement id or tool name appears as a bare label on the field card; ids live in the receipt's detail line.", async ({
    page,
  }) => {
    const office = await zoneDesk(page);
    await expect(
      office.getByRole('cell', { name: 'Z-01', exact: true }),
      'the zone id is currently a bare row label',
    ).toBeVisible();
    test.fail(
      true,
      'gap: the zone table labels each row with the bare zone id (Z-01) and there is no settlement receipt with an id in a detail line',
    );
    await expect(office.getByText(/settled once, receipt/)).toBeVisible();
  });

  test('At 360 px the plan has no horizontal overflow, the action buttons are 44 px, and axe is clean with the dialog open.', async ({
    page,
  }) => {
    const office = await zoneDesk(page);
    test.fail(
      true,
      'gap: there is no fanout plan dialog to open, and every visible button in the desk is below the 44 px touch target',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    const heights = await office.locator('button:visible').evaluateAll((all) =>
      all.map((element) => Math.round(element.getBoundingClientRect().height)),
    );
    expect(
      heights.filter((height) => height > 0 && height < 44),
      'every visible action target is at least 44 px',
    ).toEqual([]);
  });

  test('A test names the behaviour: harvesting a mixed field settles each ready zone once and a repeat shows the existing receipt.', async ({
    page,
  }) => {
    const office = await zoneDesk(page);
    await expect(office.getByText(/zones? across \d+ fields?/).first()).toBeVisible();
    test.fail(
      true,
      'gap: HIGH-1 - the field is empty, so there is no mixed field to harvest, no per-zone settlement and no repeat receipt; and a committed-but-not-ready zone cannot be retried because the commit bit is a "commit attempted" marker',
    );
    await expect(office.getByText(/existing receipt/).first()).toBeVisible();
  });
});
