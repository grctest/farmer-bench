import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
  turnContext,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Apple orchard - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Perennials" section in the Shop; an
 * Orchard block card on the farm map; a prune/thin suggestion in the plan
 * queue; an inbox alert when a window opens or closes; a NAV card in Holdings.
 *
 * Analysis (Partially supported): the Perennial desk groups block records and
 * shows age, crop, acres, crop load against the engine target, bearing, chill
 * fields when a record carries them, prune/thin/harvest buttons, vintage rows,
 * fruit lots and window alerts; but the orchard is only reachable through the
 * Office dialog, the four-year horizon is a hardcoded button tooltip instead of
 * the server's own `bearsWithinHorizon`, the 900-hour chill requirement is never
 * published so no sleep meter can exist, and the strongest biennial swing in
 * the game is never explained.
 *
 * Results (prompt_results/entity-readiness/perennial/apple-orchard):
 * partially functional; seed 42, realism_v1, 365 days, runtime not re-probed;
 * 5 stages fully functional and 7 partial; findings 1 high, 5 medium, 11 low -
 * four block tools omit `field_id` from their provider schemas (H-01),
 * care-window alerts report false lateness (M-01), `nextTool` can name an
 * out-of-window action (M-02), thinning at the target is a paid no-op (M-03)
 * and the structures NAV bucket carries the full basis while removal credits
 * worn salvage (M-05).
 */
const prompt = loadPrompt('plan-prompt/perennial-01-apple-orchard.md');

