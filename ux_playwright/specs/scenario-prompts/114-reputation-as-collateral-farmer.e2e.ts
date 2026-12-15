import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Reputation-as-collateral farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Standing ledger and counterparty cards
 * on the Finance desk, the elevator terms preview in the grain sale wizard,
 * the professional fee quote when hiring a vet or nutritionist, the
 * buyer-status card on the Market desk; suggestion cards ("Your elevator
 * standing qualifies for a better basis"); journal and inbox results.
 */
const prompt = loadPrompt('scenario-prompts/114-reputation-as-collateral-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Standing is shown per counterparty with its band and sources.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: counterparty cards show a band and a cause history, but no per-counterparty source list such as "3 settled contracts, 0 late payments".',
    );
    await startFarm(page);
    await openOffice(page, 'Counterparty');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/3 settled contracts/i)).toBeVisible();
  });

  test('The elevator terms preview shows posted versus your terms before the sale.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the grain sale wizard shows channel multipliers but no posted-versus-your-terms preview with the delta and its cause before the sale',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/your terms/i)).toBeVisible();
  });

  test('Each professional fee says whether a standing discount was applied.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: professional fee quotes do not carry an applied / not-offered standing discount line',
    );
    await startFarm(page);
    await openOffice(page, 'Counterparty');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/standing discount/i)).toBeVisible();
  });

  test('A suspended buyer names the reason and the alternative outlet.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no buyer-status card that names a suspension reason and links the alternative outlet',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/alternative outlet/i)).toBeVisible();
  });

  test('A default persists across seasons and shows what retires it.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the loan default receipt is terminal but no persistent counterparty default card shows a payment plan or what retires it across seasons',
    );
    await startFarm(page);
    await openOffice(page, 'Counterparty');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/retires it/i)).toBeVisible();
  });

  test('Standing effects are reflected in NAV and the history explains each move.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the cause history lists events but no NAV line shows the standing effect, so the two cannot be reconciled',
    );
    await startFarm(page);
    await openOffice(page, 'Counterparty');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/standing.*NAV|NAV.*standing/i)).toBeVisible();
  });

  test('No raw tool name, JSON or counterparty id appears on the board, the terms preview or the fee quote; ids live only in a hover title or disclosure when they disambiguate two counterparties.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: counterparty rows print the raw record id as their primary label instead of a human name with the id behind a disclosure',
    );
    await startFarm(page);
    await openOffice(page, 'Counterparty');
    await noEngineIds(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // When an id disambiguates two counterparties it may live in a hover title.
    await expect(office.getByTitle(/id/i).first()).toBeVisible();
  });

  test('Every counterparty field is a picker and every money and multiplier value is bounded, unit-labelled ($, $/bu, signed %) and keeps tabular figures; an unpublished multiplier shows "not published" rather than a blank or a zero.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: counterparty and lot fields are not pickers with band beside the name, and an unpublished multiplier is not marked "not published" on a bounded, unit-labelled control',
    );
    await startFarm(page);
    await openOffice(page, 'Counterparty');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/signed %/i)).toBeVisible();
  });

  test('The terms preview and the fee quote show current state (band, source summary) next to the choice, and the full deal - posted versus your terms, cash after - before commitment.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no terms preview or fee quote puts the band and source summary beside the choice with posted versus your terms and cash after before commitment',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/cash after/i)).toBeVisible();
  });

  test('The sale, payment and fee dialogs end in an in-dialog receipt with the standing delta and the new band, and the board is reachable at 360 px with no horizontal overflow and axe-clean.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the sale and payment receipts do not stay in the dialog with a standing delta and the new band, and the board has not been shown axe-clean at 360 px',
    );
    await startFarm(page);
    await openOffice(page, 'Counterparty');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/standing delta/i)).toBeVisible();
  });

  test('A test names the behaviour: posted-versus-your-terms rendering, the applied/not-offered fee label, and the suspended-buyer remedy link.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: none of the three behaviours exists yet: posted-versus-your-terms, the applied/not-offered fee label and the suspended-buyer remedy link',
    );
    await startFarm(page);
    await openOffice(page, 'Counterparty');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/not offered/i)).toBeVisible();
  });
});
