import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openOffice,
  openTray,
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
 * Manure lagoon - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Lagoon card in the Manure hub with a level
 * gauge and spill forecast; a pump suggestion; an inbox card when the level
 * rises past comfort; a construction-review notice card.
 *
 * Analysis (Partially supported): the lagoon appears as a real storage card
 * with a fill gauge, days-to-full estimate, the largest overflow fine and
 * freeboard, and the hub carries compliance and penalty history; but there is
 * no spill forecast, no construction-review notice, no pump verb, and the
 * spread sheet cannot bound a pump volume by the lagoon or by the field's
 * agronomic cap.
 *
 * Results (prompt_results/entity-readiness/manure/lagoon): partially
 * functional; no runtime probe, 8 stages fully functional, stage 3 and 9
 * partial; findings 1 high, 2 medium, 2 low - the manage_manure provider
 * schema omits required arguments (MNP-LAG-01), overflow is fined once per
 * episode (MNP-LAG-02) and turn labour is deferred and double counted
 * (MNP-LAG-03).
 */
const prompt = loadPrompt('plan-prompt/manure-02-manure-lagoon.md');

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
  test('A student can register a lagoon, pump, spread and file without reading JSON or a tool name.', async ({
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
      'gap: there is no pump verb - manage_manure supports register/status/haul/sell/pile/turn/apply (registry/manure-storage.ts:98-281) - and the MMP card quotes a tool name to the player (manure-plan.ts:280-282)',
    );
    await plainLanguage(page);
  });

  test('The level, days to full and overflow fine are visible before a spill.', async ({
    page,
  }) => {
    const office = await manureDesk(page);
    await office.getByRole('tab', { name: 'Storage' }).click();
    await expect(office.getByRole('tabpanel', { name: 'Storage' })).toBeVisible();
    test.fail(
      true,
      'gap: a fresh farm registers no lagoon, and the desk says the engine publishes days-to-full as an estimate, not a daily level projection (manure-desk.tsx:376-379) - no level, forecast or fine is on screen until a facility exists; MNP-LAG-02 adds that a full lagoon is fined once per episode (18,000¢), not per Night',
    );
    await expect(office.getByText(/days? to full/i)).toBeVisible({
      timeout: 2_000,
    });
    await expect(office.getByText(/fine/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The construction-review threshold produces a notice with a filing action.', async ({
    page,
  }) => {
    const office = await manureDesk(page);
    await office.getByRole('tab', { name: 'Compliance' }).click();
    await expect(office.getByRole('tabpanel', { name: 'Compliance' })).toBeVisible();
    // The row is honest about the absence, which is the supported part.
    await expect(office.getByText(/construction review/i).first()).toBeVisible();
    // Engine authority (stage 4): the 1,000 AU review is enforced and the
    // filing tool accepts the construction-review report.
    const { sessionId } = await createSession(page.request);
    try {
      const context = await turnContext(page.request, sessionId);
      const names = (context.tools ?? []).map((tool) => tool.name);
      expect(names, 'the report filing tool exists').toContain('file_report');
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: construction review is invisible as an event - the desk prints "Not published" (manure-desk.tsx:843-846) with no deadline and no Prepare report button, even though the 1,000 AU rule and the filing action exist (manure-management.ts:156-158, registry/compliance.ts:513-549)',
    );
    await expect(
      office.getByRole('button', { name: /prepare report/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Setbacks and the winter gate are shown before every spread.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'Apply manure');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(action.getByText(/setback/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: distances are typed by the player because setbacks are not on the field record (manure-spread-wizard.tsx:289-319), and the winter ban is text only (343-348) - no gate shows a pass/fail result before confirmation',
    );
    await expect(action.getByText(/setback.*(pass|fail)/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Pumping reconciles the lagoon level with the field nutrients.', async ({
    page,
  }) => {
    const office = await manureDesk(page);
    await office.getByRole('tab', { name: 'Land return' }).click();
    await expect(
      office.getByRole('tabpanel', { name: 'Land return' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no receipt or card reconciles the lagoon level after a pump with the nutrients credited to the field - the mass strip only appears after applications exist, and MNP-LAG-01 keeps fieldId out of the advertised manage_manure schema',
    );
    await expect(office.getByText(/level after/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A spill posts one fine and stays visible in the journal.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await expect(
      page.getByRole('region', { name: /Journal turns/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the engine caps the level and writes MANURE_OVERFLOW (manure-storage.ts:577-624), but no spill report names the spilled kg, the posted fine and the journal line',
    );
    await expect(page.getByRole('region', { name: /spill/i })).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A refused action changes nothing.', async ({ page }) => {
    await batchRollsBack(page);
  });

  test('No raw tool name, field id or storage id appears on the lagoon card or the pump dialog; entities are pickers with labels.', async ({
    page,
  }) => {
    await manureDesk(page);
    test.fail(
      true,
      'gap: facility ids print in mono (manure-desk.tsx:260), application rows are id-and-field walls (700-714), and the gauge name is only "Pit fill" (game-ui.tsx:173-192) while the visible sentence carries the percent and word',
    );
    await noRawCodes(page);
    await noEngineIds(page);
  });

  test('The pump volume and spread rate are bounded, unit-labelled and defaulted, and the spill forecast is visually separated from the settled level.', async ({
    page,
  }) => {
    const office = await manureDesk(page);
    await office.getByRole('tab', { name: 'Storage' }).click();
    test.fail(
      true,
      'gap: no pump-volume control exists (the wizard amount is min 1, max 500 tonnes, manure-spread-wizard.tsx:256-269) and the seven-day spill forecast is explicitly not published (manure-desk.tsx:376-379), so it cannot be separated from the settled level',
    );
    await expect(office.getByText(/projected spill|spill forecast/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The deal - level after, cost, nutrient credit, gates - is visible before confirming, and a pump ends in an in-dialog receipt.', async ({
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
      'gap: the application form previews no level after, cost or nutrient credit, and its generic receipt has no pump summary',
    );
    await expect(action.getByText(/level after/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A keyboard-only player can pump and spread, and the 360 px card has no horizontal overflow with an axe-clean gauge whose name matches its visible text.', async ({
    page,
  }) => {
    await manureDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no pump dialog to keyboard through, and the gauge accessible name is "${facility.label} fill" (game-ui.tsx:173-192) rather than the visible "82% - nearly full" sentence',
    );
    await expect(
      page.getByRole('progressbar', { name: /lagoon|level|fill/i }).first(),
    ).toBeVisible({ timeout: 2_000 });
  });
});
