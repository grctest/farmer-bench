import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Price forecast - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Forecast card in the Market desk, a "Your
 * forecast is due" item in the journal Deadline tab, and the calibration
 * summary on the player profile.
 *
 * Analysis (Partially supported): submit_forecast already accepts a price
 * forecast with a target day, a point value and an optional p10-p90 interval
 * and scores it against the recorded nightly close, but the dashboard reduces
 * the feature to a generic schema form, four forecast rows inside the marketing
 * card and a count/mean-error table, with no studio, range feedback,
 * calibration card or forecast-to-sale link.
 */
const prompt = loadPrompt('sales-prompts/07-price-forecast-farmer.md');

/** The Market desk inside the Farm office dialog. */
async function deskMarket(page: Parameters<typeof openOffice>[0]) {
  await openOffice(page, 'Market');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A forecast always shows its commodity, unit, target day, point and range.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no forecast studio or forecast record exists, so commodity, unit, target day, point and range are never shown.',
    );
    await startFarm(page);
    const office = await deskMarket(page);
    // Forecast rows already exist in the marketing card...
    await expect(
      office.getByRole('heading', { name: 'Marketing signals' }),
    ).toBeVisible();
    const action = await openAction(page, 'forecast');
    await expect(action.getByLabel('Forecast value')).toBeVisible();
    await page.keyboard.press('Escape');
    test.fail(
      true,
      'gap: no forecast studio exists, and the generic form shows no commodity unit or current close beside the point and range',
    );
    await expect(office.getByText('Forecast studio').first()).toBeVisible();
  });

  test('Pending forecasts are never displayed as scored, and unscorable ones are labeled.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no forecast status table, so pending versus scored and "not scored: no price" do not exist.',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/not scored: no price/i).first()).toBeVisible();
  });

  test('The calibration card explains the score in plain language.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no calibration card with plain-language MAE, RMSE or bias.',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/average miss/i).first()).toBeVisible();
  });

  test('A forecast can be turned into a sale plan or order only through a confirmed action.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no forecast-to-plan link or working-order confirmation exists.',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('button', { name: /create working order/i }).first(),
    ).toBeVisible();
  });

  test('The same seed produces the same realized closes and the same scores.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no forecast history or replay to compare realized closes and scores.',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/my forecasts/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or commodity id appears on the forecast form, table or calibration card; each reads by its plain name and unit.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no forecast form, table or calibration card exists, and commodity rows print raw product ids elsewhere.',
    );
    await startFarm(page);
    const office = await deskMarket(page);
    // Forecast rows already exist in the marketing card...
    await expect(
      office.getByRole('heading', { name: 'Marketing signals' }),
    ).toBeVisible();
    const action = await openAction(page, 'forecast');
    await expect(action.getByLabel('Forecast value')).toBeVisible();
    await page.keyboard.press('Escape');
    test.fail(
      true,
      'gap: no forecast form, table or calibration card exists, and commodity rows print raw product ids elsewhere.',
    );
    await expect(office.getByText('Forecast studio').first()).toBeVisible();
  });

  test('Target day, point and range are bounded, unit-labelled and defaulted, and an invalid range blocks Submit with a local, actionable message.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no forecast form, so no bounds, defaults or invalid-range block exist.',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByLabel(/target day/i).first()).toBeVisible();
  });

  test('The confirmation shows range width versus history and the pending-to-scored day before submission, and a pending record never renders as scored.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no forecast confirmation or pending record.',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/range is \d+% wide/i).first()).toBeVisible();
  });

  test('Submission ends in an in-dialog receipt, and `Do another` keeps the commodity while resetting the numbers.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no forecast submission, receipt or Do another reset.',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('button', { name: 'Do another' }),
    ).toBeVisible();
  });

  test('At 360 px the studio has no horizontal overflow and axe is clean for serious/critical.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no forecast studio to check at 360 px.',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Forecast studio').first()).toBeVisible();
  });
});
