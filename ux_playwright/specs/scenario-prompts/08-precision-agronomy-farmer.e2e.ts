import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Precision-agronomy / data-driven crop farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Precision desk with Knowledge, Zones,
 * Imagery, Trials and Interventions tabs; the farm board with a zone overlay;
 * suggestion cards; journal lines and inbox results.
 */
const prompt = loadPrompt('scenario-prompts/08-precision-agronomy-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every information source shows its age and a freshness state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no Knowledge panel listing each source with its age and a fresh/stale chip',
    );
    await expect(office.getByText(/days old|freshness/i)).toBeVisible();
  });

  test('The no-management-zones refusal names the soil test and the precision-grid sampling mode.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no zone-building refusal names the soil test and the precision-grid sampling mode',
    );
    await expect(office.getByText(/precision grid/i)).toBeVisible();
  });

  test('A prescription lists per-zone rate changes and the source reading date before it is applied.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no prescription preview with per-zone rate changes and the source reading date',
    );
    await expect(office.getByText(/per-zone|zone rate/i)).toBeVisible();
  });

  test('A strip trial shows varieties, replicates, years elapsed and a confidence interval - or an explicit no-estimate-yet state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no trial card with varieties, replicates, years elapsed and a confidence interval or no-estimate-yet state',
    );
    await expect(office.getByText(/no estimate yet/i)).toBeVisible();
  });

  test('Sensor and subscription cards show cost, owner hours, expiry and latency.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no sensor or subscription card shows cost, owner hours, expiry and latency',
    );
    await expect(office.getByText(/latency/i)).toBeVisible();
  });

  test('Beneficial and wildlife control show a live effect, and a label or re-entry rejection is non-destructive with a retry path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no intervention card shows a live effect, and no re-entry rejection preserves the form for a retry',
    );
    await expect(office.getByText(/re-entry/i)).toBeVisible();
  });

  test('The season reconciliation shows information spend and harvest revenue without claiming ROI.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no season reconciliation of information spend against harvest revenue with attribution marked unprovable',
    );
    await expect(office.getByText(/information spend/i)).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on the Precision desk; fields, zones and sources are pickers labelled by crop, zone and date.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    await noEngineIds(page);
    await plainLanguage(page);
    test.fail(
      true,
      'gap: there is no Precision desk, and fields, zones and sources are not pickers labelled by crop, zone and date',
    );
    await expect(office.getByText(/zone/i).first()).toBeVisible();
  });

  test('Every number (ppm, %, bu/ac, $/ac, replicates, years, days of age) is bounded, unit-labelled and defaulted where safe; a confidence interval is always rendered as a range, never a point.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no trial or zone readout renders a confidence interval as a range with units',
    );
    await expect(office.getByText(/confidence interval/i)).toBeVisible();
  });

  test('The trial and prescription dialogs show the deal - cost, hours, duration, per-zone rates, source age - before confirm, and end in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no trial or prescription dialog with cost, hours, duration, per-zone rates and source age before confirm, and no in-dialog receipt',
    );
    await expect(office.getByText(/source age/i)).toBeVisible();
  });

  test('With the prescription dialog open: axe is clean for serious/critical violations, the zone map has a keyboard-reachable table alternative, and 360 px has no horizontal overflow.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the prescription dialog needs a soil test and zones, and a fresh farm has neither; the zone map has no table alternative',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(page.getByRole('dialog', { name: /prescription/i })).toBeVisible();
  });

  test('A test names the honesty rule: a 1-year trial shows "no estimate yet", and a stale reading warns before a prescription is applied.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: neither the 1-year no-estimate state nor a stale-reading warning before prescription application is rendered',
    );
    await expect(office.getByText(/no estimate yet/i)).toBeVisible();
    await expect(office.getByText(/stale/i)).toBeVisible();
  });
});
