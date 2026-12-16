import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
  unitsOnNumbers,
} from '../../support/probes.ts';

/**
 * Option position - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a `Money desk` card with a `Market positions`
 * section. An option is a row with a crop icon, direction, size, strike, expiry
 * countdown and a status pill. Selecting it opens an `Option` detail sheet and
 * a `Decide` action. Expiry, margin and settlement events land in the `Inbox`
 * and on the `Deadline wall`.
 *
 * Analysis (Partially supported): an option already appears as a legible row
 * with premium, break-even, engine mark and expiry, and settle_option is a real
 * curated action, but there is no Decide comparison, the engine chooses
 * exercise by moneyness and ignores the player's choice, the premium-spent
 * lesson is never printed, and the options domain has no dry-run preview.
 *
 * Results (prompt_results/entity-readiness/finance/option-position): partially
 * functional - 2 medium (OP-1, OP-2), 1 low (OP-3), 0 high; opening, premium
 * and short-margin posting, the nightly mark, short margin calls and expiry
 * settlement are live, but open option value is absent from NAV (OP-1) and
 * there is no sell-to-close, so early exercise forfeits time value (OP-2).
 */
const prompt = loadPrompt('plan-prompt/finance-04-option-position.md');

/** Open the Market desk and wait for the market records panel. */
async function market(page: Page): Promise<Locator> {
  await openOffice(page, 'Market');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Market records' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can explain premium, strike, break-even and expiry after one option.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await market(page);
    // The positions book is honest about having nothing to explain yet.
    await expect(
      office.getByText('No open futures or option positions.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no option can be opened, and no terms sheet explains premium, strike, break-even or expiry - the glossary has an Options entry but nothing links it to a position',
    );
    await expect(
      office.getByRole('region', { name: 'Option detail' }),
    ).toBeVisible();
  });

  test('The exercise decision shows cash needed, net after premium and what happens if the player does nothing.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await market(page);
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: there is no decide sheet with exercise versus expiry previews - settle_option derives exercise from moneyness and ignores the caller choice (results: OP-2 - there is no close-at-mark path)',
    );
    await expect(
      office.getByRole('region', { name: 'Decide sheet' }),
    ).toBeVisible();
  });

  test('A missed deadline produces a clear receipt, never a silent loss or a crash.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await market(page);
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: no option or expiry exists, so no expiry receipt is produced - settled positions vanish from the book and the notice prints raw cents (results stage 4: expiry auto-settles through the Night lifecycle without a crash)',
    );
    await expect(
      office.getByRole('region', { name: 'Expiry receipt' }),
    ).toBeVisible();
  });

  test('A pledged-asset or covenant block names the reason and the release path.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await market(page);
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: no pledge or covenant block is shown with a named reason and release path - the option actions never read lien or covenant state',
    );
    await expect(
      office.getByRole('region', { name: 'Pledged asset block' }),
    ).toBeVisible();
  });

  test("The option's terms and market value are always the game's numbers; the player cannot type a price.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await market(page);
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      "gap: no option terms sheet exists, and nothing states that the market value is the game's engine mark rather than a sale price - break-even is browser arithmetic (results stage 3: the mark is persisted nightly and caller marks are echoed as ignored)",
    );
    await expect(
      office.getByText(/market price, not your guess/i),
    ).toBeVisible();
  });

  test("The AI cockpit can replay the model's option decision without changing the farm.", async ({
    page,
  }) => {
    await startFarm(page);
    await market(page);
    test.fail(
      true,
      'gap: the Guided Farm has no AI cockpit replay of a model option decision - open_option and settle_option collapse into the market trace group',
    );
    await expect(
      page.getByRole('region', { name: /AI cockpit/ }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or position id appears on the row, detail or Decide sheet; the option is named by crop, direction and expiry.', async ({
    page,
  }) => {
    await startFarm(page);
    await market(page);
    test.fail(
      true,
      'gap: there is no option row, detail or Decide sheet to carry a human name; the row leads with the raw id when a position is open',
    );
    await plainLanguage(page);
    await expect(
      page
        .getByRole('dialog')
        .getByRole('region', { name: 'Option row' }),
    ).toBeVisible();
  });

  test('Every number is bounded and unit-labelled (bu, $, days), the exercise quantity defaults to the full position, and the premium is read-only.', async ({
    page,
  }) => {
    await startFarm(page);
    await market(page);
    test.fail(
      true,
      'gap: no option quantity field exists to bound, label or default to the full position',
    );
    await unitsOnNumbers(page);
    await expect(
      page
        .getByRole('dialog')
        .getByRole('spinbutton', { name: /quantity/i }),
    ).toBeVisible();
  });

  test('Both previews - exercise net and expiry loss - are visible with the scenario strip before the one confirmation, and the receipt shows gross, premium and net.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await market(page);
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: no exercise or expiry previews exist, and no receipt splits gross, premium and net (results: OP-3 Low - shouldExerciseOption checks moneyness only)',
    );
    await expect(office.getByText(/premium lost/i)).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, targets are 44 px, axe is serious/critical clean, and status is text plus icon.', async ({
    page,
  }) => {
    await startFarm(page);
    await market(page);
    test.fail(
      true,
      'gap: the Decide sheet does not exist, so its 360 px layout, target sizes and axe result cannot be checked',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(
      page
        .getByRole('dialog')
        .getByRole('region', { name: 'Decide sheet' }),
    ).toBeVisible();
  });

  test('A test names the read-only settled row and the cash-shortfall disable reason.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await market(page);
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: no settled option row and no cash-shortfall disable reason are rendered (results: OP-1 Medium - open option marks are not counted in NAV)',
    );
    await expect(office.getByText(/cash needed to exercise/i)).toBeVisible();
  });
});
