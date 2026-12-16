import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  batchRollsBack,
  noEngineIds,
  noOverflow360,
} from '../../support/probes.ts';

/**
 * Forage cutter/mower - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Cut alfalfa" card with a quality gauge and
 * forecast, a Forage Planner with operation choice, a rain alert on a curing
 * windrow, a storage-full notice and a cover-termination card.
 *
 * Analysis (Partially supported): the machinery desk already has a forage
 * planner with the cut window, curing windrows carrying quality and moisture
 * gauges, cure advice, a bale-window estimate, the early-cut premium and rain
 * haircut multipliers and the baled lots, and mow/rake/bale are real actions;
 * but the four operations are scattered across buttons, the crop scope reads as
 * raw ids, the quality gauge has no premium marker or rain band, the rain alert
 * offers no choices or costs, and storage capacity and full-store honesty are
 * missing.
 *
 * Results (prompt_results/entity-readiness/equipment/forage-cutter): partially
 * functional; the mow/rake/bale loop is source-verified end to end and
 * economics are not established; findings 3 medium (FORAGE-01 full storage
 * blocks baling but not mowing, COLD-EXPOSURE-CAP, USED-BASIS) and 2 low
 * (COLD-WEAR-VALUE, LAYUP-DEAD-BRANCH).
 */
const prompt = loadPrompt('plan-prompt/equipment-27-forage-cutter.md');

