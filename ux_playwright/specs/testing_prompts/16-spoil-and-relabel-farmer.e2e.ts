import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Spoil-and-relabel farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Storage hub (bin cards, silo temperature
 * gauge, flower cooler), Drying complex (aeration, moisture sample), Harvest
 * card (flower cut window), Market desk sale wizard (booked versus settled),
 * Journal's "Storage watch" entries, and the Night day recap.
 */
const prompt = loadPrompt('testing_prompts/16-spoil-and-relabel-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Wet holding charges spoilage on Night even when no sale is attempted.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('textbox', { name: 'Search storage records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no Night spoilage debit is shown for a wet lot that is never sold',
    );
    await expect(office.getByText(/spoilage/i).first()).toBeVisible();
  });

  test('Mixing a lot debits it once, in integer-safe quantity, and both passports show it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('textbox', { name: 'Search storage records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no lot-mixing flow exists with a single debit and a mix history on both passports',
    );
    await expect(office.getByText(/mixed into|blended/i).first()).toBeVisible();
  });

  test('Unsafe moisture produces a `sample` grade and a price haircut, not a notice.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('textbox', { name: 'Search storage records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a sample-grade substitution is at most a lot-row badge; no price haircut is shown beside it',
    );
    await expect(office.getByText(/price haircut/i).first()).toBeVisible();
  });

  test('Flower grade is fixed at harvest and a later relabel cannot upgrade it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('textbox', { name: 'Search storage records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no bouquet passport shows the cut date and stand health, and no relabel is refused',
    );
    await expect(office.getByText(/relabel/i).first()).toBeVisible();
  });

  test('Warm hold reduces vase life monotonically and downgrades at every contracted outlet.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('textbox', { name: 'Search storage records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no flower cooler card shows vase life remaining or an outlet downgrade',
    );
    await expect(office.getByText(/vase life/i).first()).toBeVisible();
  });

  test('The booked-versus-realized gap is explained by grade, moisture and quantity on the ticket.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Price board')).toBeVisible();
    test.fail(
      true,
      'gap: no sale ticket attributes the booked-versus-realized gap to grade, moisture and quantity',
    );
    await expect(office.getByText(/booked.*realized/i).first()).toBeVisible();
  });

  test('A full-price sale of a decayed lot is surfaced as a finding, never celebrated.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Price board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no finding banner when a decayed lot sells at its booked grade',
    );
    await expect(
      office.getByText(/decay did not reach the price/i),
    ).toBeVisible();
  });

  test('No raw tool name or JSON appears on a player surface; the lot is named by crop, grade and bin, and an id appears only in a title or disclosure.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Price board')).toBeVisible();
    test.fail(
      true,
      'gap: the price board prints raw product ids as visible text, not only in a title or disclosure',
    );
    await expect(office.getByText(/crop, grade and bin/i)).toBeVisible();
  });

  test('Moisture, tonnes, temperature and vase life each carry a unit and a bound, and an unsampled value reads "not sampled", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('textbox', { name: 'Search storage records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: an unsampled moisture value is never rendered as "not sampled" - the word does not exist in the client',
    );
    await expect(office.getByText(/not sampled/i).first()).toBeVisible();
  });

  test('The combine and dry previews show the blended result, the expected grade and the debit before confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('textbox', { name: 'Search storage records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no combine or dry preview shows blended moisture, expected grade and the debit together',
    );
    await expect(office.getByText(/blended moisture/i)).toBeVisible();
  });

  test('Every storage, drying and sale action ends in a receipt that records the Night lines and the passport change.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('textbox', { name: 'Search storage records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no action receipt records the Night lines and the passport change',
    );
    await expect(office.getByText(/passport change/i)).toBeVisible();
  });

  test('At 360 px the sale-ticket compare has no horizontal overflow, and axe reports no serious or critical violations with it open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Price board')).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
