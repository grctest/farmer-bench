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
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Peach orchard - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Shop > Perennials peach profile; a Peach
 * block card with blossom map icon; a frost-watch chip in the weather rail;
 * prune/thin alerts; NAV card.
 *
 * Analysis (Partially supported): the Perennial desk can show a peach block's
 * age, acres, crop load against the 60% target, bearing state,
 * prune/thin/harvest buttons and window strips, and it does raise a Frost watch
 * badge when a record carries frost fields; but there is no spring frost strip
 * or forecast in the weather rail, the persisted winter-injury stamp that drags
 * yield is only a generic alert, the chill requirement is not published, and
 * the three-year wait is a hardcoded tooltip.
 *
 * Results (prompt_results/entity-readiness/perennial/peach-orchard):
 * partially functional; seed 42, realism_v1, 365 days, runtime not re-probed;
 * 5 stages fully functional and 7 partial; findings 1 high, 5 medium, 11 low -
 * four block tools omit `field_id` from their provider schemas (H-01),
 * care-window alerts report false lateness (M-01), `nextTool` can name an
 * out-of-window action (M-02) and a paid prune suppresses later frost
 * re-stamping (L-06).
 */
const prompt = loadPrompt('plan-prompt/perennial-03-peach-orchard.md');

/** Open the Perennials desk, the office surface for every peach block. */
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
  test('A student can establish and manage a peach block without reading JSON or a tool name.', async ({
    page,
  }) => {
    const office = await perennialDesk(page);
    await expect(office.getByText(/Perennial blocks: \d+/)).toBeVisible();
    await expect(
      office.getByText(
        'No perennial block reported. Establish one to start an orchard, vineyard or strawberry stand.',
      ),
    ).toBeVisible();
    await office
      .getByRole('button', { name: 'Establish perennial block' })
      .first()
      .click();
    const action = page
      .getByRole('dialog')
      .filter({ has: page.getByRole('button', { name: 'Review' }) });
    await expect(action.getByText('How this works')).toBeVisible();
  });

  test('Cost, NAV and years to bearing appear before commitment.', async ({
    page,
  }) => {
    const action = await establishDialog(page);
    test.fail(
      true,
      'gap: the establish dialog is a generic form of field, crop and training-system inputs - it previews no cost, NAV or years to bearing, and the $15,000/acre profile never meets its fruit value',
    );
    await expect(action.getByText(/years to bearing/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('No peach sale is implied inside a single 365-day run.', async ({
    page,
  }) => {
    const office = await perennialDesk(page);
    await expect(office.getByRole('heading', { name: 'Block hub' })).toBeVisible();
    // Engine authority (stage 5): the profiles publish the one-year run
    // horizon, so the peach block cannot bear within it.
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
      "gap: the horizon is hardcoded and wrong for peaches - year 3 is stated as year 4 in the tooltip (perennial-desk.tsx:633-639) while bearsWithinHorizon is published and unread; no visible sentence rules out a peach sale",
    );
    await expect(
      office.getByText(/no peach sale|within a single 365-day run/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Frost exposure is visible and explained.', async ({ page }) => {
    await perennialDesk(page);
    test.fail(
      true,
      'gap: frost is a record-field guess, not a forecast - the chip only appears when a block record happens to carry a frost key (perennial-plan.ts:63, 347-375) and the weather strip has no frost chip (weather-strip.tsx:66-130); L-06 adds that a paid prune suppresses later frost re-stamping for the rest of the crop year',
    );
    await expect(page.getByRole('region', { name: /frost/i })).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Prune and thin obey window and once-per-year rules.', async ({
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
      'gap: Prune and Thin carry no window dates or once-per-year status - expectedWindow/nextOpenDay are dropped into "A precondition blocked this action" (language.ts:41-42) and there is no Schedule recovery',
    );
    await expect(
      office.getByText(/dormant window|once a year|once per year/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Alerts are actionable and history persists.', async ({ page }) => {
    const office = await perennialDesk(page);
    await expect(office.getByRole('heading', { name: 'Window alerts' })).toBeVisible();
    test.fail(
      true,
      'gap: window alerts are read-only badges with no enabling action, and no block-history panel persists across seasons; M-01 reports false lateness and M-02 lets the card name an out-of-window action',
    );
    await expect(office.getByText(/block history/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Removal is single-posting and clears NAV.', async ({ page }) => {
    const office = await perennialDesk(page);
    await expect(office.getByRole('heading', { name: 'Quick actions' })).toBeVisible();
    test.fail(
      true,
      'gap: Remove has no salvage preview or NAV-removal receipt; NAV appears only as a record field and salvage lives in the structure list (observe-views.ts:1864-1874); M-05 shows the structures bucket carries the full basis while removal credits worn resale',
    );
    await expect(office.getByText(/salvage/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('No raw tool name, block id or field id appears on the block card or dialogs; entities are pickers with labels.', async ({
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

  test('Acres and crop load are bounded, unit-labelled and defaulted, and frost risk is carried by words and icons, not color alone.', async ({
    page,
  }) => {
    const action = await establishDialog(page);
    test.fail(
      true,
      'gap: the establish form takes free-text values with no acre bounds or crop-load control, and the only frost signal is a colour-toned badge, not a worded risk line; L-04 confirms the profile chillHours has no reader',
    );
    await expect(action.getByText(/frost risk/i)).toBeVisible({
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

  test('The frost strip and card fit 360 px without horizontal overflow, with 44 px action targets and an axe-clean frost chip.', async ({
    page,
  }) => {
    await perennialDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no frost strip or forecast chip to measure - the only frost surface is an optional colour-toned badge',
    );
    await expect(page.getByText(/frost .*risk|risk .*frost/i)).toBeVisible({
      timeout: 2_000,
    });
  });
});
