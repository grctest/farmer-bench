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
 * Oilseed sunflower vs ornamental bunches - gameplay UX prompt
 *
 * Where it appears (Guided Farm): two cards on the farmstead map - "Sunflower
 * Seed" and "Sunflower Flowers" - and a Unit Helper chip wherever a sunflower
 * lot is shown.
 */
const prompt = loadPrompt('sales-prompts/65-oilseed-sunflower-buyer-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can tell an oilseed lot from an ornamental lot by the unit and product name alone.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there are no separate Sunflower Seed and Sunflower Flowers cards, and lot rows carry no unit chip',
    );
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Sunflower Seed/i)).toBeVisible();
    await expect(office.getByText(/Sunflower Flowers/i)).toBeVisible();
  });

  test('The sale dialog always names the unit and the price basis.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no sale dialog names the lot unit in its header or the quote basis ($/lb versus $/bunch)',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/per pound|\/lb/i)).toBeVisible();
  });

  test("An outlet that cannot accept the lot's unit refuses it with a redirect, and no cash moves.", async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: mismatched outlets are not disabled with a unit reason, and no mismatch card offers a redirect.',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/takes bunches, this lot is in pounds/i)).toBeVisible();
  });

  test('A lot cannot be paid twice through two outlets.', async ({ page }) => {
    test.fail(
      true,
      'gap: there is no sold-lot mark or cross-outlet settlement guard to show.',
    );
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/already sold/i)).toBeVisible();
  });

  test('Each product card shows inventory, quote and the matching buyer.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the two product cards do not exist; no inventory, quote or matching buyer is grouped per product.',
    );
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/best outlet/i)).toBeVisible();
  });

  test('The settlement appears in the journal/inbox and can be inspected from the lot.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: a sunflower lot has no link into its settlement in the journal/inbox.',
    );
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('link', { name: /journal|inbox/i })).toBeVisible();
  });

  test('A failed sale leaves the lot unchanged.', async ({ page }) => {
    test.fail(
      true,
      'gap: a refused sale returns an engine code without an unchanged-lot statement.',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/nothing changed/i)).toBeVisible();
  });

  test('No raw tool name, JSON or product id appears on the lot row or sale dialog; the product and unit are words.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: storage records print raw ids and unit information is not rendered as words on a lot row.',
    );
    await startFarm(page);
    await openOffice(page, 'Storage');
    await noEngineIds(page);
    await plainLanguage(page);
  });

  test('Every quote is unit-labelled ($/lb or $/bunch) and the quantity is bounded by the lot in its own unit.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no quote carries a $/lb or $/bunch basis and no quantity field is bounded by the lot unit.',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/\$\/lb|\$\/bunch|per pound|per bunch/i)).toBeVisible();
  });

  test("The matching outlet is preselected from the lot's product and unit, and mismatched outlets are disabled with a visible reason.", async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: outlets are not filtered or disabled by the lot product and unit; no reason is shown.',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/unit mismatch/i)).toBeVisible();
  });

  test('The sale ends in an in-dialog receipt naming the unit, the quote basis and the net, with the remaining lot balance.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no settlement receipt names the unit and quote basis with the remaining lot balance.',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/remaining/i).first()).toBeVisible();
  });

  test('A 360 px render of the lot view and sale dialog has no horizontal overflow and passes axe with no serious/critical findings.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no sunflower lot view or sale dialog; only the generic records desks exist.',
    );
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/sunflower/i)).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
