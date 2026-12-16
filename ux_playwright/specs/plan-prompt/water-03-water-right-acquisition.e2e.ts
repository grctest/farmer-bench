import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Water-right acquisition - gameplay UX prompt
 *
 * Where it appears (Guided Farm): `Water` card → `Rights`; a right dossier for
 * each field; suggestion cards ("Field 2's water right expires this year -
 * renew it"); inbox reminder; journal receipt.
 *
 * Analysis (Partially supported): a right can be bought and renewed from the
 * Water & Energy desk with real field and source pickers, the rights list shows
 * acres, limit, remaining ML, tariff and an expiry badge, the renewal table
 * shows days left and fee, and every refusal is non-destructive with the
 * engine's next tool; but there is no purchase wizard, no price breakdown
 * before Review, no feasibility checklist, no expiry reminder before lapse, and
 * no right dossier.
 *
 * Results (prompt_results/entity-readiness/water/water-right-acquisition):
 * partially ready (Partially functional; economics not verifiable); findings 0
 * high, 3 medium, 2 low - WRA-01 expiry and acres never appear in status,
 * purchase response or alerts, WRA-02 re-purchase resets usedMl and replenishes
 * the annual limit, WRA-03 the surface cutoff is not applied at delivery.
 */
const prompt = loadPrompt('plan-prompt/water-03-water-right-acquisition.md');

/** Open the Water & Energy desk in the Farm Office. */
async function openDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Water & Energy');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Water desk')).toBeVisible();
  return office;
}

