import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  noEngineIds,
  noOverflow360,
  noRawCodes,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Compost windrow - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Compost yard card in the Manure hub;
 * windrow cards with turn and cure progress; a suggestion when a windrow is
 * ready to apply; an inbox card when a cure completes.
 *
 * Analysis (Partially supported): the Compost tab shows real windrow cards
 * with turns, cure progress, temperature and feedstock, and the engine enforces
 * the three-turn, seven-day, sixty-day ritual with a 55% finished share and a
 * twelve-windrow cap; but there is no yard header, no build-from-mass control,
 * no stop, no finished-mass estimate before curing, no progress ring, and the
 * apply step drops into a generic form with no gates or receipt.
 *
 * Results (prompt_results/entity-readiness/inputs/compost): partially
 * functional; source-only, 4 stages pass and 4 are partial; findings 1 high,
 * 2 medium, 5 low - the out-of-window refusal is an unregistered code that
 * becomes a HARNESS_ERROR (C-1), expired amendment records are never pruned
 * (C-2) and economics are not evidenced (C-7).
 */
const prompt = loadPrompt('plan-prompt/manure-04-compost-windrow.md');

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
  test('A student can build, turn, cure and apply a windrow without reading JSON or a tool name.', async ({
    page,
  }) => {
    const office = await manureDesk(page);
    for (const tab of ['Storage', 'Compost', 'Land return', 'Compliance']) {
      await expect(office.getByRole('tab', { name: tab })).toBeVisible();
    }
    await office.getByRole('tab', { name: 'Compost' }).click();
    await expect(office.getByRole('tabpanel', { name: 'Compost' })).toBeVisible();
    test.fail(
      true,
      'gap: the MMP card quotes get_mmp_status to the player (manure-plan.ts:280-282), and the build/turn/apply flow is scattered across the generic manage_manure form',
    );
    await plainLanguage(page);
  });

  test('The three turns and the cure days are visible and must complete before applying.', async ({
    page,
  }) => {
    const office = await manureDesk(page);
    await office.getByRole('tab', { name: 'Compost' }).click();
    await expect(office.getByRole('tabpanel', { name: 'Compost' })).toBeVisible();
    // The empty state explains the next step in words.
    await expect(office.getByText(/No compost windrows/)).toBeVisible();
    test.fail(
      true,
      'gap: no windrow exists at the start, and the ritual is never stated - "3 turns, 7 days apart, then 60 days cure, about 55% back" lives only in engine constants (manure-plan.ts:172-177, manure-storage.ts:102-104)',
    );
    await expect(office.getByText(/turns? \d\/3/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The finished mass and nutrient credit are previewed and then posted.', async ({
    page,
  }) => {
    const office = await manureDesk(page);
    await office.getByRole('tab', { name: 'Compost' }).click();
    // Engine authority (stages 1 and 5): the amendment status publishes the
    // uptake, water and nitrogen credit the finished compost will earn.
    const { sessionId } = await createSession(page.request);
    try {
      const status = await submitTurn(page.request, sessionId, [
        { name: 'get_amendment_status', args: {} },
      ]);
      expect(status.ok, `get_amendment_status answers: ${status.code}`).toBe(
        true,
      );
      const published = JSON.stringify(status);
      expect(published, 'the uptake factor is published').toMatch(/uptake/i);
      expect(published, 'the nitrogen credit is published').toMatch(/nitrogen|N credit/i);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the payoff is hidden on purpose - finishedKg is known at build (manure-storage.ts:920-921) but replaced by "not published until cured" (manure-desk.tsx:552-557), and no nutrient-credit receipt exists',
    );
    await expect(office.getByText(/nutrient credit/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The yard is bounded and a full yard says so.', async ({ page }) => {
    const office = await manureDesk(page);
    await office.getByRole('tab', { name: 'Compost' }).click();
    test.fail(
      true,
      'gap: no yard-capacity header states the twelve-windrow cap (manure-storage.ts:111) - Build is only disabled by a late RECORD_CAP_EXCEEDED from the engine',
    );
    await expect(office.getByText(/12 of 12|yard is full/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Application obeys the same setbacks and winter gate as raw manure.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'Apply manure');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(action.getByText(/setback/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the apply step drops into the generic form - setbacks and winter status are not shown together before the player confirms (manure-desk.tsx:589-606), and C-1 shows an out-of-window application is misclassified as a HARNESS_ERROR instead of a domain refusal',
    );
    await expect(action.getByText(/setback.*(pass|fail)/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test("A stopped or interrupted windrow is explained without losing the player's place.", async ({
    page,
  }) => {
    const office = await manureDesk(page);
    await office.getByRole('tab', { name: 'Compost' }).click();
    test.fail(
      true,
      'gap: the engine has no stop path (registry/manure-storage.ts:98-281), so the UI cannot explain what happens to the mass, and the cure copy contradicts the clock ("cure starts after the last turn" vs age since build, manure-desk.tsx:546-551, manure-plan.ts:241-244)',
    );
    await expect(office.getByText(/cure paused|stopped/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('No raw tool name, windrow id or field id appears on the yard or the apply dialog; entities are pickers with labels.', async ({
    page,
  }) => {
    await manureDesk(page);
    test.fail(
      true,
      'gap: the raw windrow id is the card title (manure-desk.tsx:526), facility ids print in mono (:260), and the MMP card repeats a tool name',
    );
    await noRawCodes(page);
    await noEngineIds(page);
  });

  test('The build mass and apply rate are bounded, unit-labelled and defaulted, and the finished-mass estimate is labelled until Ready.', async ({
    page,
  }) => {
    const office = await manureDesk(page);
    await office.getByRole('tab', { name: 'Compost' }).click();
    test.fail(
      true,
      'gap: build is amount-blind (manure-desk.tsx:298-314) - feedstock kg is typed in the generic form with no stored-mass bound or default - and the finished-mass estimate is withheld rather than labelled until Ready',
    );
    await expect(office.getByText(/finished mass.*estimate/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The deal - raw mass consumed, expected finished mass, gates and nutrient credit - is visible before confirming, and an apply ends in an in-dialog receipt.', async ({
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
      'gap: no build or apply confirmation previews raw mass consumed, expected finished mass, gates and nutrient credit, and the generic receipt has no apply summary',
    );
    await expect(action.getByText(/expected finished mass/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test("Twelve cards reflow to one column at 360 px with no horizontal overflow, and each progress ring's accessible name matches its visible text.", async ({
    page,
  }) => {
    await manureDesk(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: no windrow progress ring exists - the card is text only ("Turns N/3 · cure N/60 days", manure-desk.tsx:546-551), and the yard starts empty',
    );
    await expect(
      page.getByRole('progressbar', { name: /turn .* of 3/i }).first(),
    ).toBeVisible({ timeout: 2_000 });
  });
});
