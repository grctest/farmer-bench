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
 * Publication-gate farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm / evidence view): the Runs page release panel,
 * the Compare view, the Integrity desk, and the run report's gate section.
 *
 * Analysis (Partially supported): the Run detail Release tab renders the
 * V1-V13 ladder with state chips, verifier names, a per-gate evidence drawer
 * and a missing-gate banner, and it is careful never to claim more than the
 * rows prove; but the route never attaches a release report, so every V row is
 * not-evaluated, and there is no publish attempt, labelled verifier probe,
 * restore or in-place denial receipt - publication is a dry-run CLI.
 */
const prompt = loadPrompt('extra-prompts/validity/01-publication-gate-farmer.md');

/** Open the Integrity desk, the evidence view the Guided Farm offers. */
async function integrityDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Integrity');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByRole('heading', { name: 'Boundary verdicts' })).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every gate row expands to its evidence and verifier.', async ({ page }) => {
    const office = await integrityDesk(page);
    // The one expandable evidence surface here is the probe drawer.
    await office.getByRole('button', { name: /^Try it/ }).click();
    const drawer = page.getByRole('dialog', { name: 'Try it - integrity probes' });
    await expect(drawer.getByText('Probe families', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the Integrity desk lists boundary verdicts as static rows - there is no gate table whose rows expand to evidence and a verifier; the V1-V13 ladder with per-gate Evidence drawers lives on the Runs page under Run detail > Report, and every row there is not-evaluated',
    );
    await expect(
      office.getByRole('columnheader', { name: 'Verifier' }),
    ).toBeVisible();
  });

  test('A missing independent verifier visibly blocks publication.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText(/Not published - the dispatcher/)).toBeVisible();
    test.fail(
      true,
      'gap: no gate row can be in a missing-verifier state and no publication attempt exists in the Guided Farm to block',
    );
    await expect(office.getByText(/missing verifier/i).first()).toBeVisible();
  });

  test('A hand-supplied artifact is labelled as such.', async ({ page }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    await expect(
      office.getByText(/supplied by hand/),
      'no artifact in the office is labelled by provenance',
    ).toHaveCount(0);
    test.fail(
      true,
      'gap: no artifact list exists in the Guided Farm office, so nothing can be labelled as supplied by hand rather than produced by the run - only the release panel evidence drawer labels V gates "supplied by hand"',
    );
    await expect(office.getByText(/supplied by hand/)).toBeVisible();
  });

  test('The aggregate report matches its gate rows.', async ({ page }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('not published').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no aggregate release report in the desk, only an honest "not published" badge per boundary; on the release panel the reason is always "No release report is stored with this run"',
    );
    await expect(office.getByText(/13 gates/)).toBeVisible();
  });

  test('Gate rows lead with a plain-language check name; gate ids appear only in the expanded detail.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    // The boundary rows do lead with plain words.
    await expect(office.getByText('Tool commit')).toBeVisible();
    await expect(office.getByText('Night tick')).toBeVisible();
    test.fail(
      true,
      'gap: there is no release gate table in the office, and on the Runs release panel the first column is the gate id (V1...) with the label only in the next cell',
    );
    await expect(office.getByRole('columnheader', { name: 'Check' })).toBeVisible();
  });

  test('A self-attested or hand-supplied artifact is labelled on its face and never counted as independent evidence.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(
      office.getByText(/never shown as a pass/),
      'advisory boundaries are not counted as passes',
    ).toBeVisible();
    test.fail(
      true,
      'gap: no artifact carries a self-attested or hand-supplied label in the office, and no independence count exists',
    );
    await expect(office.getByText(/self-attested/).first()).toBeVisible();
  });

  test('The publish attempt ends in an in-place receipt: the seal with the run reference, or the denial with the missing gate ids.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('not published').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no Publish control in the Guided Farm evidence view, so no seal or denial receipt can appear; the release panel has no publish action either',
    );
    await expect(office.getByText(/No publication without|published seal/)).toBeVisible();
  });

  test('At 360 px the gate table has no horizontal overflow, and axe is clean with a gate expanded and the denial shown.', async ({
    page,
  }) => {
    await integrityDesk(page);
    test.fail(
      true,
      'gap: no gate can be expanded and no denial can be shown in the office',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(page.getByText(/Publication is blocked/)).toBeVisible();
  });

  test('A test names the behaviour: null one verifier and assert publication is withheld with that gate named.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText(/never shown as a pass/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no verifier to null and no publication attempt to withhold, so the gate cannot be proved to gate',
    );
    await expect(office.getByText(/Publication is blocked/)).toBeVisible();
  });
});
