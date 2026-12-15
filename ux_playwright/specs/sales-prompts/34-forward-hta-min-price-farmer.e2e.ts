import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Forward, HTA and minimum-price contracts - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Market > Forward offers; a Contract compare
 * card; the Contracts portfolio screen; the settlement preview and receipt.
 *
 * Analysis (Partially supported): the Contract book already shows signed
 * forward/HTA/basis/min-price rows with variant, delivered and remaining
 * quantity, shortfall, receivable, settlement and moisture cap, and the engine
 * prices every variant with a published fee-band menu; but there is no forward
 * offer board, no four-variant compare with rise/fall outcomes, no pre-signing
 * fee or shortfall confirmation, and the variant cannot be chosen as cards at
 * all.
 */
const prompt = loadPrompt('sales-prompts/34-forward-hta-min-price-farmer.md');

/** The farm office with the Market desk open. */
async function marketDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Market');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('All four variants are visible with a plain-language formula before signing.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Contract book' }),
    ).toBeVisible();
    // The book is honest that it only compares what is already signed.
    await expect(
      office.getByText(/Ranges read the signed contracts only/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no forward offer board and no variant picker - the book groups already-signed contracts and the generated form cannot offer a variant because "type" has no option list and is not named in the tool description',
    );
    await expect(office.getByText('Minimum price')).toBeVisible();
  });

  test('Fees for the chosen variant are disclosed at signing and on the receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    // The fee-band menu is published on the desk.
    await expect(office.getByText(/\/bu/).first()).toBeVisible();
    test.fail(
      true,
      'gap: fee bands are listed per bushel in the book footer, but the signing confirm repeats no fee and the settlement receipt has no fee lines - the minimum-price premium is charged at signing with no pre-signing number',
    );
    await expect(
      office.getByRole('region', { name: 'Signing receipt' }),
    ).toBeVisible();
  });

  test('The compare view shows outcomes if the market rises and if it falls.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Contract book' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no compare drawer or slider, so the certainty/upside/protection trade-off is never shown with rise and fall outcomes',
    );
    await expect(office.getByText(/if the market rises/i)).toBeVisible();
  });

  test('A moisture-failing delivery is repriced or rejected at the gate, with a fix option.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Contract book' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the contract card lists max moisture but offers no drying cost, storage action or repriced option beside it - the engine enforces the gate lot by lot at settlement, invisibly',
    );
    await expect(office.getByRole('button', { name: 'Dry first' })).toBeVisible();
  });

  test('A shortfall posts a real buyback payable and is visible on the contract and receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Contract book' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a shortfall is a quantity in red with no buyback amount before settlement, and the settlement receipt does not itemize it even though the penalty is a published per-unit value',
    );
    await expect(office.getByText('Buyback payable')).toBeVisible();
  });

  test("The final settled price matches the signed variant's formula.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Contract book' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the contract card shows a settlement figure with no formula or attribution line, and the receipt is a single net figure without price basis, shrink, drying or shortfall',
    );
    await expect(office.getByText(/settled price .* formula/i)).toBeVisible();
  });

  test('The player cannot set a contract price.', async ({ page }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    await expect(
      office.getByRole('spinbutton', { name: /price/i }),
      'no contract price control exists on the Market desk',
    ).toHaveCount(0);
    await expect(
      office.getByRole('textbox', { name: /price/i }),
      'no contract price control exists on the Market desk',
    ).toHaveCount(0);
  });

  test('The result appears in the journal and inbox and links to the contract and receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('tab', { name: /^Journal/ }).click();
    const turns = page.getByRole('region', { name: /Journal turns/ });
    await expect(turns).toBeVisible();
    test.fail(
      true,
      'gap: no journal or inbox entry links a contract result to the contract and its receipt',
    );
    await expect(turns.getByRole('link', { name: /contract/i })).toBeVisible();
  });

  test('No raw tool name, variant code or JSON appears on the offer card; variants read as words with their formula.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Contract book' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the variant comparison prints the stored variant code in a badge, contract headings are raw ids, and there is no offer card with words and a formula',
    );
    await expect(
      office.getByRole('region', { name: 'Variant cards' }),
    ).toBeVisible();
  });

  test('Quantity and slider values are bounded, unit-labelled and defaulted; an unpublished fee is shown as missing and blocks signing.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Contract book' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no signing form or compare slider exists, so nothing is bounded or defaulted, and there is no "fee not published" state that blocks Sign',
    );
    await expect(office.getByText('fee not published')).toBeVisible();
  });

  test('The signing confirm shows fee, formula, shortfall penalty and rise/fall outcomes before the contract exists.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Contract book' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the generic confirm shows only a field summary and dry-run details - no fee, formula, shortfall penalty or rise/fall outcome sits beside Sign',
    );
    await expect(
      office.getByRole('region', { name: 'Signing confirm' }),
    ).toBeVisible();
  });

  test('Sign and settle each end on an in-dialog receipt, and a test names the formula: the settled price equals the signed variant\'s formula at the realized market values.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Contract book' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: only the generic action receipt exists and it names no variant formula - neither sign nor settle ends on a variant receipt',
    );
    await expect(
      office.getByRole('button', { name: 'Sign another' }),
    ).toBeVisible();
  });

  test('The signing dialog is axe-clean, has no horizontal overflow at 360 px, and variant selection works as a keyboard radio group.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(
      office.getByRole('heading', { name: 'Contract book' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no variant radio group and no signing dialog - variants are read-only badges in the book',
    );
    await expect(
      office.getByRole('radiogroup', { name: /variant/i }),
    ).toBeVisible();
  });
});
