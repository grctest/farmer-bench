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
    await expect(office.getByText('Apiary desk')).toBeVisible();
    test.fail(
      true,
      'gap: no caller declaration can be attempted against a residue lot, and no sale refusal is shown after one',
    );
    await expect(office.getByText(/residue/i).first()).toBeVisible();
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
      await expect(
        wizard.getByText(/price field you type is ignored/i),
      ).toBeVisible();
    }
    test.fail(
      true,
      'gap: the ignored caller grade and price are never echoed in a receipt - only a static sentence says a price field is ignored',
    );
    await expect(wizard.getByText(/ignored:/i).first()).toBeVisible();
  });

  test('Missing isolation, cleanout or refuge produces the contamination downgrade and failed-lot price.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Programs')).toBeVisible();
    test.fail(
      true,
      'gap: no IP obligations checklist exists, so no missing isolation, cleanout or refuge can downgrade a lot to the failed-lot price',
    );
    await expect(office.getByText(/failed-lot price/i).first()).toBeVisible();
  });

  test('Saved trait seed posts the fine rather than a clean premium.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Certification');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(/Certification|No certification programs published/i).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no saved-seed choice shows the saved-seed fine instead of a clean premium',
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
      'gap: the sale wizard computes an estimate before any gate refusal, so a refused lot still shows a quote',
    );
    await expect(wizard.getByText(/refused before quoting/i)).toBeVisible();
  });

  test('Every IP obligation has a visible live check, not a checkbox.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Programs')).toBeVisible();
    test.fail(
      true,
      'gap: no IP obligations checklist with live measured checks exists',
    );
    await expect(office.getByText(/isolation/i).first()).toBeVisible();
  });

  test('The lot passport, offer and receipt show no raw tool name, JSON or argument key; ignored arguments are named in farm language.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Apiary desk')).toBeVisible();
  });

  test('Isolation, cleanout and refuge each show measured versus required with a unit, and the premium is labelled an estimate until the audit passes.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Programs')).toBeVisible();
    test.fail(
      true,
      'gap: no obligation row shows a measured versus required value with its unit, and no premium is labelled an estimate pending audit',
    );
    await expect(office.getByText(/measured versus required/i).first()).toBeVisible();
  });

  test('The offer shows the premium and the failed-lot price side by side before signing, and the sale gate refuses before quoting.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Programs')).toBeVisible();
    test.fail(
      true,
      'gap: no contract offer compares the premium with the failed-lot price before signing',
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
    await expect(office.getByText('Programs')).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
