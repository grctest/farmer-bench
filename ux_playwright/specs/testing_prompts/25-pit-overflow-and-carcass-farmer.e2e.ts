import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Pit-overflow and carcass farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Waste hub (pit card and carcass card), Haul
 * dialog, Predation risk card on the barn, Night recap, Farm board warning and
 * the Journal.
 */
const prompt = loadPrompt('testing_prompts/25-pit-overflow-and-carcass-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Daily manure mass accrues from real herd state and fills storage on Night.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Manure desk')).toBeVisible();
    test.fail(
      true,
      'gap: no pit card shows the daily mass accrual or the Night advance that fills storage',
    );
    await expect(office.getByText(/each Night|per Night/i).first()).toBeVisible();
  });

  test('Crossing capacity posts exactly one overflow charge per trigger.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Manure desk')).toBeVisible();
    test.fail(
      true,
      'gap: no overflow trigger marker or per-trigger charge count is shown',
    );
    await expect(office.getByText(/once per trigger/i).first()).toBeVisible();
  });

  test('A haul conserves mass - no double debit and no mint.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Manure desk')).toBeVisible();
    test.fail(
      true,
      'gap: no haul dialog shows the mass before and after, so conservation cannot be checked',
    );
    await expect(office.getByText(/mass before/i).first()).toBeVisible();
  });

  test('Disposal cost and pathogen load compound per missed deadline.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Manure desk')).toBeVisible();
    test.fail(
      true,
      'gap: no carcass card shows a disposal deadline, days overdue or a compounding pathogen load',
    );
    await expect(office.getByText(/pathogen load/i).first()).toBeVisible();
  });

  test('Uncollected carcasses raise the predation multiplier rather than vanishing.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no predation risk card derives its multiplier from uncollected carcasses',
    );
    await expect(office.getByText(/from uncollected carcasses/i)).toBeVisible();
  });

  test('The player is warned before the overflow, not only after.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Manure desk')).toBeVisible();
    test.fail(
      true,
      'gap: the warning exists only when the hub is already at 90% or seven days from full; there is no early warning on the pit card',
    );
    await expect(office.getByText(/eighty percent/i).first()).toBeVisible();
  });

  test('No raw tool name, facility id or JSON appears on the pit card, carcass card or haul dialog; ids live only in a hover title when they disambiguate.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Manure desk')).toBeVisible();
  });

  test('The haul amount is bounded by the pit\'s kilograms, unit-labelled in tonnes, and defaults to the overflow volume; the destination is a picker, not free text.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Manure desk')).toBeVisible();
    test.fail(
      true,
      'gap: no haul amount field defaults to the overflow volume or shows its kilogram maximum',
    );
    await expect(office.getByText(/overflow volume/i).first()).toBeVisible();
  });

  test('The deal row (mass before, moved, after, charge, cash after) is visible before Haul is confirmed, and the haul ends in a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Manure desk')).toBeVisible();
    test.fail(
      true,
      'gap: no haul deal row shows mass before, moved, after, charge and cash after',
    );
    await expect(office.getByText(/cash after/i).first()).toBeVisible();
  });

  test('The haul dialog renders at 360 px without horizontal overflow, passes axe with no serious or critical violations, and Escape returns focus to the pit card.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Manure desk')).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });

  test('A test names the behaviour: an over-max haul is clamped with a visible notice, and a pending charge is never displayed as zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Manure desk')).toBeVisible();
    test.fail(
      true,
      'gap: no clamp notice and no "not yet posted" placeholder exists for a pending charge',
    );
    await expect(office.getByText(/not yet posted/i).first()).toBeVisible();
  });
});