/** The Equipment desk, where the forage planner and lots live. */
async function desk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Equipment');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can mow, rake and store forage without reading JSON or a tool name.', async ({
    page,
  }) => {
    const office = await desk(page);
    // The planner and its three real verbs are on the desk.
    await expect(
      office.getByRole('region', { name: 'Forage planner' }),
    ).toBeVisible();
    await expect(office.getByRole('button', { name: 'Mow forage' })).toBeVisible();
    await expect(office.getByRole('button', { name: 'Rake forage' })).toBeVisible();
    await expect(office.getByRole('button', { name: 'Bale forage' })).toBeVisible();
    await expect(
      office.getByRole('region', { name: 'Forage lots' }),
    ).toBeVisible();
    await expect(office.getByText('No baled forage on hand.')).toBeVisible();
  });

  test('The early-cut premium and the rain haircut are visible before confirming.', async ({
    page,
  }) => {
    const office = await desk(page);
    // The multipliers do print, as estimates.
    await expect(office.getByText(/Early cut pays ×/)).toBeVisible();
    await expect(office.getByText(/Multipliers are estimates/)).toBeVisible();
    test.fail(
      true,
      'gap: the multipliers are a sentence after the planner - the quality gauge has no premium marker or rain band, and there is no cut-now-versus-wait comparison; foragePriceFactor is 1.08 at cut day 0, falls 1.5%/day to 0.75 and is x0.85 when the windrow was rained on',
    );
    await expect(office.getByText(/Rain coming/)).toBeVisible();
  });

  test('The crop scope is explicit, and an out-of-scope crop is refused with a suggestion.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Shop', exact: true }).click();
    const shop = page.getByRole('dialog', { name: 'Farm shop' });
    await shop.getByRole('button', { name: 'equipment', exact: true }).click();
    await shop
      .locator('ul button', { hasText: 'Forage cutter/mower' })
      .first()
      .click();
    // The scope is printed, but as raw engine ids.
    await expect(shop.getByText('Crops: alfalfa, cover_mix')).toBeVisible();
    await shop.getByRole('button', { name: 'Close' }).click();
    await openOffice(page, 'Equipment');
    test.fail(
      true,
      'gap: the scope is raw ids in the shop, and an out-of-scope crop is refused by the engine with CROP_SCOPE_MISMATCH and no right-machine suggestion',
    );
    await expect(
      page.getByText(/This cutter is for alfalfa and cover mixes/),
    ).toBeVisible();
  });

  test('Rain on a curing windrow produces a visible alert with actionable choices.', async ({
    page,
  }) => {
    const office = await desk(page);
    test.fail(
      true,
      'gap: rain is a badge and a risk-days count - there is no alert estimating the eventual haircut and no Rake now / Accept the haircut choice with costs',
    );
    await expect(office.getByRole('region', { name: 'Rain alert' })).toBeVisible();
    await expect(
      office.getByRole('button', { name: /Rake now|Accept the haircut/ }),
    ).toBeVisible();
  });

  test('Storage capacity and lot quality are inspectable.', async ({
    page,
  }) => {
    const office = await desk(page);
    await expect(office.getByRole('region', { name: 'Forage lots' })).toBeVisible();
    test.fail(
      true,
      'gap: ForageLotView has no storage id or capacity, so a full barn cannot be seen before a failed job and no full-store notice with Sell or Move exists; FORAGE-01 also means storage is checked only at baling (STORAGE_FULL with nextStorage) - mowing and raking never consult it, so a full store can still strand a cut windrow',
    );
    await expect(office.getByRole('region', { name: 'Storage panel' })).toBeVisible();
  });

  test('Fuel, hours, condition and cash change exactly once.', async ({
    page,
  }) => {
    await desk(page);
    // Engine authority (stage 2): the cutter is 1,200,000 c with a 7-day lead
    // and the exact [alfalfa, cover_mix] scope.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const bought = await submitTurn(request, sessionId, [
        { name: 'buy_machine', args: { equipmentId: 'forage_cutter' } },
      ]);
      expect(bought.ok, `the cutter should be orderable: ${bought.code}`).toBe(
        true,
      );
      expect(bought.results[0]?.details?.['purchasePriceCents']).toBe(1_200_000);
      expect(bought.results[0]?.details?.['leadTimeDays']).toBe(7);
      expect(bought.results[0]?.details?.['delivered']).toBe(false);
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: no forage receipt shows fuel, hours, condition and cash settling exactly once',
    );
    await expect(
      page.getByRole('region', { name: 'Forage receipt' }),
    ).toBeVisible();
  });

  test('Cover termination books its N and residue in the same flow.', async ({
    page,
  }) => {
    const office = await desk(page);
    test.fail(
      true,
      'gap: terminate cover is not in the forage planner at all, and its N and residue result is never shown in the flow',
    );
    await expect(
      office.getByRole('region', { name: 'Cover termination' }),
    ).toBeVisible();
    await expect(office.getByText(/N credit|residue/i).first()).toBeVisible();
  });

  test('Retrying a rejected job does not double-charge or double-cut.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: a failed batch is not rolled back for the player - no receipt carries the rolledBack flag, so a retry cannot be shown to avoid a double post',
    );
    await batchRollsBack(page);
  });

  test('No raw tool name, JSON or id appears on the forage surface; the four operations read Mow, Rake, Harvest and Terminate cover, and out-of-scope crops are refused in plain words with the right machine suggested.', async ({
    page,
  }) => {
    const office = await desk(page);
    test.fail(
      true,
      'gap: the operations are scattered buttons, not a four-tab set - Harvest and Terminate cover are not in the planner, and the shop prints raw crop ids',
    );
    await noEngineIds(page);
    await expect(office.getByRole('tab', { name: 'Harvest' })).toBeVisible();
  });

  test('Invalid operations for the field\'s state are disabled with the reason on the tab, not hidden.', async ({
    page,
  }) => {
    const office = await desk(page);
    test.fail(
      true,
      'gap: there are no operation tabs; the buttons carry their reason only in a hover title, which keyboard and touch players cannot read',
    );
    await expect(
      office.getByRole('tab', { name: 'Rake forage' }),
    ).toBeVisible();
    await expect(
      office.getByRole('tab', { name: 'Rake forage' }),
    ).toHaveAttribute('aria-describedby');
  });

  test('The quality estimate, early-cut premium and rain haircut are labelled estimates, and an unmeasured lot shows "quality not measured", never a prime grade.', async ({
    page,
  }) => {
    const office = await desk(page);
    await expect(office.getByText(/Multipliers are estimates/)).toBeVisible();
    test.fail(
      true,
      'gap: an unmeasured lot has no honest state - the lots list simply omits it, so "quality not measured" never appears',
    );
    await expect(office.getByText(/quality not measured/i)).toBeVisible();
  });

  test('The deal (operation, acres, hours, litres, dollars, quality, premium/haircut, rain risk) is visible before commit, and the receipt keeps the lot grade and premium or haircut.', async ({
    page,
  }) => {
    await desk(page);
    test.fail(
      true,
      'gap: no forage operation previews a deal and no receipt keeps a lot grade with its premium or haircut',
    );
    await expect(page.getByRole('region', { name: 'Forage deal' })).toBeVisible();
  });

  test('At 360 px the planner and storage table have no horizontal overflow and axe is clean with the rain alert open; a test names the storage honesty rule (never claim bales were stored when full storage blocked intake).', async ({
    page,
  }) => {
    const office = await desk(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the storage table and rain alert do not exist; only the Equipment desk can be measured at 360 px',
    );
    await axeClean(page, { dialog: true });
    await expect(office.getByRole('region', { name: 'Storage panel' })).toBeVisible();
  });
});
