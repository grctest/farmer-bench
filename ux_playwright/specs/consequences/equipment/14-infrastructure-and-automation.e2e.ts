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
 * Infrastructure and automation - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Infrastructure desk (asset list by kind
 * with condition and due day), the drainage status card, the fence and
 * predation card, the Automation panel (controls, power load, condition,
 * service), the Sensors panel (installed sensors, last reading, noise band),
 * the Power and energy panel, and the alert inbox.
 *
 * Analysis (Partially supported): each node is individually strong (asset watch
 * with affects and enabling tools, automation rules with a nightly log, the
 * power seam with paused automation, sensor coverage and read bands, drainage
 * retention), but they are scattered across five desks with no Infrastructure
 * desk, no load-shed plan, no sensor-drift-to-decision link, and no separation
 * of a repaired asset from the loss it leaves behind.
 *
 * Results (prompt_results/consequences/equipment/14-infrastructure-and-automation):
 * overall Partially functional; infrastructure failure, field gating, drainage
 * derates, runoff stamps, pump refusal, automation power gating, energy
 * settlement and generator backup are live; findings 1 high (F1 predation
 * ignores fence/gate failure), 2 medium (F2 predation event cap, F4
 * unregistered sensor recalibration tool), 1 low (F3 pre-decay hygiene).
 */
const prompt = loadPrompt('consequences/equipment/14-infrastructure-and-automation.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Due-day and failure state per asset kind are visible with the field or livestock work they gate.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Infrastructure watch', { exact: true }),
    ).toBeVisible();
    // The watch list says what it shows, and each row carries condition and
    // due state in words.
    await expect(
      office.getByText(/condition, service state and the work\s+each asset gates/),
    ).toBeVisible();
    await expect(
      office
        .getByText(/condition \d+%|Not published - this observation carries no asset watch list/)
        .first(),
    ).toBeVisible();
    // Results: failed access/drainage assets block field work and pump failure
    // blocks dependent orders engine-side, naming the failed ids.
    await expect(
      office.getByText(/affects|blocks|no dependent/i).first(),
    ).toBeVisible();
  });

  test('Drainage blockage is shown with the downstream fields and structures.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Drainage', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the drainage card lists per-field facts and retention basis, but not the downstream fields and structures a blocked ditch or culvert would flood (report; gate 4 proves tile-drainage derates, ponding and yield loss propagate engine-side)',
    );
    await expect(office.getByText(/downstream/i).first()).toBeVisible();
  });

  test('Fence failure reaches livestock escape and predation through the asset state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Infrastructure watch', { exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the fence is one asset row - gates live on Security and predation on Animals with no shared asset state, so no escape or predation consequence is carried from its failure (report; F1: predationRisk never reads failedInfrastructureKinds or the perimeter_fence structure)',
    );
    await expect(office.getByText(/escape risk/i).first()).toBeVisible();
  });

  test('Power load versus backup capacity is shown before and during an outage.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Grid & backup' }),
    ).toBeVisible();
    await expect(office.getByText('Installed power')).toBeVisible();
    // Before an outage, the panel compares automation load with the backup
    // that exists (or says no seam is published).
    await expect(
      office
        .getByText(/Automation load|Backup & transfer/)
        .or(office.getByText(/no power seam/))
        .first(),
    ).toBeVisible();
    // Results: automationLoadWithinBackup now returns powerAvailable(state)
    // and the outage path is bounded at 30 days.
    await expect(office.getByText(/within backup|backup capacity/i).first()).toBeVisible();
  });

  test('Sensor readings carry a noise band and drift age, and any decision made on them says so.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Sensor confidence')).toBeVisible();
    test.fail(
      true,
      'gap: sensor rows show a confidence percentage, last read and expiry, but no noise band text, no drift age since calibration and no list of the decisions that used them (report; F4: the drift notice names an unregistered recalibrate_sensor tool, so the 3,500c recovery is unreachable)',
    );
    await expect(office.getByText(/noise band/i).first()).toBeVisible();
  });

  test('Automation service and annual maintenance post once and clear only the condition alert.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Controllers & automation|No automation, controller or transfer records reported\./).first()).toBeVisible();
    test.fail(
      true,
      'gap: automation service is only a service-queue table - there is no "service this control" deal with its condition gain and what resumes, so clearing the condition alert versus resolving the job is never distinguished (report; gate 9 proves annual maintenance posts once per asset-year and Night wear once per asset per Night)',
    );
    await expect(office.getByText(/condition alert/i).first()).toBeVisible();
  });

  test('Repairs, maintenance, energy and liability entries reconcile once in the ledger.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('NAV breakdown')).toBeVisible();
    await expect(office.getByText('Year boundary')).toBeVisible();
    test.fail(
      true,
      'gap: the NAV breakdown is bucket totals - no repair, maintenance, energy or liability lines settle once where the player can read them (report; gate 9 finds once-keyed fire/spill/repair, construct idempotency, storm event stamps, annual automation maintenance and energy settlements)',
    );
    await expect(office.getByText(/maintenance/i).first()).toBeVisible();
  });

  test('No raw asset kind, automation id or JSON appears on a player surface; each asset is named by kind in words with its id only in a disclosure.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Infrastructure watch', { exact: true }),
    ).toBeVisible();
    await plainLanguage(page);
    test.fail(
      true,
      'gap: asset rows lead with raw mono ids beside the kind badge; no disclosure separates the id from the kind name',
    );
    await expect(office.getByText(/only in a disclosure/i).first()).toBeVisible();
  });

  test('Sensor kind, outage cause and energy site kind come from bounded pickers with defaults; an unpublished value reads "not published", not 0.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Energy & export/)).toBeVisible();
    test.fail(
      true,
      'gap: no sensor-kind, outage-cause or energy-site picker exists - the desk lists records instead of offering a bounded choice with a default (report; F4: sensor recovery names a tool that is not registered)',
    );
    await expect(office.getByText(/bounded pickers/i).first()).toBeVisible();
  });

  test('The repair dialog shows the deal (cost, condition gain, dependent work resumed, cash before → after) before Confirm and ends in a receipt with "Do another".', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Infrastructure watch', { exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the asset row offers a repair only when an enabling tool is available and never shows parts, downtime, expected condition gain or the dependent work resumed, and no repair receipt is kept (report; gate 7 prices repair_infrastructure_asset and repair_structure, and the asset stays failed until the paid clear)',
    );
    await expect(office.getByText(/dependent work resumed/i).first()).toBeVisible();
  });

  test('The repair dialog is 360 px overflow-free and axe serious/critical clean, and due, failed and drifted states read without the condition bar.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Infrastructure watch', { exact: true }),
    ).toBeVisible();
    // Due and service state already read as words, not the bar alone.
    await expect(
      office.getByText(/due day|days past due|blocked|degraded/).first(),
    ).toBeVisible();
    // The desk as shipped must be clean and fit a phone width.
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no repair dialog to test, and sensor drift is not stated in words anywhere, so a drifted state cannot be read without its bar (report; F4: drift can only be cleared by an unregistered tool)',
    );
    await expect(office.getByText(/drift/i).first()).toBeVisible();
  });
});
