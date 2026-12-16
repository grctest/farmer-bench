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
 * Consequence audit: apple orchard block - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Crops desk apple card (age, juvenile
 * banner, crop load, next window), the establish dialog with training
 * systems, the prune and thin dialogs, the biennial strip, the harvest card,
 * the fruit-lot drawer, the lien note and the remove confirmation.
 *
 * Analysis (Partially supported): the Perennials desk already lists blocks,
 * draws the wrap-around prune and thin windows with a today marker, shows
 * bearing state, crop load against the engine target, chill shortfall, frost
 * warnings, fruit lots and prune/thin/harvest shortcuts, but the
 * training-system comparison, horizon note before establishment, biennial
 * strip from real yield history, load meter, structure resale, lien on the lot
 * and in-dialog care receipts are missing or mis-wired.
 *
 * Results (prompt_results/consequences/crops/18-apple-orchard): gates 8/10
 * pass (4 and 10 partial); findings 3 medium (AP-01..03), 2 low (AP-04..05).
 */
const prompt = loadPrompt('consequences/crops/18-apple-orchard.md');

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
  test('The four-year bearing wait and the run horizon are stated before establishment.', async ({
    page,
  }) => {
    const action = await establish(page);
    // Training is the one required choice the establish form really renders.
    await expect(action.getByLabel('Training system')).toBeVisible();
    test.fail(
      true,
      'gap: the establish dialog states neither the four-year bearing wait nor the run horizon; the only horizon sentence is the disabled Harvest title on the block hub after a block exists (perennial-desk.tsx:633-639), while the engine discloses bearsWithinHorizon: false for a 365-day run',
    );
    await expect(
      action.getByText(/first bears in year 4|four years|run horizon|may not pay back/i),
    ).toBeVisible();
    await expect(action.getByText(/bears within horizon|not bearing/i).first()).toBeVisible();
  });

  test('The wrap-around prune window is usable by keyboard and readable in words.', async ({
    page,
  }) => {
    const office = await perennials(page);
    await expect(
      office.getByRole('heading', { name: 'Window alerts' }),
    ).toBeVisible();
    // The desk already explains an empty window list in words.
    await expect(
      office.getByText(/No prune, thin or harvest windows ahead\./),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the window is drawn as a non-focusable role="img" strip with a static caption (work-window-strip.tsx), so there is no keyboard control to step the wrap-around prune window; the engine does publish the window and a severity step after 30 late days',
    );
    const ribbon = office.getByRole('img', { name: /prune/i }).first();
    await expect(ribbon).toHaveAttribute('tabindex', '0');
    await expect(
      office.getByText(/open day 350 through day 70/i),
    ).toBeVisible();
    await expect(office.getByText(/30 days late|next open day/i).first()).toBeVisible();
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
      'gap: crop load is a text line with an over-target warning, not a meter, and no harvest-factor change from a skipped prune or an overload is shown - the engine applies x0.85 for a missed prune and up to x0.75 for an overload inside the 0.6-1.2 clamp',
    );
    await expect(office.getByText(/crop load/i).first()).toBeVisible();
    await expect(office.getByText(/harvest factor/i).first()).toBeVisible();
    await expect(office.getByText(/0\.85/).first()).toBeVisible();
    await expect(office.getByText(/0\.6.*1\.2|clamp/i).first()).toBeVisible();
  });

  test('The biennial swing is explained rather than appearing as random loss.', async ({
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
      'gap: AP-04 - yieldHistory is engine state that perennialBlockView never publishes, so the vintage timeline is empty for a normal block and the 0.18 swing reads as bad luck; advisory rows can also evict real history from the bounded four-entry list',
    );
    await expect(
      office.getByText(/biennial|last year.s heavy crop/i).first(),
    ).toBeVisible();
    await expect(office.getByText(/0\.18/).first()).toBeVisible();
  });

  test('A refused or liened fruit lot cannot be sold, and disposal posts once.', async ({
    page,
  }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      // Gate 8: a `sample` grade is refused at every outlet and only paid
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
      'gap: the fruit-lot card shows grade, pounds and value only - no lien state, no holder and no Sell button; a liened lot is only refused after opening sell_perennial_fruit',
    );
    await expect(office.getByText(/lien/i).first()).toBeVisible();
    await expect(
      office.getByRole('button', { name: /^Sell/ }).first(),
    ).toBeVisible();
    await expect(office.getByText(/2,500/).first()).toBeVisible();
  });

  test('Care stamps, yield history, structure condition and resale survive the year boundary.', async ({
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
      'gap: no structure panel shows condition or resale, yield history is not projected, and care stamps are not carried across the year boundary on the desk - gate 5 confirms the block, structure resale and four-season history persist in state',
    );
    await expect(office.getByText(/structure/i).first()).toBeVisible();
    await expect(office.getByText(/resale/i).first()).toBeVisible();
    await expect(office.getByText(/NAV, not cash/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on a player surface; `establish_perennial_block` and the lot ids stay in a title or drawer.', async ({
    page,
  }) => {
    const office = await perennials(page);
    await plainLanguage(page);
    await expect(
      office.getByText(/establish_perennial_block/),
    ).toHaveCount(0);
  });

  test('Establish shows training systems as named options with their effects, acres bounded and defaulted, and the horizon note before the cost is confirmed.', async ({
    page,
  }) => {
    const action = await establish(page);
    await expect(action.getByLabel('Training system')).toBeVisible();
    test.fail(
      true,
      'gap: training systems are a blind text field - action-fields.ts has no curated options, so the open-center / vertical-shoot / pergola yield and cost trade-offs are invisible at commitment',
    );
    await expect(
      action.getByRole('radio', { name: /open center/i }),
    ).toBeVisible();
    await expect(action.getByText(/1\.08x|yield factor/i)).toBeVisible();
    await expect(action.getByLabel('Acres')).toBeVisible();
    await expect(action.getByText(/1,800,000|horizon/i).first()).toBeVisible();
  });

  test('Prune and Thin days are bounded to their windows with the wrap handled in one control; the expected load or factor change is visible before confirm.', async ({
    page,
  }) => {
    const office = await perennials(page);
    await expect(
      office.getByRole('heading', { name: 'Block hub' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: AP-01 - care dialogs carry no window state and the prune day is a free day number, not a wrap-aware bounded control; no expected load or factor change is shown before confirm, and an in-window thin at the 65% target cannot raise the factor',
    );
    await expect(
      office.getByRole('spinbutton', { name: /prune day/i }),
    ).toBeVisible();
    await expect(office.getByText(/load .*65%/i)).toBeVisible();
    await expect(office.getByText(/days 350.70|day 350.*day 70/i).first()).toBeVisible();
  });

  test('Prune, thin and harvest end in an in-dialog receipt with the posted stamp and factor; a disabled action states its reason in text.', async ({
    page,
  }) => {
    const office = await perennials(page);
    await expect(
      office.getByRole('heading', { name: 'Block hub' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the receipt stage renders money lines and a code only - no posted prune/thin stamp or factor - and a disabled Harvest states its reason only in a title attribute (OWNER_HOURS_EXCEEDED / NOT_BEARING are the engine refusals)',
    );
    await expect(office.getByText(/pruned day/i)).toBeVisible();
    await expect(office.getByText(/factor/i).first()).toBeVisible();
    await expect(office.getByText(/needs 2 owner hours|opens day 350/i)).toBeVisible();
  });

  test('At 360 px the window ribbon is readable with no horizontal overflow, and axe is clean of serious or critical violations with the establish dialog open.', async ({
    page,
  }) => {
    const action = await establish(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(action.getByLabel('Training system')).toBeVisible();
  });
});
