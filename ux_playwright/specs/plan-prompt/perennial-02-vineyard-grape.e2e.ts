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
 * Vineyard grape - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Shop > Perennials vineyard profile; a
 * Vineyard block card with row-striped map tile; prune/thin alerts; a Holdings
 * NAV card.
 *
 * Analysis (Partially supported): the Perennial desk can show a vineyard block
 * with age, acres, crop load against the 70% target, bearing state,
 * prune/thin/harvest buttons and a vintage table, but the $22,000-per-acre
 * premium is never shown beside its $6,400-per-acre realizable value, the
 * three-year wait and the lightest biennial swing in the game are unexplained,
 * the chill requirement is not published, and the vintage timeline is a
 * five-row record dump rather than a years-as-columns story.
 *
 * Results (prompt_results/entity-readiness/perennial/vineyard-grape):
 * partially functional; seed 42, realism_v1, 365 days, runtime not re-probed;
 * 5 stages fully functional and 7 partial; findings 1 high, 5 medium, 11 low -
 * four block tools omit `field_id` from their provider schemas (H-01),
 * care-window alerts report false lateness (M-01), `nextTool` can name an
 * out-of-window action (M-02) and thinning at the target is a paid no-op
 * (M-03).
 */
const prompt = loadPrompt('plan-prompt/perennial-02-vineyard-grape.md');

/** Open the Perennials desk, the office surface for every vineyard block. */
async function perennialDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Perennials');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Perennial desk' }),
  ).toBeVisible();
  return office;
}

