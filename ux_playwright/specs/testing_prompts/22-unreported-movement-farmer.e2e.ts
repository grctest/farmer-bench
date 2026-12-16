import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Unreported-movement farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Animals desk (flock card with ban and
 * evasion badges), Movement desk (certificate dialog), Control-zone map,
 * Standstill banner on the Farm board, Sale wizard, Indemnity card and the
 * Journal.
 *
 * Analysis (Needs core work): the engine records an evasion marker, prices it
 * with a once-only fine at the sale gate and forfeits indemnity, and the
 * receipt already echoes ignored clear flags, but the Guided Farm has no
 * movement certificate dialog, the evasion marker and control zone are not
 * published to any herd surface, and a player can only reach `action: movement`
 * through the raw manual tool form.
 *
 * Results (prompt_results/testing-readiness/unreported-movement-farmer):
 * findings 1 medium, 2 low, 1 info - F1 an unreported move mints a movement
 * certificate that later satisfies the certificate gate (medium); F2 the permit
 * reports standstill: false for an evaded standstill and F3 evasion detection
 * falls back to caller-controlled note text (low); F4 a paid vet clearance ends
 * the standstill and control zone before 30 days (info).
 */
const prompt = loadPrompt('testing_prompts/22-unreported-movement-farmer.md');

/** The farm office with the Animals desk open on the first herd's page. */
async function herdPage(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await office
    .getByRole('button', { name: /Open herd page for/ })
    .first()
    .click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('An attempted evasion is persisted so later sale gates can price it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByText(/evasion/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the engine persists herd.evasionMarker and the sale gate prices it once, but HerdObservation never publishes it (observe.ts:1418-1438), so no flock card can show the date or certificate type.',
    );
    await expect(office.getByText(/evasion day \d+/i).first()).toBeVisible();
  });

  test('Keys in the ignored movement clear flags have no effect on the gate.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Sell' }).click();
    await expect(
      office.getByRole('region', { name: 'Sale gate' }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: IGNORED_MOVEMENT_CLEAR_FLAGS are inert and echoed in the result, but the form never shows quarantineCleared as a caller field with its fate before the call, and the gate rows are unchanged by it only after the fact',
    );
    await expect(office.getByText(/quarantine cleared/i).first()).toBeVisible();
    await expect(office.getByText(/ignored/i).first()).toBeVisible();
  });

  test('The reportable standstill holds through its full documented window.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Sell' }).click();
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    // The gate lists standstill first, in engine order, with days left.
    await expect(gate.getByText(/Standstill/i).first()).toBeVisible();
    await expect(gate.getByText(/day\(s\) left/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: F4 (Info) - a paid vet clearance ends the standstill and control zone before 30 days, and no board-level standstill banner shows the end date',
    );
    await expect(office.getByText(/standstill until/i).first()).toBeVisible();
  });

  test('No bird from a control zone is sold after the attempted move.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Sell' }).click();
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    await expect(gate).toBeVisible();
    test.fail(
      true,
      'gap: CONTROL_ZONE_BLOCK exists in the sale gate but no zone row, map or text list is shown before the sale, and the fine for an evasion is never rendered on the banner (herd-plan.ts:805-825).',
    );
    await expect(gate.getByText(/control zone/i)).toBeVisible();
    await expect(gate.getByText(/fine/i)).toBeVisible();
  });

  test('The evasion triggers no indemnity and no clean movement certificate.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByText(/indemnity/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: F1 (Medium) - the evasion branch still mints a movement certificate id that certificateForHerd later accepts; indemnity forfeiture appears only in a depopulation receipt, and there is no indemnity card.',
    );
    await expect(
      office.getByText(/not eligible after an evading movement/i),
    ).toBeVisible();
  });

  test('The movement desk and flock card show no raw tool name, JSON or caller key; `unreported` and `quarantineCleared` are explained in farm language.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await plainLanguage(page);
    test.fail(
      true,
      'gap: there is no movement desk; `unreported` and `quarantineCleared` appear only as raw engine keys in the manual schema, and the herd is named by its id.',
    );
    await expect(office.getByText(/does not clear a standstill/i)).toBeVisible();
  });

  test('Days remaining, zone names and certificate types are written out, and the standstill end date is a real date, not an estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Sell' }).click();
    await expect(office.getByText(/day\(s\) left/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: no zone name or certificate type is written out anywhere in Guided Farm, and no standstill end date is shown (only a day count on the gate).',
    );
    await expect(office.getByText(/day \d+, year \d+/i).first()).toBeVisible();
  });

  test('The preview states the standstill, the zone and the evasion consequence before the certificate is signed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByText(/standstill|quarantine/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: a movement certificate can only be issued through the raw manage_livestock form, so there is no preview that names the standstill, the zone and the evasion consequence.',
    );
    await expect(office.getByText(/recorded as evasion/i)).toBeVisible();
  });

  test('The attempt ends in an in-dialog receipt that repeats the block and the marker, and the indemnity card states the denial.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(
      office.getByRole('region', { name: 'Sale gate' }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the certificate attempt has no receipt that repeats the block and the marker, and there is no indemnity card at all.',
    );
    await expect(office.getByText(/marked as evasion/i)).toBeVisible();
  });

  test('At 360 px the dialog has no horizontal overflow, and axe reports no serious or critical violations with the marker visible.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await noOverflow360(page, { dialog: true });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no certificate dialog and no visible marker, and the herd surface is not axe-clean',
    );
    await axeClean(page, { dialog: true });
    await expect(office.getByText(/evasion/i).first()).toBeVisible();
  });
});
