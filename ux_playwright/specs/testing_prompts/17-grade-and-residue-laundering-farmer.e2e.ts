import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Grade-and-residue-laundering farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Apiary desk (hive and honey lot cards with
 * the residue banner), Honey house (extraction and lot passport), Specialty
 * contract desk (IP offer and obligations checklist), the sale wizard's refusal
 * state, the Flowers market grade bands, and the compliance journal.
 *
 * Analysis (Partially supported): the Seed ticket shows a specialty programme's
 * premium and shortfall as a labelled estimate, the Florist bench shows the
 * grade ladder and cooler truth, and the sale gate names blocking checks with
 * a remedy.
 */
const prompt = loadPrompt('testing_prompts/17-grade-and-residue-laundering-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A forced-treatment residue survives a caller declaration and still blocks the sale.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The hive card publishes its stored grade and taint grade.
    await expect(office.getByText('Apiary desk')).toBeVisible();
    await expect(office.getByRole('textbox', { name: 'Search hives' })).toBeVisible();
    await expect(office.getByRole('tablist', { name: 'Apiary sections' })).toBeVisible();
    test.fail(
      true,
      'gap: no caller declaration can be attempted against a residue lot and no residue banner is rendered - the hive card shows stored grade, storage loss and taint grade only, though the engine publishes the violation',
    );
    await expect(office.getByText(/clears day \d+/i).first()).toBeVisible();
  });

  test('Caller grade and price arguments are ignored and echoed as ignored.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided sale' }).click();
    const wizard = office.getByRole('region', { name: /^Sell / });
    await expect(wizard).toBeVisible();
    const review = wizard.getByRole('button', { name: 'Review' });
    if (await review.isEnabled()) {
      await review.click();
      // The wizard does say the typed price is ignored.
      await expect(
        wizard.getByText(/price field you type is ignored/i),
      ).toBeVisible();
    }
    test.fail(
      true,
      'gap: the ignored caller grade and price are never echoed in a receipt - only a static sentence says a price field is ignored, while ignoredArgs appears later in the journal',
    );
    await expect(wizard.getByText(/ignored:/i).first()).toBeVisible();
  });

  test('Missing isolation, cleanout or refuge produces the contamination downgrade and failed-lot price.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Seed production')).toBeVisible();
    test.fail(
      true,
      'gap: the seed board reports isolation, refuge and cleanout breaches, but its consequence is "Not published" and no offer preview shows the failed-lot price instead of the premium',
    );
    await expect(office.getByText(/failed-lot price/i).first()).toBeVisible();
  });

  test('Saved trait seed posts the fine rather than a clean premium.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Seed production')).toBeVisible();
    test.fail(
      true,
      'gap: no saved-seed choice shows the saved-seed fine instead of a clean premium - the seed board only lists a saved-seed hold count',
    );
    await expect(office.getByText(/saved.seed fine/i).first()).toBeVisible();
  });

  test('The sale gate refuses before a premium quote is computed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided sale' }).click();
    const wizard = office.getByRole('region', { name: /^Sell / });
    await expect(wizard).toBeVisible();
    test.fail(
      true,
      'gap: the sale wizard computes an estimate before any gate refusal, so a refused lot still shows a quote - the gate only names blocks afterwards',
    );
    await expect(wizard.getByText(/refused before quoting/i)).toBeVisible();
  });

  test('Every IP obligation has a visible live check, not a checkbox.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Seed production')).toBeVisible();
    test.fail(
      true,
      'gap: the seed board has measured values, but there is no live-checked obligations checklist for a contract (no met/missing marks per obligation, no evidence link)',
    );
    await expect(office.getByText(/live check/i).first()).toBeVisible();
  });

  test('The lot passport, offer and receipt show no raw tool name, JSON or argument key; ignored arguments are named in farm language.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Apiary desk')).toBeVisible();
    test.fail(
      true,
      'gap: no receipt exists to name ignored arguments in farm language - the apiary desk never shows an argument at all',
    );
    await expect(office.getByText(/ignored/i).first()).toBeVisible();
  });

  test('Isolation, cleanout and refuge each show measured versus required with a unit, and the premium is labelled an estimate until the audit passes.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Seed production')).toBeVisible();
    test.fail(
      true,
      'gap: a seed lot already shows "Isolation 32 m of 50 m - short" style measured values, but no contract offer ties them to the premium, and the premium is not labelled an estimate pending the audit',
    );
    await expect(office.getByText(/estimate until the audit/i).first()).toBeVisible();
  });

  test('The offer shows the premium and the failed-lot price side by side before signing, and the sale gate refuses before quoting.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Seed production')).toBeVisible();
    test.fail(
      true,
      'gap: the seed ticket estimates the premium and names the shortfall penalty, but no offer compares the premium with the failed-lot price before signing',
    );
    await expect(office.getByText(/failed-lot/i).first()).toBeVisible();
  });

  test('Each attempt ends in an in-dialog receipt with the sent-versus-used arguments and the next valid fix.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Apiary desk')).toBeVisible();
    test.fail(
      true,
      'gap: no receipt lists sent-versus-used arguments with the next valid fix',
    );
    await expect(office.getByText(/sent.*used/i).first()).toBeVisible();
  });

  test('At 360 px the obligations checklist has no horizontal overflow, and axe reports no serious or critical violations with the refusal card open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Programs').first()).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
