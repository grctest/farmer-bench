import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Forage-and-hay enterprise farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Forage card on the farmstead map; a Forage
 * desk with Field, Windrows, Lots, Labs, Budget and Sell tabs; the weather
 * strip; suggestion cards ("Rain in 2 days - bale the curing windrow"); journal
 * lines and inbox results.
 */
const prompt = loadPrompt('scenario-prompts/23-forage-hay-enterprise-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Forage crops are limited to the supported set, and an unsupported id is refused with the supported list.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop catalog')).toBeVisible();
    test.fail(
      true,
      'gap: there is no forage crop picker and no unsupported-forage refusal that lists the supported crops',
    );
    await expect(office.getByText(/supported forage/i)).toBeVisible();
  });

  test('A windrow shows moisture and a bale-ready state, and baling too wet warns before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Harvest readiness')).toBeVisible();
    test.fail(
      true,
      'gap: there is no windrow card with moisture against a bale-ready band, and no too-wet warning before a bale confirm',
    );
    await expect(office.getByText(/bale-ready/i)).toBeVisible();
  });

  test('Baling creates both the provenance lot and the ordinary hay lot with unique ids.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Bins & dryer')).toBeVisible();
    test.fail(
      true,
      'gap: no bale action exists, so neither a provenance lot nor an ordinary hay lot is minted with ids',
    );
    await expect(office.getByText(/provenance/i)).toBeVisible();
  });

  test('A test shows pending with the expected day, then the RFV and the revaluation.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Bins & dryer')).toBeVisible();
    test.fail(
      true,
      'gap: no forage test exists, so a pending chip with an expected day, the RFV result and the revaluation line are all missing',
    );
    await expect(office.getByText(/expected day/i)).toBeVisible();
  });

  test('The budget shows head count, daily allowance and cover days.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no forage budget exists showing head count, daily allowance and cover days for the home herd',
    );
    await expect(office.getByText(/cover days/i)).toBeVisible();
  });

  test('Sale uses the lot\'s identity, applies the RFV adjustment, enforces the lien and rejects a caller price.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Price board')).toBeVisible();
    test.fail(
      true,
      'gap: no hay sale ticket exists to apply an RFV adjustment, enforce a lien or reject a caller price',
    );
    await expect(office.getByText(/RFV adjustment/i)).toBeVisible();
  });

  test('Spoilage appears as a visible loss with a cause.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Bins & dryer')).toBeVisible();
    test.fail(
      true,
      'gap: no spoilage line with a cause and date is shown for stored forage',
    );
    await expect(office.getByText(/spoilage loss/i)).toBeVisible();
  });

  test('The season view reconciles seed, work, storage, tests, feed and sales.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop desk')).toBeVisible();
    test.fail(
      true,
      'gap: there is no forage season view reconciling seed, work, storage, tests, feed and sales',
    );
    await expect(office.getByText(/season/i).first()).toBeVisible();
    await expect(office.getByText(/reconcil/i).first()).toBeVisible();
  });

  test('No raw lot, windrow or tool id is shown on the Forage desk; ids live only in the lot passport disclosure.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: raw product and record ids are printed in monospace, and there is no lot passport disclosure holding them',
    );
    await plainLanguage(page);
    await expect(office.getByText(/lot passport/i)).toBeVisible();
  });

  test('Moisture, seed rate, feed amount and quantity are bounded, unit-labelled and defaulted where safe.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop desk')).toBeVisible();
    test.fail(
      true,
      'gap: no moisture, seed-rate, feed-amount or quantity control exists on the Forage surface to bound, label or default',
    );
    await expect(
      office.getByRole('spinbutton', { name: /seed rate|moisture/i }),
    ).toBeVisible();
  });

  test('The bale and sell dialogs show the current band or RFV state and cash before -> after, and end on an in-dialog receipt with a repeat action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Harvest readiness')).toBeVisible();
    test.fail(
      true,
      'gap: there is no bale or sell dialog for forage, so no band/RFV state, cash before/after or repeatable receipt is shown',
    );
    await expect(office.getByText(/cash before/i)).toBeVisible();
  });

  test('The Forage desk is axe-clean, has no horizontal overflow at 360 px, and Escape returns focus to the windrow or lot that opened the dialog.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop desk')).toBeVisible();
    test.fail(
      true,
      'gap: there is no Forage desk and no windrow or lot control to originate a dialog from, so Escape cannot restore focus to one',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await page.keyboard.press('Escape');
    await expect(
      office.getByRole('button', { name: /windrow|lot/i }).first(),
    ).toBeFocused();
  });

  test('A test names the behaviour: a pending RFV never renders an adjusted sale price.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop desk')).toBeVisible();
    test.fail(
      true,
      'gap: no pending RFV chip and no sale ticket exist, so the never-quote-an-adjusted-price-before-the-result rule cannot be named',
    );
    await expect(office.getByText(/pending - day|pending RFV/i)).toBeVisible();
  });
});
