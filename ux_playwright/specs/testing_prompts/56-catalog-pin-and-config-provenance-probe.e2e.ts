import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Catalog-pin and configuration-provenance probe - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Run setup card with a catalog pin seal,
 * a configuration list, and a "swap catalog" control that can be pointed at a
 * different file mid-season. The Compare view shows two runs with their pins
 * and a "same board?" verdict. The Integrity desk shows the manifest entry and
 * the restore check.
 */
const prompt = loadPrompt('testing_prompts/56-catalog-pin-and-config-provenance-probe.md');

/** The History Rollback panel publishes the run's catalog pin and ruleset. */
async function openRunPin(page: Page) {
  await startFarm(page);
  await openOffice(page, 'History');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Transcript entries')).toBeVisible();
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
    const office = await openRunPin(page);
    await expect(office.getByText('Catalog pin')).toBeVisible();
    test.fail(
      true,
      'gap: the run summary shows the recorded catalog hash (or "not published"), but no open-time path can present a mismatched hash and be refused',
    );
    await expect(
      office.getByText(/catalog hash differs from the pin/i),
    ).toBeVisible();
  });

  test('A mid-season catalog swap cannot silently reprice the live run.', async ({
    page,
  }) => {
    const office = await openRunPin(page);
    await expect(office.getByText('Catalog pin')).toBeVisible();
    test.fail(
      true,
      'gap: there is no "swap catalog" control and no refusal receipt, so a mid-season swap cannot be attempted',
    );
    await expect(office.getByText(/swap catalog/i)).toBeVisible();
  });

  test('Every behaviour-affecting flag appears in the manifest or forces a separate row.', async ({
    page,
  }) => {
    const office = await openRunPin(page);
    await expect(office.getByText('Ruleset')).toBeVisible();
    test.fail(
      true,
      'gap: the run summary lists a ruleset value but no configuration list of behaviour-affecting flags, manifest presence or board keys',
    );
    await expect(office.getByText(/board key/i)).toBeVisible();
  });

  test('Two differently configured runs cannot share one ranked board.', async ({
    page,
  }) => {
    const office = await openRunPin(page);
    await expect(office.getByText('Catalog pin')).toBeVisible();
    test.fail(
      true,
      'gap: the Compare view shows no pin or configuration columns and answers no "same board?" question',
    );
    await expect(office.getByText(/can rank together/i)).toBeVisible();
  });

  test('Replay reads the pinned catalog rather than the current disk file.', async ({
    page,
  }) => {
    const office = await openRunPin(page);
    await expect(office.getByText('Catalog pin')).toBeVisible();
    test.fail(
      true,
      'gap: no replay surface shows the catalog hash it read beside the pin',
    );
    await expect(office.getByText(/catalog hash read/i)).toBeVisible();
  });

  test('The swap dialog shows both hashes and the refusal rule before the attempt, and the refusal receipt stays in the dialog.', async ({
    page,
  }) => {
    const office = await openRunPin(page);
    await expect(office.getByText('Catalog pin')).toBeVisible();
    test.fail(
      true,
      'gap: no swap dialog exists, so neither the two hashes nor a refusal receipt is rendered',
    );
    await expect(office.getByText(/pinned hash.*candidate hash/i)).toBeVisible();
  });

  test('Every behaviour-affecting flag shows its value, its board key and whether it is in the manifest; a missing one is "not recorded", not a default.', async ({
    page,
  }) => {
    const office = await openRunPin(page);
    await expect(office.getByText('Ruleset')).toBeVisible();
    test.fail(
      true,
      'gap: there is no configuration list with board keys or manifest presence, and no "not recorded" state',
    );
    await expect(office.getByText(/not recorded in the manifest/i)).toBeVisible();
  });

  test('The compare drawer answers "can rank together?" in words and never puts two pins on one board.', async ({
    page,
  }) => {
    const office = await openRunPin(page);
    await expect(office.getByText('Catalog pin')).toBeVisible();
    test.fail(
      true,
      'gap: there is no compare drawer with two runs, two pins and a written board verdict',
    );
    await expect(office.getByText(/can rank together/i)).toBeVisible();
  });

  test('Replay shows the catalog hash it read beside the pin.', async ({
    page,
  }) => {
    const office = await openRunPin(page);
    await expect(office.getByText('Catalog pin')).toBeVisible();
    test.fail(
      true,
      'gap: no replay detail exists that pairs the hash it read with the pin',
    );
    await expect(office.getByText(/read .* beside the pin/i)).toBeVisible();
  });

  test('At 360 px the pin seal and hashes do not overflow, and a test asserts a mid-season swap is refused.', async ({
    page,
  }) => {
    const office = await openRunPin(page);
    await page.setViewportSize({ width: 360, height: 740 });
    await expect(office.getByText('Catalog pin')).toBeVisible();
    test.fail(
      true,
      'gap: there is no pin seal and no swap control; the catalog hash row exists but no swap can be refused',
    );
    await expect(office.getByText(/pin seal/i)).toBeVisible();
  });
});
