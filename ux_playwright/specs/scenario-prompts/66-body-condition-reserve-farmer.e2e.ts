import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Body-condition and reserve farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the herd card with a condition badge and
 * reserve chips; the Condition screen (score, trend sparkline, history table);
 * the Reserves screen (feed days, water days, quality, freeze chip, top-up);
 * the Shortage card; the Forage desk (budget, cover days, alerts); the
 * mortality journal; the season summary.
 */
const prompt = loadPrompt('scenario-prompts/66-body-condition-reserve-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Condition score, trend and bounded history are visible for every tracked herd, with an explicit "not tracked" state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    // The herd page publishes a condition gauge...
    await expect(
      office.getByRole('region', { name: 'Condition gauge' }),
    ).toBeVisible();
    // ...but no condition score history, no trend and no "not tracked" state.
    test.fail(
      true,
      'gap: the condition gauge is a single health-percent band with no score history, no trend line or history table, and no explicit "not tracked" state',
    );
    await expect(office.getByText(/not tracked/i).first()).toBeVisible();
    await expect(office.getByText(/trend/i).first()).toBeVisible();
  });

  test('Feed and water cover days are shown with quality and frozen share before a top-up is confirmed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    // Cover days and the reserve on hand are shown...
    await expect(
      office.getByRole('region', { name: 'Reserve meters' }),
    ).toBeVisible();
    // ...but there is no quality grade, no frozen-water share and no top-up.
    test.fail(
      true,
      'gap: the reserve meters show cover days and kg/L on hand only - no reserve quality grade, no frozen-water share and no top-up sheet to confirm',
    );
    await expect(office.getByText(/frozen/i).first()).toBeVisible();
    await expect(office.getByText(/quality/i).first()).toBeVisible();
  });

  test('A shortage-tier change names affected heads and production loss, or states that the engine does not publish them.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await expect(
      office.getByRole('region', { name: 'Condition gauge' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no shortage-tier readout on the herd page, so no tier change names affected heads or production loss, and no unavailable reason is stated',
    );
    await expect(office.getByText(/shortage tier/i).first()).toBeVisible();
  });

  test("A top-up before a freeze changes the next Night's survival and the journal records it.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await expect(
      office.getByRole('region', { name: 'Reserve meters' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the herd card has no top-up action, so a top-up before a freeze can neither change the next Night nor leave a journal line',
    );
    await expect(office.getByRole('button', { name: /top up/i })).toBeVisible();
  });

  test('A forage budget set from the desk reaches the cover-day alert.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The Forage/Pasture card is on the desk...
    await expect(office.getByText('Pasture', { exact: true }).first()).toBeVisible();
    // ...but it has no budget input and no cover-day alert.
    test.fail(
      true,
      'gap: the Pasture card has no forage budget input and no cover-day alert, so a budget cannot reach an alert',
    );
    await expect(office.getByText(/forage budget/i).first()).toBeVisible();
  });

  test('Condition rebound after intervention is visible in history.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await expect(
      office.getByRole('region', { name: 'Condition gauge' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no condition history at all, so a rebound after intervention cannot be read',
    );
    await expect(office.getByText(/condition history/i).first()).toBeVisible();
  });

  test('Cull value never implies a condition adjustment the engine does not apply.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await office.getByRole('tab', { name: 'Sell' }).click();
    // The Sell tab keeps a Cull quote block...
    await expect(
      office.getByRole('region', { name: 'Cull quote' }),
    ).toBeVisible();
    // ...but it never says whether condition adjusted the quote.
    test.fail(
      true,
      'gap: the Cull quote block is a linked-record list with no condition-adjustment line, so a player cannot tell whether condition moved the value',
    );
    await expect(
      office.getByText(/not condition-adjusted|condition adjustment/i),
    ).toBeVisible();
  });

  test('The season summary separates technical support from economic viability.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Animals desk has no herd season summary separating technical support from economic viability',
    );
    await expect(
      office.getByRole('region', { name: /season summary/i }),
    ).toBeVisible();
  });

  test("The top-up form uses a feed-lot picker and a kg stepper bounded by the lot's available quantity, with cover days shown beside it.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await expect(
      office.getByRole('region', { name: 'Reserve meters' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no top-up form, so no feed-lot picker, no bounded kg stepper and no cover-days readout beside it',
    );
    await expect(office.getByRole('spinbutton', { name: /kg/i })).toBeVisible();
  });

  test("The top-up receipt - kg, cost, cover before -> after - stays in the sheet until dismissed, and the Night's settled result follows it.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await expect(
      office.getByRole('region', { name: 'Reserve meters' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no top-up can be made, so there is no receipt with kg, cost and cover before -> after, and no Night result to follow it',
    );
    await expect(office.getByText(/takes effect tonight/i).first()).toBeVisible();
  });

  test('A missing tier or usable-litres value shows "unavailable", never "full" or zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await expect(
      office.getByRole('region', { name: 'Reserve meters' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: an empty reserve renders as 0 days and 0 kg on hand with no "not published" or "unavailable" wording, and there is no tier readout at all',
    );
    await expect(office.getByText(/reserve not published/i).first()).toBeVisible();
  });

  test('At 360 px the reserves sheet has no horizontal overflow, and axe reports no serious or critical violation on the herd card or sheet.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await expect(
      office.getByRole('region', { name: 'Condition gauge' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no reserves sheet; the herd card shows meters only, so the sheet cannot be measured at 360 px or axe-scanned as a sheet',
    );
    await expect(
      office.getByRole('region', { name: /reserves sheet/i }),
    ).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });
});
