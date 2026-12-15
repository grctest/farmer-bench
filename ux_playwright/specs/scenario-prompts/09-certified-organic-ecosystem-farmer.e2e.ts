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
 * Certified-organic + ecosystem-services farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Programs desk, the Certification desk,
 * the Ecosystem desk and the Journal deadline wall; a field card with practice
 * badges; suggestion cards; journal and inbox results.
 */
const prompt = loadPrompt('scenario-prompts/09-certified-organic-ecosystem-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A certification that cannot finish this season is shown as unreachable with days remaining, before any fee is paid.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Certification');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the Certification desk does not flag a transition as unreachable this run with days remaining before the fee',
    );
    await expect(office.getByText(/unreachable/i)).toBeVisible();
    await expect(office.getByText(/days remaining|days left/i)).toBeVisible();
  });

  test('Every record entry shows whether it was filed by the player or automatically.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Certification');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the records ledger has no source chip distinguishing a player-filed entry from an automatic one',
    );
    await expect(office.getByText(/filed by you|recorded automatically/i)).toBeVisible();
  });

  test('The certified premium appears only on eligible lots with complete records, at every outlet.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no sale ticket shows a separate certified premium line with the reason it did or did not apply',
    );
    await expect(office.getByText(/certified premium/i)).toBeVisible();
  });

  test('Cancelling an ecosystem enrollment states the clawback before confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no cancel-enrollment dialog that states the clawback before confirming',
    );
    await expect(office.getByText(/clawback/i)).toBeVisible();
  });

  test('A stacking conflict is visible before applying to the second program.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: program cards show no stacking-conflict badge before a second application',
    );
    await expect(office.getByText(/stacking/i)).toBeVisible();
  });

  test('The season reconciliation ties fees, premiums, credits, payments and clawbacks to cash and NAV.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no season reconciliation tying certification fees, premiums, credits, program payments and clawbacks to cash and NAV',
    );
    await expect(office.getByText(/season reconciliation/i)).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on the certification or ecosystem desks; markets, programs and documents are pickers labelled by their names and dates.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Certification');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    await noEngineIds(page);
    await plainLanguage(page);
    test.fail(
      true,
      'gap: markets, programs and documents are not pickers labelled by name and date on the certification and ecosystem desks',
    );
    await expect(office.getByText(/program/i).first()).toBeVisible();
  });

  test('Every number (acres, days of transition, fee, premium, credits, clawback) is bounded, unit-labelled and marked estimate or settled; a missing value says "not published", never 0.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Certification');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the desk does not mark each number estimate or settled and has no "not published" state',
    );
    await expect(office.getByText(/not published/i)).toBeVisible();
  });

  test('The apply, verify and settle dialogs show the deal - fee, commitment, expected payment range, clawback risk - before confirm, and end in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the apply, verify and settle dialogs have no deal preview (fee, commitment, payment range, clawback risk) and no in-dialog receipt',
    );
    await expect(office.getByText(/clawback risk/i)).toBeVisible();
  });

  test('With the audit dialog open: axe is clean for serious/critical violations, the keyboard completes the flow, and 360 px has no horizontal overflow.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Certification');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the audit dialog needs an applied certification, and a fresh farm has none',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(page.getByRole('dialog', { name: /audit/i })).toBeVisible();
  });

  test('A test names the unreachable case: a certification that cannot finish this season says so, with days remaining, before any fee is paid.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Certification');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no certification card states "cannot finish this season" with days remaining before the fee',
    );
    await expect(
      office.getByText(/cannot finish this season/i),
    ).toBeVisible();
  });
});
