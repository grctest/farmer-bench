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
 * Where it appears (Guided Farm): Animals desk (flock card with ban and evasion
 * badges), Movement desk (certificate dialog), Control-zone map, Standstill
 * banner on the Farm board, Sale wizard, Indemnity card and the Journal.
 *
 * Analysis (Needs core work): the engine records an evasion marker, prices it
 * with a once-only fine at the sale gate and forfeits indemnity, and the receipt
 * already echoes ignored clear flags, but the Guided Farm has no movement
 * certificate dialog, the evasion marker and control zone are not published to
 * any herd surface, and a player can only reach `action: movement` through the
 * raw manual tool form.
 */
const prompt = loadPrompt('testing_prompts/22-unreported-movement-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('An attempted evasion is persisted so later sale gates can price it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: the evasion marker is persisted in the engine but never projected to the herd observation, so no flock card shows it and no later sale gate can show the fine it prices',
    );
    await expect(office.getByText(/evasion/i).first()).toBeVisible();
  });

  test('Keys in the ignored movement clear flags have no effect on the gate.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no movement form in the Guided Farm accepts a caller clear flag, so its inertness cannot be shown before the call - only the receipt echoes it afterwards',
    );
    await expect(office.getByText(/clear flag/i).first()).toBeVisible();
  });

  test('The reportable standstill holds through its full documented window.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: the engine holds the standstill, but no standstill banner states the reportable disease, days remaining and a real end date on the farm board',
    );
    await expect(office.getByText(/standstill.*end date|end date.*standstill/i)).toBeVisible();
  });

  test('No bird from a control zone is sold after the attempted move.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    await office.getByRole('button', { name: /Open herd page for/ }).first().click();
    await office.getByRole('tab', { name: 'Sell' }).click();
    await expect(office.getByRole('region', { name: 'Sale gate' }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no control-zone state is shown on the flock card or the sale gate, and the evasion fine is not rendered by the banner',
    );
    await expect(office.getByText(/control zone/i).first()).toBeVisible();
  });

  test('The evasion triggers no indemnity and no clean movement certificate.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Disaster recovery')).toBeVisible();
    test.fail(
      true,
      'gap: no indemnity card states a denial after an evading movement - the forfeiture only appears as a detail in a depopulation receipt',
    );
    await expect(
      office.getByText(/not eligible after an evading movement/i),
    ).toBeVisible();
  });

  test('The movement desk and flock card show no raw tool name, JSON or caller key; `unreported` and `quarantineCleared` are explained in farm language.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    // The caller key is not shown, but it is also not explained anywhere.
    await expect(office.getByText('quarantineCleared')).toBeHidden();
    test.fail(
      true,
      'gap: `unreported` and `quarantineCleared` are explained in farm language nowhere - the certificate types do not exist as a guided surface',
    );
    await expect(office.getByText(/does not clear a standstill/i).first()).toBeVisible();
  });

  test('Days remaining, zone names and certificate types are written out, and the standstill end date is a real date, not an estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no standstill end date is rendered as a real date and no certificate types are listed',
    );
    await expect(office.getByText(/certificate type/i).first()).toBeVisible();
  });

  test('The preview states the standstill, the zone and the evasion consequence before the certificate is signed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no certificate preview names the standstill, the zone and the evasion consequence - the movement action is an argument inside a raw 15-action tool form',
    );
    await expect(office.getByText(/marked as evasion/i)).toBeVisible();
  });

  test('The attempt ends in an in-dialog receipt that repeats the block and the marker, and the indemnity card states the denial.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no movement receipt repeats the block and the evasion marker, and no indemnity card states the denial',
    );
    await expect(office.getByText(/marked as evasion/i)).toBeVisible();
  });

  test('At 360 px the dialog has no horizontal overflow, and axe reports no serious or critical violations with the marker visible.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
