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
 * Consequence audit: cherry orchard block - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Crops desk cherry card (age, "harvest
 * in N years", load out of 68%, next window), the horizon card at
 * establishment, the prune and thin dialogs, the structure panel and the
 * remove confirmation.
 *
 * Analysis (Partially supported): the Perennial desk already shows a cherry
 * block's age, bearing countdown, crop load against the 68% engine target,
 * chill hours, resale value and wrap-aware prune/thin windows, but the
 * five-year horizon is only stated after establishment (and with wrong copy),
 * and there is no structure panel, yield-slot history, lien chip or in-dialog
 * care receipt.
 *
 * Results (prompt_results/consequences/crops/21-cherry-orchard): gates 8/10
 * pass (4 and 10 partial); findings 3 medium (CH-01..03), 2 low (CH-04..05).
 */
const prompt = loadPrompt('consequences/crops/21-cherry-orchard.md');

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

/** Open the establish dialog, the commitment the horizon criteria are about. */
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
  test('The five-year bearing horizon and no in-run sale path are stated before establishment.', async ({
    page,
  }) => {
    const action = await establish(page);
    await expect(action.getByLabel('Training system')).toBeVisible();
    test.fail(
      true,
      'gap: no horizon card exists in the establish flow; the only horizon copy is a post-hoc disabled Harvest title that hard-codes "year 4" although cherry bears at year 5',
    );
    await expect(action.getByText(/first bears in year 5/i)).toBeVisible();
    await expect(action.getByText(/no in-run sale path/i)).toBeVisible();
  });

  test('Harvest before age 5 is rejected as not bearing, with the bearing year named.', async ({
    page,
  }) => {
    const office = await perennials(page);
    await expect(
      office.getByRole('heading', { name: 'Block hub' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the not-bearing reason lives in a title attribute on a disabled button and the copy says "year 4 or later", so neither keyboard nor touch players see the bearing year named; the engine refuses with NOT_BEARING',
    );
    await expect(office.getByText(/not bearing/i).first()).toBeVisible();
    await expect(office.getByText(/first crop year 5/i).first()).toBeVisible();
  });

  test('The wrap-around prune window is reachable and readable.', async ({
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
      'gap: the window strip is a static role="img" bar (work-window-strip.tsx:42-68) that is not focusable or arrow-steppable, and the prune/thin dialogs do not restate the window or next open day',
    );
    const ribbon = office.getByRole('img', { name: /prune/i }).first();
    await expect(ribbon).toHaveAttribute('tabindex', '0');
    await expect(
      office.getByText(/opens day 355 · closes day 65/i),
    ).toBeVisible();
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
      'gap: fruit lots show only id, product, quantity, value and grade - no lien, buyer reply, refusal code or Dispose action',
    );
    await expect(office.getByText(/lien/i).first()).toBeVisible();
    await expect(
      office.getByRole('button', { name: /dispose/i }).first(),
    ).toBeVisible();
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
      'gap: the vintage table is not the four yield slots and advisory/skipped records are not marked, and no structure value is carried across the year boundary on the desk - gate 5 confirms they persist in state',
    );
    await expect(office.getByText(/advisory/i).first()).toBeVisible();
    await expect(office.getByText(/structure/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on a player surface; block ids stay in a title.', async ({
    page,
  }) => {
    const office = await perennials(page);
    await plainLanguage(page);
    await expect(
      office.getByText(/prune_perennial_block|thin_perennial_fruit/),
    ).toHaveCount(0);
  });

  test('Establish states the five-year horizon and no in-run sale path before the cost is confirmed, with acres bounded and defaulted.', async ({
    page,
  }) => {
    const action = await establish(page);
    await expect(action.getByLabel('Training system')).toBeVisible();
    test.fail(
      true,
      'gap: the establish dialog carries no horizon or no-sale-path note, and there is no bounded acre field defaulted from the field',
    );
    await expect(action.getByText(/first bears in year 5/i)).toBeVisible();
    await expect(action.getByLabel('Acres')).toBeVisible();
    await expect(action.getByText(/2,000,000/).first()).toBeVisible();
  });

  test('Harvest before age 5 is disabled with "juvenile - first crop year 5" in text; a test names that reason.', async ({
    page,
  }) => {
    const office = await perennials(page);
    await expect(
      office.getByRole('heading', { name: 'Block hub' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the disabled Harvest reason is a title attribute on a disabled button (perennial-desk.tsx:566-586), invisible to keyboard and touch, and the copy says "first fruit in year 4 or later" instead of cherry\'s year 5',
    );
    await expect(
      office.getByText(/juvenile - first crop year 5/i).first(),
    ).toBeVisible();
  });

  test('Prune and Thin are bounded to their wrap-aware windows; each care action ends in an in-dialog receipt with the posted stamp.', async ({
    page,
  }) => {
    const office = await perennials(page);
    await expect(
      office.getByRole('heading', { name: 'Block hub' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: CH-01 - prune/thin days are raw numbers with no window bounds, an in-window thin at the 68% target cannot raise the factor, and the generic wizard receipt shows a code and money lines only - no posted prune/thin stamp',
    );
    await expect(
      office.getByRole('spinbutton', { name: /prune day/i }),
    ).toBeVisible();
    await expect(office.getByText(/pruned day/i)).toBeVisible();
    await expect(office.getByText(/day 105.*day 165|days 105.165/i).first()).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow and axe is clean of serious or critical violations with the establish dialog open.', async ({
    page,
  }) => {
    const action = await establish(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(action.getByLabel('Training system')).toBeVisible();
  });
});
