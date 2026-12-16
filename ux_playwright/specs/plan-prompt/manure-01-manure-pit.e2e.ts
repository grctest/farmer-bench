import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openOffice,
  stopSession,
  submitTurn,
  turnContext,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  batchRollsBack,
  noEngineIds,
  noRawCodes,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Manure pit - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Manure hub card on the barn; a storage
 * card with a fill gauge; a "Spread" suggestion when a field can take it; an
 * inbox card when the pit nears full.
 *
 * Analysis (Partially supported): the Manure desk is a deep, honest surface:
 * per-facility fill gauges with kg, percent, a word, days to full and the
 * overflow fine, a compost tab, a land-return ledger, MMP compliance, waste
 * duties and a guided spread wizard with a labelled estimate; but the hub
 * lives in the Office dialog rather than on the barn, the spread gates are
 * typed in by the player because field setbacks are not published, the winter
 * ban only warns, and the Spread button forgets which pit it came from.
 *
 * Results (prompt_results/entity-readiness/manure/pit): partially functional;
 * no runtime probe, 8 stages fully functional, stage 3 and 9 partial;
 * findings 1 high, 2 medium, 2 low - the manage_manure provider schema omits
 * the handler's required arguments (MNP-PIT-01), overflow is fined once per
 * episode (MNP-PIT-02) and compost turn labour is deferred and double counted
 * (MNP-PIT-03).
 */
const prompt = loadPrompt('plan-prompt/manure-01-manure-pit.md');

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
  test('A student can register a pit, haul, compost, spread and file an MMP without reading JSON or a tool name.', async ({
    page,
  }) => {
    const office = await manureDesk(page);
    for (const tab of ['Storage', 'Compost', 'Land return', 'Compliance']) {
      await expect(office.getByRole('tab', { name: tab })).toBeVisible();
    }
    await expect(office.getByText('Waste duties')).toBeVisible();
    // Engine authority (stage 1): the manure tools are registered, even
    // though the provider schema cannot express all of their arguments.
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

  test('Fill level, days to full and overflow fine are visible before a spill.', async ({
    page,
  }) => {
    const office = await manureDesk(page);
    await office.getByRole('tab', { name: 'Storage' }).click();
    await expect(office.getByRole('tabpanel', { name: 'Storage' })).toBeVisible();
    test.fail(
      true,
      'gap: a fresh farm registers no storage, so there is no fill gauge, days-to-full estimate or overflow fine on screen until a facility exists; MNP-PIT-02 adds that the overflow fine posts once per episode, not per Night, so ongoing overflow is unpriced',
    );
    await expect(office.getByText(/days? to full/i)).toBeVisible({
      timeout: 2_000,
    });
    await expect(office.getByText(/fine if it spills/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Every spread shows all setback gates and the winter gate before confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'Apply manure');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    // The rules are stated, but as prose in the description.
    await expect(action.getByText(/setback/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the setback gates are typed in by the player because field setbacks are not published (manure-spread-wizard.tsx:289-319), the winter ban only warns (registry/manure.ts:501-517), and Apply anyway sits one checkbox from a violation',
    );
    await expect(action.getByText(/setback.*(pass|fail)/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Hauling reconciles: mass leaving the pit arrives at the field or compost.', async ({
    page,
  }) => {
    const office = await manureDesk(page);
    await office.getByRole('tab', { name: 'Land return' }).click();
    await expect(
      office.getByRole('tabpanel', { name: 'Land return' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the mass strip only appears after applications exist and the desk states "Unaccounted mass is not published" (manure-desk.tsx:689-692) - nothing proves what left the pit arrived at the field or windrow, and MNP-PIT-01 keeps fieldId out of the advertised manage_manure schema so land return cannot be expressed by a native caller',
    );
    await expect(office.getByText(/unaccounted/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A missed deadline produces a specific penalty and a next action.', async ({
    page,
  }) => {
    const office = await manureDesk(page);
    await office.getByRole('tab', { name: 'Compliance' }).click();
    await expect(office.getByRole('tabpanel', { name: 'Compliance' })).toBeVisible();
    // Engine authority (stage 4): the MMP status tool publishes the AU gate,
    // the fee quote and the overdue years the card should explain.
    const { sessionId } = await createSession(page.request);
    try {
      const mmp = await submitTurn(page.request, sessionId, [
        { name: 'get_mmp_status', args: {} },
      ]);
      expect(mmp.ok, `get_mmp_status answers: ${mmp.code}`).toBe(true);
      const published = JSON.stringify(mmp);
      expect(published, 'animal units are published').toMatch(/animalUnits/i);
      expect(published, 'the fee quote is published').toMatch(/fee/i);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: no missed-deadline penalty line with a next action is surfaced - penalties only appear when the ledger already carries a fine',
    );
    await expect(office.getByText(/File now|Pay now/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Alerts cover overflow, due dates, fines and the next enabling tool.', async ({
    page,
  }) => {
    const office = await manureDesk(page);
    // Waste duties is the real alert surface, with due and overdue rows.
    await expect(office.getByText('Waste duties')).toBeVisible();
    test.fail(
      true,
      'gap: Waste duties lists due and overdue rows, but no alert names an overflow, a fine and the next enabling tool together',
    );
    await expect(office.getByText(/enabling tool/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A rejected action never mints cash or nutrients.', async ({ page }) => {
    await batchRollsBack(page);
  });

  test('No raw tool name, field id or pit id appears on the hub card or the spread dialog; entities are pickers with human labels.', async ({
    page,
  }) => {
    const office = await manureDesk(page);
    test.fail(
      true,
      'gap: facility and windrow ids are printed in mono (manure-desk.tsx:260, :526), application rows are a wall of id, field id and method (manure-desk.tsx:700-714), and the MMP card repeats a tool name',
    );
    await noRawCodes(page);
    await noEngineIds(page);
    await expect(office.getByText(/get_mmp_status/)).toHaveCount(0);
  });

  test('The spread rate is bounded by the agronomic cap, unit-labelled in kg/acre and defaulted; a blocked field is never the default.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'Apply manure');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the application form takes a manure kg amount, not a rate in kg/acre, with no agronomic-cap bound or default; the guided wizard defaults to the first field regardless of gates (manure-spread-wizard.tsx:51) and spreader capacity is explicitly unmodelled (stage 5)',
    );
    await expect(action.getByText(/kg\/acre/i)).toBeVisible({ timeout: 2_000 });
  });

  test('The deal - nutrient credit, cost and pit level after - is visible before confirming, and estimates are labelled.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'Apply manure');
    await action.getByRole('button', { name: 'Review' }).click();
    // The review step answers with a receipt or a refusal in words.
    await expect(
      action.getByText(/That (is|did not go through)|Code: /).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the application form previews no nutrient credit, cost or pit level after; the guided wizard previews nutrients but not the pit level after',
    );
    await expect(action.getByText(/pit level after/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A spread ends in an in-dialog receipt with kg moved, kg N credited and cost, and a keyboard-only player can complete it.', async ({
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
      'gap: the generic receipt prints raw result rows without a labelled kg moved / kg N credited / cost summary, and no keyboard-only path is exercised end to end; MNP-PIT-03 adds that a compost turn reports costCents: 0 and defers its labour to cure',
    );
    await expect(action.getByText(/kg N credited/i)).toBeVisible({
      timeout: 2_000,
    });
  });
});
