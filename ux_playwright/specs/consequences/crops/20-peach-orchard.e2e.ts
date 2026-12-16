import type { Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openOffice,
  stopSession,
  submitTurn,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../../support/probes.ts';

/**
 * Consequence audit: peach orchard block - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Crops desk peach card (age, load out of
 * 60%, the early thin countdown), the prune and thin dialogs, the bloom frost
 * card, the harvest card, the fruit-lot gate, the lien note and the remove
 * confirmation.
 *
 * Analysis (Partially supported): the Perennials desk shows peach blocks with
 * bearing state, crop load against the engine target, the wrap prune window,
 * frost warnings, fruit lots and prune/thin/harvest shortcuts, but the early
 * thin window is not distinguished from the others, the thin dialog has no
 * 60% target or load preview, the four-slot yield history is not projected,
 * and the no-cold-chain fact is never stated on the lot card.
 *
 * Results (prompt_results/consequences/crops/20-peach-orchard): gates 8/10
 * pass (4 and 10 partial); findings 3 medium (PE-01..03), 2 low (PE-04..05).
 */
const prompt = loadPrompt('consequences/crops/20-peach-orchard.md');

/** Open the Perennials desk, the block surface the analysis covers. */
async function perennials(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Perennials');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Perennial desk' }),
  ).toBeVisible();
  return office;
}

