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
 * Holiday flower demand - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Flower Market" card with a mini price
 * sparkline and holiday badges, a Season Planner screen, and suggestion cards
 * ("Mother's Day is 9 days out - start cutting").
 */
const prompt = loadPrompt('sales-prompts/64-flower-holiday-demand-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can see a holiday window, plan a cut and sell into it without reading JSON or a tool name.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no holiday calendar, season planner or holiday-window sale path',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/holiday/i)).toBeVisible();
  });

  test('The price chart marks holidays and shows the forecast band separately from actual closes.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no flower price chart exists with holiday markers, a forecast band and actual closes',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/forecast band/i)).toBeVisible();
  });

  test('Daily capacity is visible and enforced, with a clear message when it is reached.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no daily bunch capacity strip or capacity-reached message',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/capacity/i).first()).toBeVisible();
  });

  test('Unsold perishable stock shows a warning and is written down rather than kept at full value.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no held-stock panel warns about wilting or posts a write-down.',
    );
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/write-down|written down/i)).toBeVisible();
  });

  test('A player-entered price has no effect, and the UI says so.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no surface says the market quote is the settled price and a typed price is ignored.',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/price comes from the market/i)).toBeVisible();
  });

  test('The realized sale appears in the journal/inbox with price versus forecast.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the journal shows no realized-versus-forecast comparison.',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/realized/i)).toBeVisible();
  });

  test('A failed sale or spoiled lot is explained and visible.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: a failed flower sale leaves an engine code without an explanation, and a spoiled lot has no visible loss line.',
    );
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/spoiled|spoilage/i).first()).toBeVisible();
  });

  test('Workers needed for a holiday spike are shown with their cost.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no holiday staffing estimate or overtime cost is shown.',
    );
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/overtime/i)).toBeVisible();
  });

  test('No raw tool name, JSON or market id appears on the chart or sale dialog; the unit is always "bunches".', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: market records print raw ids and no chart or sale dialog labels the unit "bunches" everywhere.',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    await noEngineIds(page);
    await plainLanguage(page);
  });

  test('Every number is bounded and unit-labelled: quantity is capped by the lot and the daily capacity, the quote carries $/bunch, and the band is tagged "(estimate)".', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no sale quantity field, no $/bunch quote and no "(estimate)" band tag.',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/\$\/bunch|per bunch/i)).toBeVisible();
  });

  test("Current state sits beside the choice: capacity sold versus limit and the lot's vase days are visible in the sale dialog.", async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no sale dialog shows capacity sold versus limit and the lot vase days together.',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/vase days/i)).toBeVisible();
  });

  test('The sale ends in an in-dialog receipt that sets the realized price next to the forecast band.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no sale receipt compares the realized price with the forecast band.',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/forecast band/i)).toBeVisible();
  });

  test('A 360 px render of the market card and sale dialog has no horizontal overflow and passes axe with no serious/critical findings.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no market card or sale dialog; the Market desk is a records list.',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/flower market/i)).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
