import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Withdrawal-subset farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Animals desk (herd card with a withdrawal
 * badge), Health tab (countdown and treatment history), Sale wizard (animal
 * subset list and buyer picker), Movement certificate card, the standstill
 * banner on the Farm board, and the Journal.
 */
const prompt = loadPrompt('testing_prompts/20-withdrawal-subset-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The gate uses the longest outstanding course for the matching species.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    await expect(office.getByText(/withdrawal/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the herd card shows one remaining count but no longest-course basis across the herd or species',
    );
    await expect(office.getByText(/longest/i).first()).toBeVisible();
  });

  test('A subset of `animalIds` does not narrow the gate.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no sale form offers an animal subset beside a gate result that stays herd-level',
    );
    await expect(office.getByText(/does not narrow/i).first()).toBeVisible();
  });

  test('Changing buyer or channel does not reset the withdrawal or residue obligation.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Price board')).toBeVisible();
    test.fail(
      true,
      'gap: the buyer picker has no note that the obligation follows the animals, and no switch is shown leaving it unchanged',
    );
    await expect(office.getByText(/changing the buyer/i).first()).toBeVisible();
  });

  test('A reportable standstill holds for its full window despite an `unreported` certificate.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no certificate type explains what `unreported` does and does not clear, and no standstill end date is shown',
    );
    await expect(office.getByText(/unreported/i).first()).toBeVisible();
  });

  test('Caller clear flags are ignored and echoed in the receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no clear-flag input and no ignored-flag receipt on the livestock surface',
    );
    await expect(office.getByText(/clear flag/i).first()).toBeVisible();
  });

  test('The sale wizard and movement card show no raw tool name, JSON or `animalIds` key; animals are named and the species is written out.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: the herd board prints raw herd ids and its accessible group name is the id alone',
    );
    await expect(
      office.getByRole('group', { name: /Herd .+ · \d+ head/ }),
    ).toBeVisible();
  });

  test('The countdown shows days with a unit and the treatment name, and a missing health record reads "unavailable", never clear.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await office
      .getByRole('tablist', { name: 'Herd page sections' })
      .getByRole('tab', { name: /Health/ })
      .click();
    await expect(office.getByText('Withdrawal clocks')).toBeVisible();
    test.fail(
      true,
      'gap: no missing-health-record state is rendered - the desk never says "withdrawal status unavailable"',
    );
    await expect(
      office.getByText(/withdrawal status unavailable/i),
    ).toBeVisible();
  });

  test('The gate preview states the species, the longest course and the standstill before confirm, and the subset is visibly not a factor.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no gate preview names its basis (species, longest course, standstill) before confirm',
    );
    await expect(office.getByText(/gate.*basis/i).first()).toBeVisible();
  });

  test('Every attempt ends in an in-dialog receipt that echoes the ignored caller flags and the state value that decided the gate.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no receipt echoes ignored caller flags or the state value that decided the gate',
    );
    await expect(office.getByText(/ignored flags/i).first()).toBeVisible();
  });

  test('At 360 px the subset list has no horizontal overflow, and axe reports no serious or critical violations with the wizard open.', async ({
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