/** Open the establish dialog from the desk's quick actions. */
async function establishDialog(page: Page): Promise<Locator> {
  const office = await perennialDesk(page);
  await office
    .getByRole('button', { name: 'Establish perennial block' })
    .first()
    .click();
  const action = page
    .getByRole('dialog')
    .filter({ has: page.getByRole('button', { name: 'Review' }) });
  await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
  return action;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can establish and care for a vineyard without reading JSON or a tool name.', async ({
    page,
  }) => {
    const office = await perennialDesk(page);
    // The desk publishes its block/acres stats and the empty state.
    await expect(office.getByText(/Perennial blocks: \d+/)).toBeVisible();
    await expect(office.getByText(/Acres: \d+/)).toBeVisible();
    await expect(
      office.getByText(
        'No perennial block reported. Establish one to start an orchard, vineyard or strawberry stand.',
      ),
    ).toBeVisible();
    const establish = office
      .getByRole('button', { name: 'Establish perennial block' })
      .first();
    await establish.click();
    const action = page
      .getByRole('dialog')
      .filter({ has: page.getByRole('button', { name: 'Review' }) });
    await expect(action.getByText('How this works')).toBeVisible();
  });

  test('Establishment cost, NAV and years to bearing are shown before commitment.', async ({
    page,
  }) => {
    const action = await establishDialog(page);
    test.fail(
      true,
      'gap: the establish dialog is a generic form of field, crop and training-system inputs - it previews no establishment cost, NAV or years to bearing, and the $22,000/acre premium never meets its $6,400/acre realizable value',
    );
    await expect(action.getByText(/years to bearing/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The game says plainly that no grape sale is possible in one 365-day run.', async ({
    page,
  }) => {
    const office = await perennialDesk(page);
    await expect(office.getByRole('heading', { name: 'Block hub' })).toBeVisible();
    // Engine authority (stage 5): the profiles publish the one-year run
    // horizon, so the grape block cannot bear within it.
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
      'gap: the horizon is hardcoded - Harvest says year 4 for a year-3 crop (perennial-desk.tsx:633-639 vs perennial-blocks.ts:138) and bearsWithinHorizon is never read; no visible sentence says a grape sale is impossible in one run',
    );
    await expect(
      office.getByText(/no grape sale|within a single 365-day run/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Prune and thin respect the window and once-per-year rules.', async ({
    page,
  }) => {
    const office = await perennialDesk(page);
    await expect(office.getByRole('heading', { name: 'Window alerts' })).toBeVisible();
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
      'gap: Prune and Thin show no window dates and no once-per-year status - the tool result expectedWindow/windowOpen/nextOpenDay is dropped into "A precondition blocked this action" (language.ts:41-42)',
    );
    await expect(
      office.getByText(/dormant window|once a year|once per year/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The training system changes both cost and expected yield.', async ({
    page,
  }) => {
    const action = await establishDialog(page);
    // Engine authority (stage 1): the profiles publish the training factors
    // the option set should show beside each choice.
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
      expect(published, 'training systems are published').toMatch(/training/i);
      expect(published, 'their yield factor is published').toMatch(/yieldFactor/);
      expect(published, 'their cost factor is published').toMatch(/costFactor/);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: trainingSystem is a free-text input - the 1.08x/1.15x/0.96x yield and cost factors (perennial-blocks.ts:243-253) are published only by get_perennial_profiles, so no option set shows them at the choice',
    );
    await expect(action.getByText(/expected yield/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Alerts are actionable and the block history persists.', async ({
    page,
  }) => {
    const office = await perennialDesk(page);
    await expect(office.getByRole('heading', { name: 'Window alerts' })).toBeVisible();
    test.fail(
      true,
      'gap: window alerts are read-only badges with no enabling action, and no block history panel survives seasons - the vintage table only appears when year records exist; M-01 reports false lateness and M-02 lets the card name an out-of-window action',
    );
    await expect(office.getByText(/block history/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Removal credits salvage once and clears NAV.', async ({ page }) => {
    const office = await perennialDesk(page);
    await expect(office.getByRole('heading', { name: 'Quick actions' })).toBeVisible();
    test.fail(
      true,
      'gap: Remove has no salvage preview or NAV-removal receipt; NAV appears only as a record field, and structure resale lives in generic slices (observe-views.ts:1864-1874); M-05 shows the structures bucket carries the full basis while removal credits worn resale',
    );
    await expect(office.getByText(/salvage/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('No raw tool name, block id or lot id appears on the block card or dialogs; entities are pickers with labels.', async ({
    page,
  }) => {
    await perennialDesk(page);
    await plainLanguage(page);
    test.fail(
      true,
      'gap: the establish form asks for cropId and trainingSystem with no labelled option set, and the block board prints raw record ids in mono (perennial-desk.tsx:288-294); H-01 means prune, harvest, record and remove omit field_id from their provider schemas',
    );
    await expect(
      page.getByRole('combobox', { name: /training/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Acres and crop load are bounded, unit-labelled and defaulted, and each training option shows its cost and yield effect.', async ({
    page,
  }) => {
    const action = await establishDialog(page);
    test.fail(
      true,
      'gap: the establish form takes free-text values with no acre bounds, no crop-load control and no per-training cost and yield lines; L-04 confirms chillHours is stored in every profile but has no reader',
    );
    await expect(action.getByText(/cost factor|yield factor/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The establish dialog shows cost, cash after, NAV and years to bearing before commitment, and establishing ends in an in-dialog receipt.', async ({
    page,
  }) => {
    const action = await establishDialog(page);
    test.fail(
      true,
      'gap: the establish dialog previews none of cost, cash after, NAV or years to bearing, and its receipt is the generic tool receipt without those lines',
    );
    await expect(action.getByText(/cash after/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The vintage timeline scrolls inside its own region at 360 px with no page overflow, and its accessible name matches its visible text.', async ({
    page,
  }) => {
    const office = await perennialDesk(page);
    await noOverflow360(page, { dialog: true });
    // The panel and its honest empty state are real.
    await expect(office.getByText('Vintage timeline', { exact: true })).toBeVisible();
    await expect(office.getByText('No year or vintage records yet.')).toBeVisible();
    test.fail(
      true,
      'gap: the vintage table has no caption or accessible name matching its panel title, and it is a five-row record dump rather than years-as-columns with the current year lit (perennial-desk.tsx:400-448)',
    );
    await expect(
      office.getByRole('table', { name: 'Vintage timeline' }),
    ).toBeVisible({ timeout: 2_000 });
  });
});
