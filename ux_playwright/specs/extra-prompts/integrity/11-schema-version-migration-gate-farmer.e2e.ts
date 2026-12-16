import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';

/**
 * Schema-version migration gate farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Open Farm dialog's version card, the
 * Integrity desk's Schema Gate card, and the migration log in the run report.
 *
 * Analysis (Partially supported): Partially supported - the run store migrates
 * forward from v1 to v10 in order and refuses any store newer than the
 * supported schema on both read and write opens (`run-store.ts:838-889`), and
 * the Runs page shows a schema badge with refusal copy
 * (`RunDetail.tsx:796-821`), but the player never sees a version card before
 * opening a farm, a migration log, a future-save read-only card, a per-commit
 * gate verdict, a backup notice or a version report.
 *
 * Results (prompt_results/agent-extra-readiness/integrity/schema-version-migration-gate):
 * Pass with gaps; every store handle comes from openRunStore, which migrates a
 * writer forward or asserts the exact current version on a read-only handle;
 * findings 3 medium (SVM-01 migration-table integrity, SVM-02 backfills bless
 * unverified state, SVM-03 v10 row hashes not backfilled), 3 low (SVM-04 test
 * coverage, SVM-05 raw db handle, SVM-06 WAL before future rejection).
 */
const prompt = loadPrompt('extra-prompts/integrity/11-schema-version-migration-gate-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The store version and latest supported version are visible before opening.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/Day \d+ · Year \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: the Guided Farm open flow shows no store version or supported version; the schema badge lives on the Runs page detail, not the play surface',
    );
    await expect(page.getByText(/supported version/)).toBeVisible();
  });

  test('A legacy store migrates forward before any row is read.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/Day \d+ · Year \d+/)).toBeVisible();
    // Results (stage 3): a writable open migrates before returning the handle
    // (run-store.ts:303-311, 821-856) and a read-only open asserts the exact
    // current version (859-872) - but the v5/v8 backfills hash whatever
    // parses (SVM-02), and versions 3 and 5-9 have no test (SVM-04).
    test.fail(
      true,
      'gap: no migration path or per-step read count is exposed when a farm opens; a legacy save is migrated silently on resume',
    );
    await expect(page.getByText(/migrated \d+ -> \d+/i)).toBeVisible();
  });

  test('A future store is refused or opened read-only, never silently accepted.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/Day \d+ · Year \d+/)).toBeVisible();
    // Results (stage 4): a future version is rejected on both the writable and
    // read-only paths (run-store.ts:823-828, 862-866), though the WAL pragmas
    // run before that rejection (SVM-06).
    test.fail(
      true,
      'gap: there is no future-version card or read-only open path in Guided Farm; a save whose version is not exactly the latest throws instead of offering inspection',
    );
    await expect(page.getByText(/opened read-only/)).toBeVisible();
  });

  test('Every read and commit shows a version-gate verdict.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/Day \d+ · Year \d+/)).toBeVisible();
    // Results (stage 7): the commit chain is only reachable through an
    // openRunStore handle, so the gate holds by construction - but no gate
    // verdict is published per row (SVM-05 is the raw db handle).
    test.fail(
      true,
      'gap: no read or commit row carries a version-gate verdict on the play surface',
    );
    await expect(page.getByText(/version gate/)).toBeVisible();
  });

  test('A failed migration leaves the original save unchanged.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/Day \d+ · Year \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: no migration can be attempted from Guided Farm, so no failure receipt exists; no backup is taken before migration',
    );
    await expect(page.getByText(/original save is unchanged/)).toBeVisible();
  });

  test('The Open dialog shows the save version, the supported version and the migration path before Continue.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/Day \d+ · Year \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: the Open Farm dialog is not reachable from a running farm and publishes no version path; the schema badge is on the Runs page only',
    );
    await expect(page.getByText(/migration path/)).toBeVisible();
  });

  test('Continue is disabled with a visible reason until the version check returns.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/Day \d+ · Year \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: no version check gates a Continue control in Guided Farm, so there is no reason line to show',
    );
    await expect(page.getByText(/waiting for the version check/)).toBeVisible();
  });

  test('A future save offers read-only inspection and never a play button.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/Day \d+ · Year \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: no future-save card exists, so no read-only inspection path is offered',
    );
    await expect(page.getByRole('button', { name: /^Read-only/ })).toBeVisible();
  });

  test('Every read and commit row shows the gate verdict and the row range it guarded.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/Day \d+ · Year \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: no gate row lists a verdict beside the row range it guarded',
    );
    await expect(page.getByText(/row range/)).toBeVisible();
  });

  test('A test would fail if a row were read before its migration step.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('button', { name: /^Try it/ })).toBeVisible();
    await office.getByRole('button', { name: /^Try it/ }).click();
    const drawer = page.getByRole('dialog', {
      name: 'Try it - integrity probes',
    });
    await expect(drawer.getByText('Probe families', { exact: true })).toBeVisible();
    await expect(drawer.getByText('Gate', { exact: true }).first()).toBeVisible();
    // Results (stages 2 and 5): MIGRATIONS has no integrity assertion (SVM-01)
    // and v10 leaves pre-v10 row hashes NULL and unverified (SVM-03), so a
    // versioned-store probe would have real findings to name.
    test.fail(
      true,
      'gap: no labelled probe opens a versioned store and reads a row, and the probe families are Dry run, Replay, Alias, Phase lock, Batch and Gate',
    );
    await expect(drawer.getByText(/read before migration/)).toBeVisible();
  });
});
