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
 *
 * Analysis (Partially supported): mowing, raking, baling and selling exist,
 * and the Equipment desk already shows windrow moisture, quality, rain risk,
 * cure advice and forage lots with heating risk, but there is no Forage card
 * or desk, no lab test surface for RFV, no head-day budget, and the lot's
 * tested RFV never reaches the sale screen.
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
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The windrow and lot sections already live in the Equipment desk, with
    // moisture against the safe target once a windrow exists.
    await expect(
      office.getByText('No windrows curing. Mow alfalfa or a cover mix to start one.'),
    ).toBeVisible();
    await expect(office.getByText('Forage lots')).toBeVisible();
    test.fail(
      true,
      'gap: the windrow ingredients are scattered (status, moisture vs target, quality, rain hits, cure advice) with no single "bale now / too wet" verdict and no too-wet warning in the bale confirm',
    );
    await expect(office.getByText(/bale-ready|bale now|too wet/i)).toBeVisible();
  });

  test('Baling creates both the provenance lot and the ordinary hay lot with unique ids.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Forage lots')).toBeVisible();
    await expect(office.getByText('No baled forage on hand.')).toBeVisible();
    test.fail(
      true,
      'gap: a bale shows only a kg/moisture/quality lot line - there is no provenance (cutting, field, bale day) and no evidence of the paired provenance and ordinary hay lots',
    );
    await expect(office.getByText(/provenance/i)).toBeVisible();
  });

  test('A test shows pending with the expected day, then the RFV and the revaluation.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Forage lots')).toBeVisible();
    test.fail(
      true,
      'gap: the engine models test cost, turnaround, pending tests and RFV revaluation, but there is no frontend test action, no pending chip with an expected day and no RFV display',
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
      'gap: the Ration card shows the herd ration, but cover days are explicitly withheld because daily consumption is not published beside the reserve - there is no head-day budget',
    );
    await expect(office.getByText(/cover days/i)).toBeVisible();
  });

  test("Sale uses the lot's identity, applies the RFV adjustment, enforces the lien and rejects a caller price.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Price board')).toBeVisible();
    test.fail(
      true,
      "gap: sell_forage applies tested RFV and ignores a caller price in the engine, but no hay sale ticket shows the lot identity, the RFV adjustment or the lien gate",
    );
    await expect(office.getByText(/RFV adjustment/i)).toBeVisible();
  });

  test('Spoilage appears as a visible loss with a cause.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Forage lots')).toBeVisible();
    test.fail(
      true,
      'gap: a stored lot warns of heating and combustion risk, but no spoilage line with a quantity, cause and date is shown',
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
      'gap: the season recap has only a forage reserve row - there is no cuttings/tests/feed/sales reconciliation',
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
      'gap: raw field, product and record ids are printed in monospace, and there is no lot passport disclosure holding them back',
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
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Forage lots')).toBeVisible();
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
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Forage lots')).toBeVisible();
    // The Equipment desk itself can be measured at 360 px and with axe.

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
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Forage lots')).toBeVisible();
    test.fail(
      true,
      'gap: no pending RFV chip and no sale ticket exist, so the never-quote-an-adjusted-price-before-the-result rule cannot be named',
    );
    await expect(office.getByText(/pending - day|pending RFV/i)).toBeVisible();
  });
});
