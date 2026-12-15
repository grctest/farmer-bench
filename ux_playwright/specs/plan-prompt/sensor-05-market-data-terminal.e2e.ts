import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Market-data terminal - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Marketing card with advice reads and a
 * "terminal-backed" chip; a report-day calendar; a sale preview showing the
 * capped advice shift.
 *
 * Analysis (Partially supported): the marketing signals card already shows an
 * advice value with its band, accuracy, bias and a stale flag, and the engine
 * already publishes the terminal's sensor multiplier, before/after bands and
 * the 1% sale cap, but the dashboard reads none of those, has no terminal
 * coverage view, and the guided sale estimate never shows the advice shift it
 * will feed into settlement.
 */
const prompt = loadPrompt('plan-prompt/sensor-05-market-data-terminal.md');

/** Open the Info desk on the sensors tab. */
async function openSensors(page: Page): Promise<Locator> {
  await openOffice(page, 'Info');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await office.getByRole('tab', { name: /Sources & plans/ }).click();
  await expect(office.getByText('My sensors')).toBeVisible();
  return office;
}

/** Open the Market desk in the Farm Office. */
async function openMarket(page: Page): Promise<Locator> {
  await openOffice(page, 'Market');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.locator('dl[aria-label="Desk key figures"]'),
  ).toBeVisible();
  return office;
}

/** Open the sensor purchase form from the tool index. */
async function openBuySensor(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: 'More tools' }).click();
  const index = page.getByRole('dialog', { name: 'All farm tools' });
  await index.getByRole('textbox', { name: 'Search tools' }).fill('buy_sensor');
  await index.locator('ul button').first().click();
  const action = page
    .getByRole('dialog')
    .filter({ has: page.getByRole('button', { name: 'Review' }) });
  await expect(action).toBeVisible();
  return action;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can buy and install a farm-wide terminal without picking a field, and without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openBuySensor(page);
    await expect(action.getByLabel('Sensor')).toBeVisible();
    test.fail(
      true,
      'gap: the field picker stays visible for a farm-wide terminal and there is no named terminal card to buy from - the only entry is the raw buy_sensor form',
    );
    await action.getByLabel('Sensor').fill('market_terminal');
    await expect(action.getByLabel('Field')).toBeHidden();
  });

  test('Covered advice reads show a tighter band and a terminal-backed label; uncovered sources do not.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openSensors(page);
    await expect(
      office.getByRole('heading', { name: 'Source catalog' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no advice read carries a terminal-backed label, and no covered/uncovered distinction is shown as a tighter or unchanged band - the published multiplier and before/after bands are never rendered',
    );
    await expect(page.getByText(/terminal-backed/i).first()).toBeVisible();
  });

  test('The sale preview shows the capped advice shift and an "advice, not price" disclaimer.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openMarket(page);
    await expect(office.getByText('Futures curve')).toBeVisible();
    test.fail(
      true,
      'gap: the sale preview prices from the lot quote only - no capped advice shift and no "advice, not price" disclaimer is rendered',
    );
    await expect(office.getByText(/advice, not price/i).first()).toBeVisible();
  });

  test('The terminal changes a real timing decision and the active feed is observable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openMarket(page);
    await expect(office.getByText('Market records')).toBeVisible();
    test.fail(
      true,
      'gap: no report-day calendar or active-feed indicator exists, so no timing decision can be shown as changed by the terminal',
    );
    await expect(office.getByText(/report day/i).first()).toBeVisible();
  });

  test('A duplicate purchase is refused without taking cash.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openBuySensor(page);
    await expect(action.getByLabel('Sensor')).toBeVisible();
    test.fail(
      true,
      'gap: the purchase form cannot prevent or explain a duplicate terminal - the refusal only exists as a tool error code and the copy is written for a field probe',
    );
    await expect(
      page.getByText(/already have a market-data terminal/i),
    ).toBeVisible();
  });

  test('The terminal persists through the year boundary, is counted once in NAV, and never becomes a price authority.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('NAV breakdown')).toBeVisible();
    test.fail(
      true,
      'gap: no terminal is ever purchased, and the NAV breakdown has no terminal line with a counted-once note - the residual is a record-field sum in the Info desk',
    );
    await expect(office.getByText(/market data terminal/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or source id appears on the marketing or sale surface; sources are named in words.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openSensors(page);
    await expect(
      office.getByText('market_terminal'),
    ).toHaveCount(0);
    test.fail(
      true,
      'gap: the terminal is never named in words on any surface - the only purchase entry is the raw tool form with catalog ids',
    );
    await expect(office.getByText(/Market data terminal/i).first()).toBeVisible();
  });

  test('The sale preview shows the engine quote, the capped shift and its source, and the "advice, not price" disclaimer before the sale.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openMarket(page);
    await expect(office.getByText('Record details')).toBeVisible();
    test.fail(
      true,
      'gap: no sale preview renders the engine quote beside a capped advice shift with its source - capBps and signalExpiry are dropped from the desk view',
    );
    await expect(office.getByText(/capped advice shift/i).first()).toBeVisible();
  });

  test('The lot is a picker and the quantity is bounded to it; no free-text id.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'More tools' }).click();
    const index = page.getByRole('dialog', { name: 'All farm tools' });
    await index.getByRole('textbox', { name: 'Search tools' }).fill('sell_product');
    await index.locator('ul button').first().click();
    const action = page
      .getByRole('dialog')
      .filter({ has: page.getByRole('button', { name: 'Review' }) });
    await expect(action).toBeVisible();
    const product = action.getByLabel('Product').first();
    await expect(product).toBeVisible();
    expect(
      await product.evaluate((element) => element.tagName),
      'the product is a picker',
    ).toBe('SELECT');
    test.fail(
      true,
      'gap: the quantity field carries no maximum bounded to the chosen lot, and the lot is not named on the form',
    );
    await expect(action.getByLabel(/quantity/i)).toHaveAttribute('max', /\d+/);
  });

  test('Uncovered and stale sources keep their published band and never show a tightened one.', async ({
    page,
  }) => {
    await startFarm(page);
    await openSensors(page);
    test.fail(
      true,
      'gap: no advice band with a stale or uncovered state is rendered on the sources surface - stale advice only appears inside the Market desk with its age and no fresh-read action',
    );
    await expect(page.getByText(/expired on day/i).first()).toBeVisible();
  });

  test('A test names the cap behaviour: advice moves the estimate by no more than the cap and never becomes the settlement price.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openMarket(page);
    await expect(office.getByText('Futures curve')).toBeVisible();
    test.fail(
      true,
      'gap: no advice shift is shown anywhere, so neither the cap nor the settlement-price boundary can be observed',
    );
    await expect(office.getByText(/1% (maximum|cap)|cap of 1%/i).first()).toBeVisible();
  });
});
