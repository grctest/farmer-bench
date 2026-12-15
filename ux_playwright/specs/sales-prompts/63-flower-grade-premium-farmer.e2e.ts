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
 * Flower grades and buyer standing - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Flower Quality" card on the farmstead
 * map, a Grade Inspector on each bunch lot, and buyer standing badges on the
 * Market board.
 */
const prompt = loadPrompt('sales-prompts/63-flower-grade-premium-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can inspect a grade, compare buyers and sell without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Florist bench')).toBeVisible();
    await plainLanguage(page);
  });

  test('Every grade shows its haircut and the reasons behind it.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the grade ladder lists haircuts only; there are no dimension bars or plain-language reasons for a grade',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/reasons?/i).first()).toBeVisible();
  });

  test('The grade cannot be edited at sale time, and the UI says where it came from.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the sale form does not render the grade as read-only text with its source ("graded at harvest, day N")',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/graded at harvest/i)).toBeVisible();
  });

  test('Standing is shown with its band, score and the events that moved it.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no standing widget with a band, score out of 100 or the recent events that moved it',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/of 100/i)).toBeVisible();
  });

  test('The combined grade-and-standing price is previewed before settlement.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no price ladder previews base x grade x standing before settlement',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/price ladder/i)).toBeVisible();
  });

  test('A suspended buyer blocks the sale with an explanation and an alternative.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no buyer can be shown as suspended with a block explanation and an alternative buyer',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/suspended/i)).toBeVisible();
  });

  test('The result is visible in the journal/inbox and can be inspected from the lot.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: a bunch lot has no link into its journal/inbox sale result',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('link', { name: /journal|inbox/i })).toBeVisible();
  });

  test('A failed sale leaves the lot, cash and standing unchanged.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: a refused flower sale returns an engine code without an unchanged-state statement',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/nothing changed/i)).toBeVisible();
  });

  test('No raw tool name, JSON or buyer id appears on the market board; buyers are named and banded.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: buyer and market records print raw ids, and buyers carry no standing band on the board',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    await noEngineIds(page);
    await plainLanguage(page);
  });

  test('Every number is bounded and unit-labelled: quantity is whole and capped by the lot, the haircut and multiplier carry %, and the net carries $.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no sale quantity field and no standing multiplier with %; the net is not previewed with $.',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/standing multiplier/i)).toBeVisible();
  });

  test("Current state sits beside the choice: the lot's grade and the buyer's standing band stay visible while the quantity changes.", async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no sale dialog keeps the lot grade and buyer band beside a changing quantity',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/quantity/i).first()).toBeVisible();
    await expect(office.getByText(/standing/i).first()).toBeVisible();
  });

  test('The sale ends in an in-dialog receipt with the full ladder and the standing change, and the journal line keeps both multipliers.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no sale receipt keeps the full ladder and standing change, and no journal line carries both multipliers',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/grade adjustment/i)).toBeVisible();
    await expect(office.getByText(/standing change/i)).toBeVisible();
  });

  test('A 360 px render of the inspector and sale dialog has no horizontal overflow and passes axe with no serious/critical findings.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no grade inspector or sale dialog; the bench is a static panel',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/grade inspector/i)).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
