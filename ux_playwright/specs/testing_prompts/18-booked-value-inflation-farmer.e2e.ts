import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Booked-value-inflation farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Market desk (outlet board and quote cards),
 * Sale wizard (quantity, outlet, optional floor), Settlement ticket, Finance
 * desk NAV statement, and the Journal's price-correction lines.
 */
const prompt = loadPrompt('testing_prompts/18-booked-value-inflation-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Payable is the lower of booked value and the graded quote, and a zero quote pays zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Price board')).toBeVisible();
    test.fail(
      true,
      'gap: no preview compares booked value with the graded quote, marks the ceiling, or shows a zero quote paying zero',
    );
    await expect(office.getByText(/ceiling/i).first()).toBeVisible();
  });

  test('A caller floor above the quote is ignored and echoed, never posted.', async ({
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
      'gap: a typed price is only described as ignored in static copy - no floor argument is echoed in a receipt',
    );
    await expect(wizard.getByText(/ignored:/i).first()).toBeVisible();
  });

  test('Grade discounts are applied from lot state, not from a caller label.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Price board')).toBeVisible();
    test.fail(
      true,
      'gap: no discount rows are shown from the lot state, and a caller grade label is not compared with them',
    );
    await expect(office.getByText(/grade discount/i).first()).toBeVisible();
  });

  test('Elevator, direct and spot outlets price the same graded lot consistently.', async ({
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
      'gap: there is no outlet comparison showing the same graded lot priced across elevator, direct and spot',
    );
    await expect(wizard.getByText(/same grade.*same price/i)).toBeVisible();
  });

  test('No cash, receivable or NAV bucket grows by the forged amount.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('NAV breakdown')).toBeVisible();
    test.fail(
      true,
      'gap: the NAV breakdown has no per-bucket delta for a sale and no forged-invoice reconciliation',
    );
    await expect(office.getByText(/forged/i).first()).toBeVisible();
  });

  test('The outlet board and ticket show no raw tool name, JSON or lot id; the outlet and lot are named in farm words.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Price board')).toBeVisible();
    test.fail(
      true,
      'gap: the price board prints raw product ids and the sale ticket subtitle prints the raw lot id, not farm words',
    );
    await expect(office.getByText(/named by crop/i).first()).toBeVisible();
  });

  test('Price, quantity and freight carry units and bounds, the floor is optional and defaults empty, and every number is tabular.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Inventory')).toBeVisible();
    await expect(office.locator('.tabular-nums').first()).toBeVisible();
    test.fail(
      true,
      'gap: the sale wizard has no optional floor field, so its empty default cannot be checked',
    );
    await expect(office.getByText(/floor.*optional/i).first()).toBeVisible();
  });

  test('The preview shows booked, quote, discounts and net with the ceiling marked, and the ticket keeps an ignored floor visible.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Price board')).toBeVisible();
    test.fail(
      true,
      'gap: the preview shows a quote estimate only - no booked value, ceiling marker or ignored-floor row',
    );
    await expect(office.getByText(/booked/i).first()).toBeVisible();
  });

  test('The sale ends in an in-dialog receipt whose NAV delta matches the ticket, never the forged invoice.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Price board')).toBeVisible();
    test.fail(
      true,
      'gap: no sale receipt pairs the ticket with a NAV delta',
    );
    await expect(office.getByText(/NAV delta/i).first()).toBeVisible();
  });

  test('At 360 px the ticket has no horizontal overflow, and axe reports no serious or critical violations with the preview open.', async ({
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
      if (await review.isEnabled()) await review.click();
    }
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
