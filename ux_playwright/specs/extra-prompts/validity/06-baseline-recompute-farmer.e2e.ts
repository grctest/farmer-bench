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
 * Baseline recompute - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Integrity desk's Baselines card, the run
 * report's Baselines section, and the baseline gate row on the release panel.
 *
 * Analysis (Partially supported): the run report already shows each committed
 * baseline with its seed digest, supplied NAV and finalHash labelled "Supplied
 * - unverified", and both comparison fields honestly "not recomputed"; but
 * there is no rerun, no trust probe and no V4 gate linkage - the release panel
 * still lists baseline comparison as not published.
 */
const prompt = loadPrompt('extra-prompts/validity/06-baseline-recompute-farmer.md');

/** Open the Integrity desk, the evidence view the Guided Farm offers. */
async function integrityDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Integrity');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByRole('heading', { name: 'Boundary verdicts' })).toBeVisible();
  return office;
}

/** The Money tab's NAV residual card, the only NAV evidence in the office. */
async function navResidual(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Money');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByRole('heading', { name: 'NAV residual' })).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Supplied NAV and finalHash are labelled as claims and shown next to recomputed values.', async ({
    page,
  }) => {
    const office = await navResidual(page);
    await expect(office.getByText('Reported NAV')).toBeVisible();
    test.fail(
      true,
      'gap: no baseline card exists in the Guided Farm office - the Baselines section with "Supplied - unverified" lives in Run detail > Report, and it never shows a recomputed value',
    );
    await expect(office.getByText(/supplied - unverified/)).toBeVisible();
  });

  test('A mismatched hash or NAV blocks release and names the field.', async ({
    page,
  }) => {
    const office = await navResidual(page);
    await expect(office.getByText(/Opening NAV and a list of settled deltas are not published/)).toBeVisible();
    test.fail(
      true,
      'gap: no baseline comparison or release attempt exists, so a mismatched field cannot block or be named',
    );
    await expect(office.getByText(/mismatch/i).first()).toBeVisible();
  });

  test('Supplied values without a rerun artifact are rejected as unverified.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: there is no supplied-versus-recomputed state, so an unverified claim cannot be rejected',
    );
    await expect(office.getByText(/unverified/i).first()).toBeVisible();
  });

  test('A missing rerun artifact shows "not recomputed", never a match.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: no rerun artifact state is displayed, so "not recomputed" cannot be distinguished from a match',
    );
    await expect(office.getByText(/not recomputed/).first()).toBeVisible();
  });

  test('A gate that accepts supplied values is labelled advisory and never shown as passing.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('not published').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no baseline gate row, so an accepting gate cannot be labelled advisory',
    );
    await expect(office.getByText(/Accepts supplied values - advisory/)).toBeVisible();
  });

  test('Supplied NAV and finalHash are labelled as claims beside the recomputed values, each in its own row with a unit.', async ({
    page,
  }) => {
    const office = await navResidual(page);
    await expect(office.getByText('Residual (derived)')).toBeVisible();
    test.fail(
      true,
      'gap: no baseline comparison table exists with a NAV row in currency and a finalHash row',
    );
    await expect(office.getByRole('row', { name: /finalHash/ })).toBeVisible();
  });

  test('A matching hash with a mismatched NAV is still shown as blocked, with the NAV row highlighted.', async ({
    page,
  }) => {
    const office = await navResidual(page);
    await expect(office.getByText('Reported NAV')).toBeVisible();
    test.fail(
      true,
      'gap: no hash or NAV comparison exists, so a hash match cannot be shown not to excuse a NAV mismatch',
    );
    await expect(office.getByText(/blocked/i).first()).toBeVisible();
  });

  test('No rerun artifact reads "not recomputed", never "matches".', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText(/Not published - the dispatcher/)).toBeVisible();
    test.fail(
      true,
      'gap: no baseline row exists to carry a "not recomputed" state',
    );
    await expect(office.getByText(/not recomputed/).first()).toBeVisible();
  });

  test("The trust probe's rejection is visible in place, and removing it restores the prior state.", async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await office.getByRole('button', { name: /^Try it/ }).click();
    const drawer = page.getByRole('dialog', { name: 'Try it - integrity probes' });
    await expect(drawer.getByText('Probe families', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no trust probe exists - the probe families are journal-witness families, not baseline probes - so its rejection cannot be shown or removed',
    );
    await expect(drawer.getByText(/trust probe/i).first()).toBeVisible();
  });

  test('At 360 px no horizontal overflow, and axe is clean with the probe dialog open.', async ({
    page,
  }) => {
    await integrityDesk(page);
    test.fail(true, 'gap: there is no probe dialog to open');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(page.getByText(/trust probe/i).first()).toBeVisible();
  });
});
