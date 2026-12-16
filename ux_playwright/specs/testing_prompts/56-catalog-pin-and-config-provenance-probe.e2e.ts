import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noOverflow360 } from '../../support/probes.ts';

/**
 * Catalog-pin and configuration-provenance probe - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Run setup card with a catalog pin seal, a
 * configuration list, and a "swap catalog" control that can be pointed at a
 * different file mid-season. The Compare view shows two runs with their pins
 * and a "same board?" verdict. The Integrity desk shows the manifest entry and
 * the restore check.
 *
 * Analysis (Partially supported): the pin is recorded at creation, shown as a
 * catalog chip in the run details, the history desk and the manifest, enforced
 * on restore and on replay/resume, and Compare names each side's catalog and
 * ruleset; but there is no configuration list with board keys, no mid-season
 * swap control or refusal receipt, no "can these two rank together?" verdict,
 * and Replay never shows the catalog it read.
 *
 * Results (prompt_results/testing-readiness/catalog-pin-and-config-provenance-probe):
 * partially functional; findings 0 critical, 0 high, 2 medium, 3 low - the pin
 * is recorded but not enforced on any real reopen seam (MED-1), run identity
 * and the persisted opening are not bound to the behaviour-affecting
 * configuration (MED-2), V1 does not compare the catalog hash (LOW-1), the
 * manifest hardcodes realism_v1 (LOW-2) and verify-run checks today's catalog
 * instead of the pin (LOW-3). The catalog is content-hashed and stored in
 * run_meta, the manifest and result provenance; the in-memory bundle is frozen.
 */
const prompt = loadPrompt('testing_prompts/56-catalog-pin-and-config-provenance-probe.md');

/** The Run details popover on the HUD, which carries the catalog chip. */
async function runDetails(page: Page): Promise<Locator> {
  await page.getByText('Run details').click();
  const chip = page.getByRole('button', { name: /^catalog / }).first();
  await expect(chip).toBeVisible();
  return page.locator('details').filter({ hasText: 'Run details' });
}

/** The History Rollback panel, which publishes the pin and ruleset. */
async function runPinPanel(page: Page): Promise<Locator> {
  await openOffice(page, 'History');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await office.getByRole('tab', { name: 'Rollback', exact: true }).click();
  await expect(office.getByText('Catalog pin')).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('`createRun` records the catalog hash and refuses a mismatched hash at open.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await runPinPanel(page);
    // The pin is recorded at creation and visible with its hash.
    await expect(office.getByText('Catalog pin')).toBeVisible();
    await expect(office.locator('dd.font-mono').first()).not.toBeEmpty();
    test.fail(
      true,
      'gap: MED-1 - no open-time path can present a mismatched catalog hash and be refused: the recording is solid (run_meta, manifest, provenance), but restoreRun\'s guard has no caller and the real reopen seams load the on-disk catalog while echoing the pin. There is no swap control or mismatch dialog to attempt it',
    );
    await expect(
      office.getByText(/catalog hash differs from the pin/i),
    ).toBeVisible();
  });

  test('A mid-season catalog swap cannot silently reprice the live run.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await runPinPanel(page);
    await expect(office.getByText('Catalog pin')).toBeVisible();
    test.fail(
      true,
      'gap: MED-1 - there is no "swap catalog" control and no refusal receipt, so a mid-season swap cannot be attempted or refused. Within one process the pin is sound (frozen bundle, catalog hash in the system cache key); after a restart the on-disk catalog is attached under the old recorded hash',
    );
    await expect(office.getByText(/swap catalog/i)).toBeVisible();
  });

  test('Every behaviour-affecting flag appears in the manifest or forces a separate row.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await runPinPanel(page);
    // Ruleset, practice, resumable and the catalog pin are all published.
    await expect(office.getByText('Ruleset')).toBeVisible();
    await expect(office.getByText('Practice')).toBeVisible();
    await expect(office.getByText('Resumable')).toBeVisible();
    test.fail(
      true,
      'gap: MED-2/LOW-2 - the manifest records only ruleset, difficulty, observability and perturbation - there is no configuration list of behaviour-affecting flags with manifest presence or board keys, and cell size and fairness knobs are absent. Run identity hashes only driver+seed, and the manifest writes realism_v1 as a literal rather than the state\'s resolved ruleset',
    );
    await expect(office.getByText(/board key/i)).toBeVisible();
    await expect(office.getByText(/not recorded in the manifest/i)).toBeVisible();
  });

  test('Two differently configured runs cannot share one ranked board.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await runPinPanel(page);
    await expect(office.getByText('Catalog pin')).toBeVisible();
    test.fail(
      true,
      'gap: LOW-1/MED-2 - detectAdapterDrift sets requiresNewEntry but has no dashboard consumer, and V1 pins five knobs plus rules/settings hashes but never the catalog hash; run identity is only driver+seed. The Compare view shows each side catalog and ruleset but answers no "can rank together?" verdict',
    );
    await expect(office.getByText(/can rank together/i)).toBeVisible();
  });

  test('Replay reads the pinned catalog rather than the current disk file.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await runPinPanel(page);
    await expect(office.getByText('Catalog pin')).toBeVisible();
    test.fail(
      true,
      'gap: MED-1/LOW-3 - replay loads the catalog from disk and only labels the session with the recorded hash, while verify-run checks the manifest against today\'s catalog instead of the pin. The Replay panel shows only index, tick, day, phase and state hash - never the catalog hash it read beside the pin',
    );
    await expect(office.getByText(/catalog hash read/i)).toBeVisible();
  });

  test('The swap dialog shows both hashes and the refusal rule before the attempt, and the refusal receipt stays in the dialog.', async ({
    page,
  }) => {
    await startFarm(page);
    const farm = await runDetails(page);
    // The pin chip is copyable from the HUD.
    await expect(
      farm.getByRole('button', { name: /^catalog / }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no swap dialog exists, so neither the pinned and candidate hashes nor a refusal receipt is rendered',
    );
    await expect(farm.getByText(/pinned hash.*candidate hash/i)).toBeVisible();
  });

  test('Every behaviour-affecting flag shows its value, its board key and whether it is in the manifest; a missing one is "not recorded", not a default.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await runPinPanel(page);
    await expect(office.getByText('Ruleset')).toBeVisible();
    test.fail(
      true,
      'gap: there is no configuration list with board keys or manifest presence, and no "not recorded" state - a missing flag would silently read as its default',
    );
    await expect(
      office.getByText(/not recorded in the manifest/i),
    ).toBeVisible();
  });

  test('The compare drawer answers "can rank together?" in words and never puts two pins on one board.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await runPinPanel(page);
    await expect(office.getByText('Catalog pin')).toBeVisible();
    test.fail(
      true,
      'gap: there is no compare drawer with two runs, two pins and a written board verdict - catalog pins are displayed but never compared',
    );
    await expect(office.getByText(/can rank together/i)).toBeVisible();
  });

  test('Replay shows the catalog hash it read beside the pin.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await runPinPanel(page);
    await expect(office.getByText('Catalog pin')).toBeVisible();
    test.fail(
      true,
      'gap: no replay detail pairs the catalog hash it read with the pin',
    );
    await expect(office.getByText(/read .* beside the pin/i)).toBeVisible();
  });

  test('At 360 px the pin seal and hashes do not overflow, and a test asserts a mid-season swap is refused.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await runPinPanel(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no pin seal and no swap control; the catalog hash row exists but no swap can be refused',
    );
    await expect(office.getByText(/pin seal/i)).toBeVisible();
  });
});
