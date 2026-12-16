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
  unitsOnNumbers,
} from '../../../support/probes.ts';

/**
 * Consequence audit: strawberry planting block - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Crops desk strawberry card (age, "bears
 * this year", load out of 75%, next window), the provisional badge on the
 * lot, the prune and thin dialogs, the harvest card, the fruit-lot gate with
 * its haircut line, and the remove confirmation.
 *
 * Analysis (Partially supported): the first-year-bearing block, wrap-aware
 * care windows, harvest into a FRUIT- lot and a single fruit-sale outlet
 * already exist, but the provisional tag and the haircut that define this
 * block are never shown in Guided Farm: the lot displays only the
 * already-haircut book value, and the sale previews neither the haircut nor
 * the unhaircut number.
 *
 * Results (prompt_results/consequences/crops/22-strawberry-planting): gates
 * 8/10 pass (4 and 10 partial); findings 3 medium (ST-01..03), 3 low
 * (ST-04..06).
 */
const prompt = loadPrompt('consequences/crops/22-strawberry-planting.md');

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

/** Open the establish dialog, where the provisional disclosure belongs. */
async function establish(page: Page) {
  await startFarm(page);
  const action = await openAction(page, 'Establish perennial block');
  await expect(
    action.getByRole('heading', { name: 'Establish perennial block' }),
  ).toBeVisible();
  return action;
}

/** Open the fruit-sale gate, where the haircut must be repeated. */
async function saleGate(page: Page) {
  await startFarm(page);
  const action = await openAction(page, 'Sell perennial fruit');
  await expect(
    action.getByRole('heading', { name: 'Sell perennial fruit' }),
  ).toBeVisible();
  return action;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The provisional status and haircut are disclosed before establishment and again at sale.', async ({
    page,
  }) => {
    const action = await establish(page);
    await expect(action.getByLabel('Training system')).toBeVisible();
    test.fail(
      true,
      'gap: no Guided Farm surface reads the provisional disclosure - the only "provisional" badges in the dashboard are pest-pressure ones; ST-05 notes the haircut is a flat 50% register tolerance, not a calibrated band',
    );
    await expect(action.getByText(/provisional/i)).toBeVisible();
    await expect(action.getByText(/haircut/i)).toBeVisible();
    await expect(action.getByText(/50%/).first()).toBeVisible();
  });

  test('The unhaircut value is never presented as payable at any outlet.', async ({
    page,
  }) => {
    const action = await saleGate(page);
    await expect(action).toBeVisible();
    test.fail(
      true,
      'gap: the unhaircut value is never shown at all, so neither its not-payable marking nor the refusal for demanding it has a UI counterpart - gate 8 confirms the sale pays lot.valueCents and only reports provisionalUnhaircutValueCents',
    );
    await expect(action.getByText(/not payable/i)).toBeVisible();
  });

  test('The first-year bearing gate works and the lot carries its provisional tags.', async ({
    page,
  }) => {
    const office = await perennials(page);
    await expect(
      office.getByRole('heading', { name: 'Fruit lots' }),
    ).toBeVisible();
    await expect(
      office.getByText(/No fruit lots in the records\./),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the engine tags the first-year lot provisional (provisional, provisionalConstantId, provisionalHaircutPct, provisionalUnhaircutValueCents) but the lot view drops the tags - it shows id, product, quantity, value and grade only, with the value already post-haircut and unlabelled',
    );
    await expect(
      office.getByText(/provisional/i).first(),
    ).toBeVisible();
    await expect(office.getByText(/bears this year/i).first()).toBeVisible();
  });

  test('Prune and thin windows, including the wrap, are reachable and shown.', async ({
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
      'gap: the window strip is a static role="img" bar (work-window-strip.tsx:42-68) and the thin dialog shows neither the 90-150 window, the 75% target nor a load preview',
    );
    const ribbon = office.getByRole('img', { name: /prune/i }).first();
    await expect(ribbon).toHaveAttribute('tabindex', '0');
    await expect(office.getByText(/day 340.*day 60/i)).toBeVisible();
    await expect(office.getByText(/day 90.*day 150/i).first()).toBeVisible();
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
    test.fail(
      true,
      'gap: fruit lots carry no lien, buyer reply, refusal code or Dispose verb, although the sale path refuses a lien and an unsound grade',
    );
    await expect(office.getByText(/lien/i).first()).toBeVisible();
    await expect(
      office.getByRole('button', { name: /dispose/i }).first(),
    ).toBeVisible();
  });

  test('Stamps, provisional tags and structure value survive the year boundary.', async ({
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
      'gap: the vintage table is not the four yield slots, no provisional tag is carried onto a lot, and no structure value is shown across the year boundary - gate 5 confirms the provisional constant id persists on lots',
    );
    await expect(office.getByText(/provisional/i).first()).toBeVisible();
    await expect(office.getByText(/structure/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on a player surface; `FAST_BEARING_PERENNIAL_PROVISIONAL` and `sell_perennial_fruit` stay in a title or disclosure.', async ({
    page,
  }) => {
    const office = await perennials(page);
    await plainLanguage(page);
    await expect(
      office.getByText(
        /FAST_BEARING_PERENNIAL_PROVISIONAL|sell_perennial_fruit/,
      ),
    ).toHaveCount(0);
  });

  test('The haircut is applied in the sale preview and repeated on the in-dialog ticket; the unhaircut value is never shown as payable.', async ({
    page,
  }) => {
    const action = await saleGate(page);
    await expect(action).toBeVisible();
    test.fail(
      true,
      'gap: sell_perennial_fruit is a specialist tool with no sale-gate summary - the deal section shows only the selected lot, with no haircut, net or unhaircut line, and the receipt prints cents as bare integers',
    );
    await expect(action.getByText(/haircut/i)).toBeVisible();
    await expect(action.getByText(/you receive/i)).toBeVisible();
    await expect(action.getByText(/estimate before haircut/i)).toBeVisible();
  });

  test('Load, chill hours, pounds and dollars carry units; a missing haircut quote is stated, not shown as zero or full.', async ({
    page,
  }) => {
    const office = await perennials(page);
    await unitsOnNumbers(page);
    await expect(
      office.getByText(/Day \d+ · \w+ · \$[\d,]+ cash/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no surface states a missing haircut quote in words - the haircut is never shown at all, so the player cannot tell "not yet quoted" from 0% or the full amount',
    );
    await expect(
      office.getByText(/haircut not yet quoted|haircut not published/i),
    ).toBeVisible();
  });

  test('A disabled Sell states its reason in text; a test names the reason and the release action.', async ({
    page,
  }) => {
    const action = await saleGate(page);
    await expect(action).toBeVisible();
    test.fail(
      true,
      'gap: a disabled sale states its reason only in a title attribute, and the refusal copy does not name the release action (release the lien or wait) in text',
    );
    await expect(action.getByText(/release/i)).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow and axe is clean of serious or critical violations with the sale gate open.', async ({
    page,
  }) => {
    await saleGate(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });
});
