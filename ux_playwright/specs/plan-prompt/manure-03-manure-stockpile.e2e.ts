import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openOffice,
  stopSession,
  turnContext,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  batchRollsBack,
  noEngineIds,
  noOverflow360,
  noRawCodes,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Manure stockpile - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Stockpile card in the Manure hub with a
 * fill gauge and a weather exposure note; a spread suggestion; an inbox card
 * before a storm or a full pile.
 *
 * Analysis (Partially supported): the stockpile has a real card with a gauge,
 * the smallest overflow fine, a comparison against pit and lagoon and an
 * honest `runoff not modelled` note, plus a worked empty state and the shared
 * spread wizard; but the weather-exposure chip is missing, the upgrade
 * comparison omits cost per kg and exposure, and the copy simultaneously warns
 * about runoff and says it is not modelled.
 *
 * Results (prompt_results/entity-readiness/manure/stockpile): partially
 * functional; no runtime probe, 8 stages fully functional, stage 3 and 9
 * partial; findings 1 high, 2 medium, 2 low - the manage_manure provider
 * schema omits required arguments (MNP-STK-01), overflow is fined once per
 * episode (MNP-STK-02) and turn labour is deferred and double counted
 * (MNP-STK-03).
 */
const prompt = loadPrompt('plan-prompt/manure-03-manure-stockpile.md');

/** Open the Manure hub, which carries storage, compost, land return and compliance. */
async function manureDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Manure');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Manure desk' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can register a stockpile, haul, spread and file without reading JSON or a tool name.', async ({
    page,
  }) => {
    const office = await manureDesk(page);
    for (const tab of ['Storage', 'Compost', 'Land return', 'Compliance']) {
      await expect(office.getByRole('tab', { name: tab })).toBeVisible();
    }
    await expect(office.getByText('Waste duties')).toBeVisible();
    // Engine authority (stage 1): the storage and application tools exist,
    // even though the provider schema cannot express every argument.
    const { sessionId } = await createSession(page.request);
    try {
      const context = await turnContext(page.request, sessionId);
      const names = (context.tools ?? []).map((tool) => tool.name);
      expect(names, 'the manure storage tool exists').toContain('manage_manure');
      expect(names, 'the manure application tool exists').toContain('apply_manure');
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the MMP card quotes get_mmp_status to the player (manure-plan.ts:280-282) and the fee quote and construction-review notice read "not published" (manure-desk.tsx:794-797, 843-846)',
    );
    await plainLanguage(page);
  });

  test('The pile shows capacity, fill and overflow fine before a spill.', async ({
    page,
  }) => {
    const office = await manureDesk(page);
    await office.getByRole('tab', { name: 'Storage' }).click();
    await expect(office.getByRole('tabpanel', { name: 'Storage' })).toBeVisible();
    test.fail(
      true,
      'gap: no stockpile exists at the start (the empty state is the only storage content), so capacity, fill and the overflow fine are not on screen until one is registered; MNP-STK-02 adds that a full stockpile is fined once per episode (8,000¢), not per Night',
    );
    await expect(office.getByText(/fine if it spills/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The stockpile-versus-pit-versus-lagoon comparison is understandable.', async ({
    page,
  }) => {
    const office = await manureDesk(page);
    // The empty state names the stockpile as the cheapest start.
    await expect(
      office.getByText(/stockpile is the cheapest start/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the comparison is not a decision - it lacks cost per kg ("Cost per kg of capacity is not published", manure-desk.tsx:373-375), footprint, capacity for unbuilt kinds and exposure',
    );
    await expect(office.getByText('Compare storage')).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Setbacks and the winter gate are shown before spreading.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'Apply manure');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(action.getByText(/setback/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: distances are typed by the player because setbacks are not on the field record (manure-spread-wizard.tsx:289-319), and the winter ban is text only (343-348) - no gate shows pass/fail before confirmation',
    );
    await expect(action.getByText(/setback.*(pass|fail)/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Mass leaving the pile arrives at the field or compost.', async ({
    page,
  }) => {
    const office = await manureDesk(page);
    await office.getByRole('tab', { name: 'Land return' }).click();
    await expect(
      office.getByRole('tabpanel', { name: 'Land return' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the mass strip only appears after applications exist and the desk says "Unaccounted mass is not published" (manure-desk.tsx:689-692) - nothing reconciles what left the pile with what arrived at the field or windrow, and MNP-STK-01 keeps fieldId out of the advertised manage_manure schema',
    );
    await expect(office.getByText(/unaccounted/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A refused spread changes nothing.', async ({ page }) => {
    await batchRollsBack(page);
  });

  test('Weather exposure is visible and explained.', async ({ page }) => {
    await manureDesk(page);
    test.fail(
      true,
      'gap: exposure is asserted and denied in the same panel - the storage panel says a near-full stockpile "is exposed to runoff" (manure-desk.tsx:458-463) while the comparison says "Stockpile runoff risk: not modelled by the engine" (380-383); the weather forecast in the context is never read',
    );
    await expect(page.getByText(/rain forecast/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('No raw tool name, field id or storage id appears on the card or the spread dialog; entities are pickers.', async ({
    page,
  }) => {
    await manureDesk(page);
    test.fail(
      true,
      'gap: facility ids print in mono (manure-desk.tsx:260), the stored-volume badge sums unmatched units (1163-1172), and the MMP card repeats a tool name',
    );
    await noRawCodes(page);
    await noEngineIds(page);
  });

  test('The spread rate is bounded by the field cap, unit-labelled and defaulted, and the overflow fine is shown with its trigger.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'Apply manure');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the application form takes a manure kg amount rather than a kg/acre rate with the field-cap bound and default, and the overflow fine is not paired with the fill that triggers it',
    );
    await expect(action.getByText(/kg\/acre/i)).toBeVisible({ timeout: 2_000 });
  });

  test('The deal - nutrient credit, cost, gate results - is visible before confirming, and a haul ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'Apply manure');
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(
      action.getByText(/That (is|did not go through)|Code: /).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the application form previews no nutrient credit, cost or gate results, and the generic receipt has no haul summary',
    );
    await expect(action.getByText(/kg N credited/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A keyboard-only player can haul and spread, and the 360 px card has no horizontal overflow with an axe-clean exposure chip.', async ({
    page,
  }) => {
    await manureDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no exposure chip to be axe-clean, the gauge name does not match its visible sentence (game-ui.tsx:173-192), and the haul and spread path is not keyboard-complete',
    );
    await expect(page.getByText(/rain forecast/i)).toBeVisible({
      timeout: 2_000,
    });
  });
});
