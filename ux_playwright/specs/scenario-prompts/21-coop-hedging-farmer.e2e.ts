import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Co-op and price-hedging farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Market desk with a position ribbon
 * (patronage, contracts, options, futures, reputation), the co-op card, the
 * contract book, the hedge ticket, the negotiation room and the collections
 * tray; the Settlement desk for receipts; the Grain sale wizard for delivery.
 */
const prompt = loadPrompt('scenario-prompts/21-coop-hedging-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A contract row separates futures price, basis, fees and penalty terms, and shows the delivery slot and unit requirement.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Price board')).toBeVisible();
    test.fail(
      true,
      'gap: with no contract on the book there is no contract row, and no row separates futures price, basis, fees and penalty terms or shows a delivery slot and unit requirement',
    );
    await expect(office.getByText(/delivery slot/i)).toBeVisible();
  });

  test('An option or futures ticket shows premium or margin, worst case and the liquidation rule before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Price board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no option or futures ticket on the Market desk, so premium, margin, worst case and the liquidation rule are never shown before confirm',
    );
    await expect(office.getByText(/worst case/i)).toBeVisible();
  });

  test('A margin call names the amount, the cure days and the consequence of inaction.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Price board')).toBeVisible();
    test.fail(
      true,
      'gap: no margin call surface exists; with no positions there is no amount, cure days or liquidation consequence anywhere on the desk',
    );
    await expect(office.getByText(/cure days/i)).toBeVisible();
  });

  test('The negotiation room shows rounds, expiry and the market band but never the hidden reservation price.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Price board')).toBeVisible();
    test.fail(
      true,
      'gap: the negotiation room is only reachable inside a contract book that renders when negotiations exist; on the opening farm there is no room showing rounds, expiry and the band',
    );
    await expect(office.getByText(/hidden reservation/i)).toBeVisible();
  });

  test('A buyer default is shown with its haircut, appeal path and standing effect.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Price board')).toBeVisible();
    test.fail(
      true,
      'gap: no default notice is shown with a haircut, appeal path and standing effect; the collections tray does not exist',
    );
    await expect(office.getByText(/haircut/i)).toBeVisible();
  });

  test('Co-op equity, capital calls and patronage appear in NAV once, in the correct bucket.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Co-op capital')).toBeVisible();
    await expect(office.getByText('NAV breakdown')).toBeVisible();
    test.fail(
      true,
      'gap: co-op patronage, equity and capital calls are their own panel with no bucket in the NAV breakdown, so they cannot be traced into NAV once',
    );
    await expect(office.getByText(/co-op equity in NAV/i)).toBeVisible();
  });

  test('The settlement receipt marks each line settled or estimate and matches the ledger.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('tablist', { name: 'Settlement sections' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no receipt is selected by default, so no line is marked settled or estimate and no reconciliation against the posted amount is shown',
    );
    await expect(office.getByText(/~ = estimate/)).toBeVisible();
  });

  test('No raw contract, position or tool id is shown on the Market desk; ids live only in the book\'s disclosure.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: product and record ids are printed in monospace on the open surface, with no disclosure holding them back',
    );
    await plainLanguage(page);
    await expect(office.getByText(/show ids|hide ids/i)).toBeVisible();
  });

  test('Every hedge number (strike, quantity, premium, margin) is bounded, unit-labelled and defaulted from the engine mark where safe.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Price board')).toBeVisible();
    test.fail(
      true,
      'gap: the hedge ticket does not exist, so strike, quantity, premium and margin are neither bounded nor defaulted from a mark',
    );
    await expect(
      office.getByRole('spinbutton', { name: /strike|premium|margin/i }),
    ).toBeVisible();
  });

  test('The ticket shows cash before -> after and margin after next to the confirm, and ends on an in-dialog receipt with a repeat action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Price board')).toBeVisible();
    test.fail(
      true,
      'gap: no hedge ticket exists, so cash before/after, margin after and an in-dialog receipt with a repeat action are absent',
    );
    await expect(office.getByText(/cash before/i)).toBeVisible();
  });

  test('The Market desk is axe-clean, has no page-level horizontal overflow at 360 px, and Escape returns focus to the originating position.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Price board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no position control to originate a ticket from, so Escape cannot return focus to one',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await page.keyboard.press('Escape');
    await expect(
      office.getByRole('button', { name: /Sell / }).first(),
    ).toBeFocused();
  });

  test('A test names the behaviour: the negotiation band indicator never renders the hidden reservation, at any round.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Price board')).toBeVisible();
    test.fail(
      true,
      'gap: no negotiation session or band indicator exists on the opening farm, so the never-render-the-reservation rule cannot be named',
    );
    await expect(office.getByText(/band indicator/i)).toBeVisible();
  });
});
