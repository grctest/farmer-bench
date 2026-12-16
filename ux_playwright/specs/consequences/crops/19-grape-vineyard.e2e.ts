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
 * Consequence audit: grape vineyard block - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Crops desk vineyard card (training
 * system, age, load, next window), the establish dialog with the training
 * comparison, prune and thin dialogs, the harvest card, the fruit-lot sale
 * gate, the structure panel and the remove confirmation.
 *
 * Analysis (Partially supported): the Perennials desk draws block cards, the
 * wrap-aware prune and thin season windows, bearing state, load against the
 * engine target, chill shortfall, fruit lots and care shortcuts, but the
 * training system is chosen blind in a free-text field, never shown on the
 * block card, and its promised yield factor is never repeated at the lot, so
 * the one decision the prompt is built around is invisible from planting to
 * sale.
 *
 * Results (prompt_results/consequences/crops/19-grape-vineyard): gates 8/10
 * pass (4 and 10 partial); findings 3 medium (GR-01..03), 2 low (GR-04..05).
 */
const prompt = loadPrompt('consequences/crops/19-grape-vineyard.md');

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

/** Open the establish dialog, where the training system is committed. */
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
      'gap: the establish step carries no three-year bearing wait and no run-horizon note; the only horizon sentence is the disabled Harvest title after a block exists, while the engine discloses bearsWithinHorizon: false for a 365-day run',
    );
    await expect(
      action.getByText(/three years|year 3|run horizon|may not pay back/i),
    ).toBeVisible();
    await expect(action.getByText(/bears within horizon|not bearing/i).first()).toBeVisible();
  });

  test('Both training systems show their yield and cost factors before commitment.', async ({
    page,
  }) => {
    const action = await establish(page);
    // Training is required, so the form always renders it - as free text.
    await expect(action.getByLabel('Training system')).toBeVisible();
    test.fail(
      true,
      'gap: training systems are a blind text field with no curated options, so pergola (1.15x yield / 1.18x cost) versus spur-pruned (0.96x / 0.92x) is invisible at the moment it is paid for',
    );
    await expect(
      action.getByRole('radio', { name: /pergola/i }),
    ).toBeVisible();
    await expect(
      action.getByRole('radio', { name: /spur.pruned/i }),
    ).toBeVisible();
    await expect(action.getByText(/1\.15x/)).toBeVisible();
    await expect(action.getByText(/1\.18x/)).toBeVisible();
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
      'gap: the window is a non-focusable role="img" strip with a static caption (work-window-strip.tsx), so the wrap-around prune window cannot be stepped from the keyboard; the engine publishes the 345-60 window and a severity step after 30 late days',
    );
    const ribbon = office.getByRole('img', { name: /prune/i }).first();
    await expect(ribbon).toHaveAttribute('tabindex', '0');
    await expect(
      office.getByText(/day 345 through day 60/i),
    ).toBeVisible();
    await expect(office.getByText(/30 days late|next open day/i).first()).toBeVisible();
  });

  test('A refused or liened lot cannot be sold, and disposal posts once.', async ({
    page,
  }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      // Gate 8: a `sample` grade is refused everywhere and only paid
      // disposal (2,500¢ flat) clears it; a pledged lot is refused too.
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
      'gap: the lot card shows grade, pounds and value only - no lien chip with its holder, no Sell and no Dispose',
    );
    await expect(office.getByText(/lien/i).first()).toBeVisible();
    await expect(
      office.getByRole('button', { name: /^Sell/ }).first(),
    ).toBeVisible();
    await expect(office.getByText(/2,500/).first()).toBeVisible();
  });

  test('Care stamps, yield slots and structure value survive the year boundary.', async ({
    page,
  }) => {
    const office = await perennials(page);
    await expect(
      office.getByRole('heading', { name: 'Block board' }),
    ).toBeVisible();
    await expect(
      office.getByRole('heading', { name: 'Vintage timeline' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the four yield slots are not projected and no structure panel shows condition or resale, so nothing carries care stamps or structure value across the year boundary on the desk - gate 5 confirms state persists',
    );
    await expect(office.getByText(/structure/i).first()).toBeVisible();
    await expect(office.getByText(/resale/i).first()).toBeVisible();
    await expect(office.getByText(/advisory/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on a player surface; `get_perennial_profiles` and block ids stay in a title.', async ({
    page,
  }) => {
    const office = await perennials(page);
    await plainLanguage(page);
    await expect(office.getByText(/get_perennial_profiles/)).toHaveCount(0);
  });

  test('Establish shows both training systems as named options with yield and cost before commitment; acres are bounded and defaulted.', async ({
    page,
  }) => {
    const action = await establish(page);
    await expect(action.getByLabel('Training system')).toBeVisible();
    test.fail(
      true,
      'gap: the establish form renders training as free text with no pergola / spur-pruned cards, no yield and cost factors, and no bounded defaulted acre field',
    );
    await expect(
      action.getByRole('radio', { name: /pergola/i }),
    ).toBeVisible();
    await expect(
      action.getByRole('radio', { name: /spur.pruned/i }),
    ).toBeVisible();
    await expect(action.getByText(/0\.96x/)).toBeVisible();
    await expect(action.getByLabel('Acres')).toBeVisible();
    await expect(action.getByText(/2,200,000/).first()).toBeVisible();
  });

  test('Prune and Thin are bounded to their wrap-aware windows and show the expected load effect beside the choice.', async ({
    page,
  }) => {
    const office = await perennials(page);
    await expect(
      office.getByRole('heading', { name: 'Block hub' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: GR-01 - the thin dialog offers a free numeric cropLoadPct with no 70% target, no bounds and no load preview, and prune/thin days are raw numbers with no window state; an in-window thin at target earns no factor gain',
    );
    await expect(
      office.getByRole('spinbutton', { name: /prune day/i }),
    ).toBeVisible();
    await expect(office.getByText(/target 70%/i)).toBeVisible();
    await expect(office.getByText(/day 110.*day 170|days 110.170/i).first()).toBeVisible();
  });

  test('Each care action ends in an in-dialog receipt with the posted stamp and value change; a disabled action states its reason in text.', async ({
    page,
  }) => {
    const office = await perennials(page);
    await expect(
      office.getByRole('heading', { name: 'Block hub' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the receipt stage renders a code and money lines only - no posted prune/thin stamp and no structure value change - and a disabled care action states its reason only in a title attribute',
    );
    await expect(office.getByText(/pruned day/i)).toBeVisible();
    await expect(office.getByText(/value/i).first()).toBeVisible();
    await expect(office.getByText(/opens day 345|needs 2 owner hours/i)).toBeVisible();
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