/** Open the water-right purchase form from the tool index. */
async function openWizard(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: 'More tools' }).click();
  const index = page.getByRole('dialog', { name: 'All farm tools' });
  await index
    .getByRole('textbox', { name: 'Search tools' })
    .fill('buy_water_right');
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
  test('A student can buy a right from a field card without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openWizard(page);
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: WRA-01 (Medium) - the purchase form opens only from the generic tool index, not a field card, and no field chip turns from "No right" to a source right - there is no acquisition wizard; the purchase response omits the expiry year it just recorded, and no status readout shows acres or expiry',
    );
    await expect(action.getByText(/no right/i).first()).toBeVisible();
  });

  test('The price is broken into understandable lines before purchase.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openWizard(page);
    await expect(action.getByLabel('Target')).toBeVisible();
    test.fail(
      true,
      'gap: WRA-02 (Medium) - the form shows no price breakdown into limit, flow, acres and years lines with a total: the engine formula (annualLimit × 2,500 × years + maxFlow × 100 × years + acres × 1,000) appears only as costCents in the dry-run details, and a re-purchase silently replaces the active right and resets its used ML',
    );
    await expect(action.getByText(/annual limit .* ×/i).first()).toBeVisible();
  });

  test('The covered acres and expiry are shown before and after purchase.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openWizard(page);
    await expect(action.getByLabel('Target')).toBeVisible();
    test.fail(
      true,
      'gap: WRA-01 (Medium) - the form states no covered acres and no expiry date before purchase, and no dossier shows them after; both are persisted on the right but omitted from the status projection, the purchase response and every alert',
    );
    await expect(action.getByText(/expires (at the start of|year)/i).first()).toBeVisible();
  });

  test('A failed feasibility row is specific and offers the next action.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openWizard(page);
    await expect(action.getByLabel('Target')).toBeVisible();
    test.fail(
      true,
      'gap: stage-03 (Functional) - no feasibility checklist is rendered: the drought, cash and capacity-regression gates collapse into one dry-run VALIDATION_ERROR with a nested rejectionCode, though the engine already returns each named code with its enabling tool',
    );
    await expect(action.getByText(/Increase acres|Wait for the new year/).first()).toBeVisible();
  });

  test('A refused application posts no cash.', async ({ page }) => {
    await startFarm(page);
    const action = await openWizard(page);
    await expect(action.getByLabel('Target')).toBeVisible();
    test.fail(
      true,
      'gap: stage-03 and stage-11 - the refusal path is not surfaced with an unchanged cash line, and no receipt says nothing was posted; the engine does leave state untouched on every refusal and posts nothing on denial',
    );
    await expect(action.getByText(/no cash was posted/i).first()).toBeVisible();
  });

  test('The right appears in Holdings and on the field card immediately.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Water rights')).toBeVisible();
    test.fail(
      true,
      'gap: WRA-04 (Low) - no right is bought from the UI, and no field card chip shows the right beside the rights list; a free implicit 25 ML / 3,000 LPM well already exists on feature parcels, so acquisition is optional',
    );
    await expect(office.getByText(/Well right|River right/).first()).toBeVisible();
  });

  test('Expiry produces an inbox reminder before it lapses.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Water rights')).toBeVisible();
    test.fail(
      true,
      'gap: WRA-01 (Medium) - no expiry reminder card or inbox letter for a water right is rendered: no water-right deadline exists and the expiry only appears after it matters, even though the expiry year is persisted and enforced by the engine',
    );
    await expect(office.getByText(/expires this year/i).first()).toBeVisible();
  });

  test('Renewing extends the expiry and shows the new date.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Water rights')).toBeVisible();
    test.fail(
      true,
      'gap: WRA-02 (Medium) - no renewal flow shows the extended expiry as a new date: Renew is a fresh purchase that resets remaining ML and restarts expiry, with no replacement disclosure or carried usage',
    );
    await expect(office.getByText(/new expiry/i).first()).toBeVisible();
  });

  test('The purchase appears in the journal and can be inspected.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Obligations')).toBeVisible();
    test.fail(
      true,
      'gap: stage-11 - no purchase is ever made, and the rights purchase has no journal entry to inspect; the purchase itself already posts a land debit and cash credit once through the ledger',
    );
    await expect(office.getByText(/water right purchased/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or right id appears on a player surface; the field and source are pickers and the right id is a hover title.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openWizard(page);
    await expect(action.getByLabel('Target')).toBeVisible();
    test.fail(
      true,
      'gap: WRA-05 (Low) - the right id is never rendered as a hover title, the field options are bare ids and the source is not a pair of labelled cards; the docs also still call two live advisory readers dead',
    );
    expect(
      await action.locator('span.font-mono[title]').count(),
      'ids live only in hover titles',
    ).toBeGreaterThan(0);
  });

  test('Acres, limit and years are bounded, unit-labelled and defaulted; a test names that acres cannot exceed the field size.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openWizard(page);
    await expect(action.getByLabel(/acres/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: WRA-02 (Medium) - the acres field has no visible maximum tied to the field size (a supplied value is ignored and rewritten to the whole field), and no unit chip or default is shown; years are capped at 10 and the limit comes from the source',
    );
    await expect(action.getByLabel(/acres/i).first()).toHaveAttribute('max', /\d+/);
  });

  test('The confirm button states the cash delta and the expiry before purchase; the purchase ends on a receipt stage with the cash posted once.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openWizard(page);
    await expect(action.getByLabel('Target')).toBeVisible();
    test.fail(
      true,
      'gap: WRA-01 (Medium) - the Review button states no cash delta or expiry, and no receipt stage shows the cash posted once; the purchase response itself omits the expiry year',
    );
    await expect(
      action.getByRole('button', { name: /Buy .* - .* now, expires year/ }),
    ).toBeVisible();
  });

  test('Every checklist row, passing or failing, has a visible sentence and a fix; a test names that a failed row survives a refusal.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openWizard(page);
    await expect(action.getByLabel('Target')).toBeVisible();
    test.fail(
      true,
      'gap: stage-03 - no feasibility checklist with per-row sentences and fixes is rendered; the engine already refuses each gate specifically and non-destructively, so a failed row would survive a refusal',
    );
    await expect(action.getByText(/parcel can be irrigated/i).first()).toBeVisible();
  });

  test('At 360 px no wizard step overflows horizontally, targets are 44 px and axe is clean.', async ({
    page,
  }) => {
    await startFarm(page);
    await openWizard(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the dialog buttons are shorter than the 44 px target',
    );
    await axeClean(page, { dialog: true });
    const shortTargets = await page
      .getByRole('dialog')
      .locator('button:visible')
      .evaluateAll((buttons) =>
        buttons
          .map((button) => Math.round(button.getBoundingClientRect().height))
          .filter((height) => height > 0 && height < 44),
      );
    expect(shortTargets).toEqual([]);
  });
});
