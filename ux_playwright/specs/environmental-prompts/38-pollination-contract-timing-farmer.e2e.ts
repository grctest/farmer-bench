import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { advanceDay, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Pollination-contract-timing farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Apiary desk Contract offers inbox, the
 * contract detail card with two timelines, the hive assignment panel and the
 * settlement ticket. Journal alerts when an offer arrives, when the projected
 * bloom shifts, and when a contract settles.
 *
 * Analysis (Partially supported): offers, hive assignment, a 25% booking
 * deposit and full-versus-booking settlement all exist in the engine, and the
 * Apiary desk Pollination tab and Neighbours apiary channel print a contract's
 * overlap days, delivery basis and settlement risk, but the player cannot see
 * the rental window against a bloom range, the offer's alignment, the deposit
 * before accepting, the hive meter or a settlement ticket.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/pollination-contract-timing-farmer):
 * verdict PARTIAL; findings 0 high, 5 medium, 3 low.
 */
const prompt = loadPrompt('environmental-prompts/38-pollination-contract-timing-farmer.md');

/** The Apiary desk region inside the Farm office, optionally on one tab. */
async function openApiary(page: Page, tab?: string): Promise<Locator> {
  await openOffice(page, 'Apiary');
  const apiary = page
    .getByRole('dialog', { name: 'Farm office' })
    .getByRole('region', { name: 'Apiary desk' });
  await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
  if (tab !== undefined) {
    await apiary.getByRole('tab', { name: tab, exact: true }).click();
  }
  return apiary;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Each offer shows the rental window, hive requirement, fee and booking fee.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page, 'Pollination');
    await expect(apiary.getByText('Pollination overlap')).toBeVisible();
    test.fail(
      true,
      'gap: the pollination tab lists contract records by id and label only; no offer card shows a rental window, hive requirement, fee or booking fee - F38-03 also makes offer ids churn with the daily GDD projection, and F38-07 makes the in-season fallback offer unacceptable',
    );
    await expect(apiary.getByText(/booking fee/i)).toBeVisible();
  });

  test('The contract detail draws the rental window and the bloom range together with the overlap.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page, 'Pollination');
    await expect(apiary.getByText('Contracts')).toBeVisible();
    test.fail(
      true,
      'gap: there is no contract detail card, so the rental window and bloom range are never drawn on one axis with the overlap shaded and described; F38-04 also counts bloomOverlapDays per tick (four per day), so any published overlap would read four times too high',
    );
    await expect(apiary.getByText(/overlap .*estimate/i)).toBeVisible();
  });

  test('Bloom projections are ranges labelled as estimates.', async ({ page }) => {
    await startFarm(page);
    const apiary = await openApiary(page, 'Bloom');
    await expect(apiary.getByText('Bloom calendar')).toBeVisible();
    const windows = apiary.getByText(/Bloom window \d/);
    test.fail(
      (await windows.count()) === 0,
      'gap: no bloom window is rendered on a fresh apiary (no hive is placed), so no range or estimate label can be read; results stage 1 notes the offer window is a GDD point window with no uncertainty band, and F38-01 finds nextPollinationOffer does not exist under that name',
    );
    await expect(windows.first()).toBeVisible();
    await expect(
      apiary.getByText(/edges are estimates, not measured dates/i),
    ).toBeVisible();
  });

  test('Accepting assigns hives and previews the relocation.', async ({ page }) => {
    await startFarm(page);
    const apiary = await openApiary(page, 'Pollination');
    await expect(apiary.getByText('Contracts')).toBeVisible();
    test.fail(
      true,
      'gap: there is no Accept flow, no hive assignment and no relocation stress preview; the pollination tab is read-only, and F38-02 shows acceptance actually relocates hives for free with no reposition cost, move stress or notice',
    );
    await expect(apiary.getByText(/relocation stress/i)).toBeVisible();
  });

  test('Settlement pays the full fee on overlap and the booking fee otherwise, with the reason.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page, 'Pollination');
    await expect(apiary.getByText('Contracts')).toBeVisible();
    test.fail(
      true,
      'gap: no settlement ticket exists; neither a full-fee nor a booking-fee outcome with its reason is ever shown - F38-05 counts raw colonies as coverage instead of health-weighted hives, and F38-06 silently keeps a deposit larger than the computed settlement',
    );
    await expect(apiary.getByText(/full fee|booking fee:/i)).toBeVisible();
  });

  test('The season ledger reconciles contracts.', async ({ page }) => {
    await startFarm(page, { days: 1 });
    await advanceDay(page);
    const recap = page.getByRole('dialog', { name: 'Season recap' });
    await expect(
      recap.getByRole('heading', { name: 'Weather and environment' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the season recap has no contract ledger rows reconciling each pollination contract with its window, bloom outcome and amount paid; F38-08 adds that calendar-fallback contracts have no target field and usually cannot deliver at all',
    );
    await expect(
      recap.getByText(/pollination contract.*(full fee|booking fee)/i),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or contract id appears on a player surface; the Accept dialog shows the deal - window, overlap range, fee, booking-fee floor, relocation stress - before commitment and settlement ends in a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page, 'Pollination');
    await expect(apiary.getByText('Contracts')).toBeVisible();
    test.fail(
      true,
      'gap: contract records are listed with a raw id in monospace, and there is no Accept dialog or settlement receipt to show the deal; F38-02 leaves the relocation unstressed and F38-06 leaves the deposit reconciliation out of the ticket',
    );
    await expect(apiary.getByText(/booking-fee floor/i)).toBeVisible();
  });

  test('Every number is bounded and unit-labelled: the hive meter shows assigned of required, the booking fee is labelled as a share of the fee, and the bloom days carry the estimate label.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page, 'Pollination');
    await expect(apiary.getByText('Pollination overlap')).toBeVisible();
    test.fail(
      true,
      'gap: no hive requirement meter exists, the booking fee is not shown as a share and bloom days carry no estimate label on this tab; F38-05 makes any hive count unweighted by health or placement, and F38-04 makes the overlap day count four ticks per day',
    );
    await expect(apiary.getByText(/\d+ of \d+ hives/i)).toBeVisible();
  });

  test('Hive options are grouped with disabled reasons, and no default assignment is a hive on another contract.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page, 'Pollination');
    await expect(apiary.getByText('Contracts')).toBeVisible();
    test.fail(
      true,
      'gap: there is no hive assignment picker, so hives are neither grouped Available / On another contract / Too weak nor disabled with reasons; results stage 3 confirms the engine does already reserve only unreserved colonies',
    );
    await expect(apiary.getByText(/on another contract/i)).toBeVisible();
  });

  test('The offer inbox and Accept dialog have no horizontal overflow at 360 px and are axe clean for serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openApiary(page, 'Pollination');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no offer inbox or Accept dialog, so only the Apiary desk could be measured',
    );
    await expect(page.getByRole('dialog', { name: /accept/i })).toBeVisible();
  });

  test('A test names the behaviour: accepting with a hive shortfall is blocked with the gap shown, and a booking-fee settlement states its reason.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page, 'Pollination');
    await expect(apiary.getByText('Contracts')).toBeVisible();
    test.fail(
      true,
      'gap: there is no Accept button to block on a hive shortfall and no settlement reason line; F38-02 also means a successful accept hides a free hive relocation',
    );
    await expect(apiary.getByText(/\d+ of \d+ hives assigned/i)).toBeVisible();
  });
});