/** Open the Perennials desk, the office surface for every orchard block. */
async function perennialDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Perennials');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Perennial desk' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can establish an orchard block without reading JSON or a tool name.', async ({
    page,
  }) => {
    const office = await perennialDesk(page);
    // The empty state teaches the next step, and the verb is right there.
    await expect(
      office.getByText(
        'No perennial block reported. Establish one to start an orchard, vineyard or strawberry stand.',
      ),
    ).toBeVisible();
    const establish = office
      .getByRole('button', { name: 'Establish perennial block' })
      .first();
    await expect(establish).toBeVisible();
    await establish.click();
    const action = page
      .getByRole('dialog')
      .filter({ has: page.getByRole('button', { name: 'Review' }) });
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(action.getByText('How this works')).toBeVisible();
  });

  test('The cost, NAV added and years to bearing are shown before establishment.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await perennialDesk(page);
    await office
      .getByRole('button', { name: 'Establish perennial block' })
      .first()
      .click();
    const action = page
      .getByRole('dialog')
      .filter({ has: page.getByRole('button', { name: 'Review' }) });
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the establish dialog is a generic form of field, crop and training-system inputs - it previews no establishment cost, NAV added or years to bearing, and prints raw detail values',
    );
    await expect(action.getByText(/years to bearing/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The game states plainly that no apple sale is possible in a single 365-day run.', async ({
    page,
  }) => {
    const office = await perennialDesk(page);
    await expect(office.getByRole('heading', { name: 'Block hub' })).toBeVisible();
    // Engine authority (stage 5): the profiles publish the one-year run
    // horizon, so the apple block cannot bear within it.
    const { sessionId } = await createSession(page.request);
    try {
      const profiles = await submitTurn(page.request, sessionId, [
        { name: 'get_perennial_profiles', args: {} },
      ]);
      expect(
        profiles.ok,
        `get_perennial_profiles answers: ${profiles.code}`,
      ).toBe(true);
      const published = JSON.stringify(profiles);
      expect(published, 'the run horizon is published').toMatch(/horizonYears/);
      expect(published, 'the bearing horizon flag is published').toMatch(
        /bearsWithinHorizon/,
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      "gap: the horizon is hardcoded and crop-blind - the harvest tooltip says year 4 for every block (perennial-desk.tsx:633-639) while the server publishes bearsWithinHorizon/horizonYears (observe-alerts.ts:3912-3938) that the frontend never reads",
    );
    await expect(
      office.getByText(/no apple sale|within a single 365-day run/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Prune and thin are only possible inside their windows and once per year.', async ({
    page,
  }) => {
    const office = await perennialDesk(page);
    await expect(office.getByRole('heading', { name: 'Window alerts' })).toBeVisible();
    // The empty state is honest when there is no window ahead.
    await expect(
      office.getByText('No prune, thin or harvest windows ahead.'),
    ).toBeVisible();
    // Engine authority (stage 4): the prune and thin tools exist and are the
    // ones the windows guard.
    const { sessionId } = await createSession(page.request);
    try {
      const context = await turnContext(page.request, sessionId);
      const names = (context.tools ?? []).map((tool) => tool.name);
      expect(names, 'the prune tool exists').toContain('prune_perennial_block');
      expect(names, 'the thin tool exists').toContain('thin_perennial_fruit');
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the prune/thin buttons read availability only - expectedWindow, windowOpen and nextOpenDay from the tool are dropped into "A precondition blocked this action" (language.ts:41-42), and there is no once-per-year status',
    );
    await expect(
      office.getByText(/once a year|once per year|dormant window/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Crop load inside the band changes the outcome; an overloaded block shows the penalty.', async ({
    page,
  }) => {
    await perennialDesk(page);
    test.fail(
      true,
      'gap: the engine caps input at 100% and overload cuts the factor (perennial-blocks.ts:1488-1490), but there is no band control (100-160%) and no overload penalty line; the 0.18 biennial swing is never explained either, and M-03 shows thinning at the seeded target load charges 32,000¢/acre for no yield change',
    );
    await expect(
      page.getByText(/crop-load band|100-160%|overload/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Alerts for window opening and closing are actionable.', async ({
    page,
  }) => {
    const office = await perennialDesk(page);
    await expect(office.getByRole('heading', { name: 'Window alerts' })).toBeVisible();
    test.fail(
      true,
      'gap: window alerts are read-only badges plus a non-focusable day strip - no alert offers the prune or thin action that opens the window, and the strip reads record fields rather than the engine care windows; M-01 reports false lateness before a plain window opens and M-02 lets the block card name an out-of-window action',
    );
    await expect(
      office
        .getByRole('region', { name: /window alerts/i })
        .getByRole('button', { name: /^Prune$|^Thin$/ })
        .first(),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Removal credits salvage once and removes the NAV structure.', async ({
    page,
  }) => {
    const office = await perennialDesk(page);
    await expect(office.getByRole('heading', { name: 'Quick actions' })).toBeVisible();
    test.fail(
      true,
      'gap: Remove has no salvage preview and no NAV-removal receipt - salvage is buried in the get_perennial_status payload and generic structure lists (registry/perennial-blocks.ts:637-689, observe-views.ts:1864-1874), and M-05 shows the published structures bucket carries the full-condition basis while removal credits worn resale',
    );
    await expect(office.getByText(/salvage/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('No raw tool name, block id or field id appears on the orchard card or the establish dialog; entities are pickers with labels.', async ({
    page,
  }) => {
    await perennialDesk(page);
    await plainLanguage(page);
    test.fail(
      true,
      'gap: the establish form asks for cropId and trainingSystem with no labelled option set (perennial-blocks.ts:243-253 factors are invisible until the profiles tool is opened), and H-01 means prune, harvest, record and remove cannot even be addressed with field_id through their provider schemas',
    );
    await expect(
      page.getByRole('radio', { name: /pergola/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Acres, crop load and training options are bounded, unit-labelled and defaulted, and the chilled-hour meter states hours of requirement.', async ({
    page,
  }) => {
    const office = await perennialDesk(page);
    await office
      .getByRole('button', { name: 'Establish perennial block' })
      .first()
      .click();
    const action = page
      .getByRole('dialog')
      .filter({ has: page.getByRole('button', { name: 'Review' }) });
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the establish form takes free-text field, crop and training-system values with no bounds, units or defaults, and the 900-hour chill requirement is never projected - no meter can state it (perennial-blocks.ts:117, observe.ts:1202-1218); L-04 confirms chillHours is stored in every profile but has no reader',
    );
    await expect(action.getByText(/chill hours/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The establish dialog shows cost, cash after, NAV added and years to bearing before commitment, and establishing ends in an in-dialog receipt.', async ({
    page,
  }) => {
    const office = await perennialDesk(page);
    await office
      .getByRole('button', { name: 'Establish perennial block' })
      .first()
      .click();
    const action = page
      .getByRole('dialog')
      .filter({ has: page.getByRole('button', { name: 'Review' }) });
    await expect(action.getByText('How this works')).toBeVisible();
    test.fail(
      true,
      'gap: the establish dialog previews none of cost, cash after, NAV added or years to bearing, and its receipt is the generic tool receipt without those lines',
    );
    await expect(action.getByText(/cash after/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The block card and dialogs are usable at 360 px with no horizontal overflow and every action target at least 44 px.', async ({
    page,
  }) => {
    await perennialDesk(page);
    await noOverflow360(page, { dialog: true });
    const undersized = await page.evaluate(() =>
      [...document.querySelectorAll('button, [role="button"]')].filter(
        (element) => {
          const box = element.getBoundingClientRect();
          return (
            box.width > 0 &&
            box.height > 0 &&
            (box.width < 44 || box.height < 44)
          );
        },
      ).length,
    );
    test.fail(
      true,
      'gap: the desk and dialog buttons are sized for text (under 44 px), so the touch-target requirement is not met',
    );
    expect(undersized, 'every action target is at least 44 px').toBe(0);
  });
});