/** Open the establish dialog, the commitment the horizon criterion is about. */
async function establish(page: Page) {
  await startFarm(page);
  const action = await openAction(page, 'Establish perennial block');
  await expect(
    action.getByRole('heading', { name: 'Establish perennial block' }),
  ).toBeVisible();
  return action;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The three-year bearing wait and run horizon are stated before establishment.', async ({
    page,
  }) => {
    const action = await establish(page);
    await expect(action.getByLabel('Training system')).toBeVisible();
    test.fail(
      true,
      'gap: the establish step carries no three-year bearing wait and no run-horizon note; the horizon is only a tooltip on a disabled Harvest button after a block exists, while the engine discloses bearsWithinHorizon: false for a 365-day run',
    );
    await expect(
      action.getByText(/three years|year 3|run horizon|may not pay back/i),
    ).toBeVisible();
    await expect(action.getByText(/bears within horizon|not bearing/i).first()).toBeVisible();
  });

  test('The early thin window is flagged and reachable before it closes.', async ({
    page,
  }) => {
    const office = await perennials(page);
    await expect(
      office.getByRole('heading', { name: 'Window alerts' }),
    ).toBeVisible();
    await expect(
      office.getByText(/No prune, thin or harvest windows ahead\./),
    ).toBeVisible();
    test.fail(
      true,
      'gap: windowAlerts sorts every prune, thin and harvest row by days left, so peach day 90-150 looks like every other alert - nothing marks it as the earliest orchard window or counts it down separately',
    );
    await expect(
      office.getByText(/thin window opens day 90/i),
    ).toBeVisible();
    await expect(office.getByText(/earliest/i).first()).toBeVisible();
  });

  test('A skipped prune or an overload visibly lowers the harvest factor.', async ({
    page,
  }) => {
    const office = await perennials(page);
    await expect(
      office.getByRole('heading', { name: 'Block hub' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: crop load is a text line with an over-target warning, not a meter, and no harvest-factor change from a skipped prune or an overload is shown - the engine applies x0.85 for a missed prune and an overload penalty inside the 0.6-1.2 clamp',
    );
    await expect(office.getByText(/crop load/i).first()).toBeVisible();
    await expect(office.getByText(/harvest factor/i).first()).toBeVisible();
    await expect(office.getByText(/0\.85/).first()).toBeVisible();
    await expect(office.getByText(/0\.6.*1\.2|clamp/i).first()).toBeVisible();
  });

  test('A refused or liened lot cannot be sold, and disposal posts once.', async ({
    page,
  }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      // Gate 8: a `sample` grade is refused everywhere and only paid
      // disposal (2,500¢ flat) clears it; a liened lot is refused too.
      const result = await submitTurn(request, sessionId, [
        { name: 'sell_perennial_fruit', args: { lotId: 'FRUIT-ux-none-0' } },
      ]);
      expect(
        result.ok,
        'a fruit sale with no saleable lot is refused, never paid',
      ).toBe(false);
    } finally {
      await stopSession(request, sessionId);
    }
    const office = await perennials(page);
    await expect(
      office.getByRole('heading', { name: 'Fruit lots' }),
    ).toBeVisible();
    await expect(
      office.getByText(/No fruit lots in the records\./),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the lot card shows grade, pounds and value only - no lien state, no buyer reply, no Sell and no Dispose - and it never says peaches have no cold-chain storage',
    );
    await expect(office.getByText(/lien/i).first()).toBeVisible();
    await expect(office.getByText(/no cold chain/i)).toBeVisible();
    await expect(office.getByText(/2,500/).first()).toBeVisible();
  });

  test('Stamps, yield history and structure value survive the year boundary.', async ({
    page,
  }) => {
    const office = await perennials(page);
    await expect(
      office.getByRole('heading', { name: 'Vintage timeline' }),
    ).toBeVisible();
    await expect(
      office.getByText(/No year or vintage records yet\./),
    ).toBeVisible();
    test.fail(
      true,
      'gap: yieldHistory is not projected and no structure panel shows condition or resale, so stamps, the four yield slots and structure value have no year-boundary surface on the desk - gate 5 confirms they persist in state',
    );
    await expect(office.getByText(/structure/i).first()).toBeVisible();
    await expect(office.getByText(/resale/i).first()).toBeVisible();
    await expect(office.getByText(/advisory/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on a player surface; block and lot ids stay in a title.', async ({
    page,
  }) => {
    const office = await perennials(page);
    await plainLanguage(page);
    await expect(
      office.getByText(/get_perennial_profiles|establish_perennial_block/),
    ).toHaveCount(0);
  });

  test('Thin is bounded to the early window with a previewed load change; load, chill hours, pounds and dollars carry units.', async ({
    page,
  }) => {
    const office = await perennials(page);
    await expect(
      office.getByRole('heading', { name: 'Block hub' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: PE-01 - the thin form offers a bare cropLoadPct number with no 60% target, no bounds and no resulting-load line, and chill hours toward 800 never render because the field projection omits them',
    );
    await expect(
      office.getByRole('spinbutton', { name: /crop load/i }),
    ).toBeVisible();
    await expect(office.getByText(/target 60%/i)).toBeVisible();
    await expect(office.getByText(/chill/i).first()).toBeVisible();
    await expect(office.getByText(/800/).first()).toBeVisible();
  });

  test('Each care action ends in an in-dialog receipt with the posted stamp; a disabled action states its reason in text and a test names it.', async ({
    page,
  }) => {
    const office = await perennials(page);
    await expect(
      office.getByRole('heading', { name: 'Block hub' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the receipt stage renders a code and money lines only - no posted prune/thin stamp or load change - and a disabled care action states its reason only in a title attribute',
    );
    await expect(office.getByText(/pruned day|thinned day/i)).toBeVisible();
    await expect(office.getByText(/opens day 90|needs 2 owner hours/i)).toBeVisible();
  });

  test('The pre-harvest grade is marked as an estimate until the lot settles, and a missing record is not shown as zero.', async ({
    page,
  }) => {
    const office = await perennials(page);
    // The empty vintage table is honest: it says so instead of drawing zeroes.
    await expect(
      office.getByText(/No year or vintage records yet\./),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no pre-harvest grade is shown at all, so it cannot be labelled an estimate - the lot simply appears after harvest',
    );
    await expect(office.getByText(/estimate/i).first()).toBeVisible();
    await expect(office.getByText(/no harvest yet|juvenile/i).first()).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow and axe is clean of serious or critical violations with the thin dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'Thin perennial fruit');
    await expect(action).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });
});
