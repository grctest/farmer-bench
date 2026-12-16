import type { Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Valuation, refusal and distressed sale - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Market desk board, the sale wizard, the
 * settlement ticket drawer, the buyer card, the refusal card, the lien card
 * and the Settlement desk.
 *
 * Analysis (Partially supported): the Market and Settlement desks already show
 * engine-quoted lots with an itemized estimate, a per-buyer net comparison,
 * standing cards and a ticket-versus-posted reconciliation; but there is no
 * stale-quote state, no refusal card with a release action, no outlet matrix,
 * no distressed-sale dialog and no lien on the sale path.
 *
 * Results (prompt_results/consequences/cross-system/07-valuation-refusal-and-distressed-sale):
 * gates 9/10 pass (8 fails on the hold-gate/lien parity and the elevator
 * standing double-application); findings 1 high, 5 medium, 2 low.
 */
const prompt = loadPrompt('consequences/cross-system/07-valuation-refusal-and-distressed-sale.md');

/** The Market desk, where lots are quoted and sold. */
async function market(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Market');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Commodity prices')).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The ticket itemizes every fee and discount before confirm and after settlement.', async ({
    page,
  }) => {
    const office = await market(page);
    test.fail(
      true,
      'gap: no sale ticket itemizes fees and discounts either before confirm or on the receipt - the wizard estimate and the settlement ticket share no line order, and a persisted receipt keeps the net only',
    );
    await expect(office.getByText(/itemized/i)).toBeVisible();
    await expect(office.getByText(/gross/i).first()).toBeVisible();
    await expect(office.getByText(/net/i).first()).toBeVisible();
  });

  test('Every outlet consumes the same grade, hold, withdrawal, safety and standing truth.', async ({
    page,
  }) => {
    const office = await market(page);
    test.fail(
      true,
      'gap: no outlet matrix compares the same grade, hold, withdrawal, safety and standing at each buyer - one channel family is shown at a time; F07-02/F07-03 show the elevator and specialty settlement skipping the shared hold gate, and F07-04 shows donation/livestock product skipping the lien guard',
    );
    await expect(office.getByText(/outlet matrix/i)).toBeVisible();
    await expect(office.getByText(/hold/i).first()).toBeVisible();
  });

  test('A refusal names its code in plain words and the enabling action.', async ({
    page,
  }) => {
    const office = await market(page);
    test.fail(
      true,
      'gap: no refusal card states a code in plain words with the action that releases it - a suspended buyer is greyed with no code and no release',
    );
    await expect(office.getByText(/release action/i)).toBeVisible();
    await expect(office.getByText(/code/i).first()).toBeVisible();
  });

  test('A distressed sale shows the normal value, the offered value and the difference.', async ({
    page,
  }) => {
    const office = await market(page);
    test.fail(
      true,
      'gap: no distressed window shows the normal value against the offered value; the only distress reason is an emergency-loan borrowing note, while forced liquidation applies published haircuts (inventory 0.85, machinery 0.75, structures 0.5)',
    );
    await expect(office.getByText(/normal value/i)).toBeVisible();
    await expect(office.getByText(/offered value/i)).toBeVisible();
    await expect(office.getByText(/haircut/i).first()).toBeVisible();
  });

  test('Replaying a ticket or auction cannot double-post cash or double-remove a head.', async ({
    page,
  }) => {
    const office = await market(page);
    test.fail(
      true,
      'gap: no ticket row reports an already-settled replay or a once-only removal - the receipt board exists but the confirm path never warns; the engine itself is once-only by elevatorSettlementTicketId and auction listing status',
    );
    await expect(office.getByText(/already settled/i)).toBeVisible();
  });

  test('Buyer standing changes only through recorded outcomes.', async ({
    page,
  }) => {
    const office = await market(page);
    test.fail(
      true,
      'gap: the buyer card does not name the recorded event that moved standing or the terms it changed - and F07-05 shows the elevator applying both the price and terms reputation multipliers to one sale',
    );
    await expect(office.getByText(/suspended|event that moved/i)).toBeVisible();
  });

  test('The sale wizard keeps one line order from preview to receipt; the settled net reconciles to the preview or shows the delta with its record.', async ({
    page,
  }) => {
    const office = await market(page);
    test.fail(
      true,
      'gap: no sale wizard previews a line order and reconciles it against the receipt - the two surfaces are different line sets',
    );
    await expect(office.getByText(/net after/i)).toBeVisible();
    await expect(office.getByText(/delta/i).first()).toBeVisible();
  });

  test("Outlets are pickers filtered to those that accept the lot's unit and grade, with incompatible ones disabled and their reason visible.", async ({
    page,
  }) => {
    const office = await market(page);
    test.fail(
      true,
      'gap: no outlet picker is filtered by the lot unit and grade with a visible reason on the disabled rows',
    );
    await expect(
      office.getByRole('combobox', { name: /outlet/i }),
    ).toBeVisible();
  });

  test('Confirm sale is disabled with a visible reason while the quote is stale or a hold is active, and the reason links to the enabling action.', async ({
    page,
  }) => {
    const office = await market(page);
    test.fail(
      true,
      'gap: no confirm is disabled with a written stale-quote or hold reason and a link to the release action - a lot quote has no day or tick stamp at all',
    );
    await expect(office.getByText(/stale quote|refresh the quote/i)).toBeVisible();
    await expect(office.getByText(/withdrawal ends day/i).first()).toBeVisible();
  });

  test('The distress dialog shows normal value, offered value, the difference and the window close time before accept, and the receipt repeats them.', async ({
    page,
  }) => {
    const office = await market(page);
    test.fail(
      true,
      'gap: no distress dialog shows the four values before accept or repeats them on a receipt',
    );
    await expect(office.getByText(/window close/i)).toBeVisible();
  });

  test('The ticket and outlet matrix fit 360 px without horizontal overflow; axe reports no serious or critical violations with the sale wizard open.', async ({
    page,
  }) => {
    await market(page);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
