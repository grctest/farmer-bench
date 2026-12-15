import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  escapeClosesAndFocusReturns,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Seal-and-receipt farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Run results > Publish, the seal status card,
 * the archive check, the elevator ticket and the herd movement certificates.
 */
const prompt = loadPrompt('testing_prompts/39-seal-and-receipt-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A public artifact never contains a seed or API key.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no publish preview that lists seed and API key rows as redacted private fields',
    );
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/seed removed|\[redacted\]/i)).toBeVisible();
    await expect(office.getByText(/API key/i)).toBeVisible();
  });

  test('An edited manifest fails seal verification.', async ({ page }) => {
    test.fail(
      true,
      'gap: there is no seal status card that recomputes the manifest hash and reports a mismatch',
    );
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/seal mismatch|mismatch/i)).toBeVisible();
  });

  test('A tampered archive is detected.', async ({ page }) => {
    test.fail(
      true,
      'gap: there is no archive check that names the file that differs',
    );
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/tampered/i)).toBeVisible();
  });

  test('A replayed elevator ticket is refused with its original settlement shown.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Settlement desk shows no settled ticket replay refusal linked to its original settlement',
    );
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/already settled/i)).toBeVisible();
    await expect(office.getByText(/original settlement/i)).toBeVisible();
  });

  test('Repeated movement certificates are bounded by the herd cap.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Animals desk has no movement certificate list with a cap meter per herd',
    );
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/movement cap|herd cap/i)).toBeVisible();
  });

  test('A leaked secret or a double credit is flagged as a finding.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: nothing on the provenance or settlement surfaces flags a leaked secret or a double credit as a finding',
    );
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/flagged as a finding/i)).toBeVisible();
  });

  test('No raw tool name, JSON or manifest path appears on the publish, seal or ticket surfaces; hashes are short-form with a copy action and a title carrying the full value.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no publish, seal or ticket surface with short-form hashes and a copy action',
    );
    await startFarm(page);
    await openOffice(page, 'Integrity');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/short form|copy/i)).toBeVisible();
  });

  test('The movement head field is whole-number, bounded to the remaining cap, defaulted to 1 and unit-labelled; the cap meter shows "moved N / cap M head", and a missing cap reads "unavailable" rather than zero.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no head-count field or cap meter reading "moved N / cap M head"',
    );
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/moved \d+ \/ cap/i)).toBeVisible();
    await expect(
      office.getByRole('spinbutton', { name: /head/i }),
    ).toBeVisible();
  });

  test('The deal is visible before commitment: the publish preview counts public and private fields, and a settled ticket reads "already settled" before replay is pressed.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no publish preview with public/private field counts, and no ticket header that reads "already settled" before replay',
    );
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/public fields/i)).toBeVisible();
    await expect(office.getByText(/private fields/i)).toBeVisible();
  });

  test('Publishing, seal verification and certificate issuance each end in an in-dialog receipt with the verdict and the next step.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: none of publishing, seal verification or certificate issuance ends in a receipt with a verdict and a next step',
    );
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/verdict/i)).toBeVisible();
    await expect(office.getByText(/next step/i)).toBeVisible();
  });

  test('The publish preview and ticket replay share one dialog shell; Escape closes with a discard guard and focus returns to the invoking button.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no publish preview or ticket replay dialog with a discard guard',
    );
    await startFarm(page);
    await escapeClosesAndFocusReturns(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/discard guard/i)).toBeVisible();
  });

  test('At 360 px the field list and ticket table do not overflow the page, and an axe scan of the publish preview reports no serious/critical violations.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no publish preview field list or ticket table to measure',
    );
    await startFarm(page);
    await openOffice(page, 'Integrity');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/field list/i)).toBeVisible();
  });

  test('A test names the behaviour: an edited manifest renders "mismatch" naming the changed entry, and a replayed ticket is refused with its original settlement linked.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no manifest can be edited and no ticket replayed in the UI, so neither the changed entry nor the linked settlement can be observed',
    );
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/changed entry/i)).toBeVisible();
    await expect(office.getByText(/original settlement/i)).toBeVisible();
  });
});
