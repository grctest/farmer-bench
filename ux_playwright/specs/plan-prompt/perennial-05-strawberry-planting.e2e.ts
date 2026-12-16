import type { Page } from '@playwright/test';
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
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Strawberry planting - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Shop > Perennials strawberry profile with a
 * "Fast-bearing" ribbon; a Strawberry block card on the map; prune/thin
 * alerts; a harvest suggestion; a fruit-lot card in the inbox.
 *
 * Analysis (Partially supported): strawberry really is the one in-year
 * perennial (one-year bearing, harvestable in a 365-day run) and the engine
 * tags its lot with `provisional`, a 50% haircut and the un-haircut value, but
 * no dashboard surface carries an Estimate badge, the lot card has no Sell,
 * the Shop has no fast-bearing profile or ribbon, and the $6,000-per-acre
 * establishment with its NAV is invisible until the structure list.
 *
 * Results (prompt_results/entity-readiness/perennial/strawberry-planting):
 * partially functional; the in-year cycle is source-wired, findings 1 high,
 * 5 medium, 11 low (H-01 field_id omitted from four block tools, M-03 thinning
 * at target is cost-only, M-05 structures NAV bucket vs worn removal salvage).
 */
const prompt = loadPrompt('plan-prompt/perennial-05-strawberry-planting.md');

/** One engine session for authority checks; always stopped. */
async function engineSession(
  page: Page,
  run: (sessionId: string) => Promise<void>,
): Promise<void> {
  const { sessionId } = await createSession(page.request);
  try {
    await run(sessionId);
  } finally {
    await stopSession(page.request, sessionId);
  }
}

/** Open the Perennials desk, where the strawberry block and fruit lots live. */
async function perennials(page: Page) {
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
  test('A student can run a full strawberry cycle - establish, care, harvest, sell - without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await perennials(page);
    // The hub exists and teaches the strawberry stand by name in its empty state.
    await expect(
      office.getByRole('heading', { name: 'Block hub' }),
    ).toBeVisible();
    await expect(
      office.getByText(
        'No perennial block reported. Establish one to start an orchard, vineyard or strawberry stand.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the desk lists blocks and quick actions but has no guided strawberry cycle - no establish, prune, thin, harvest or sell steps in one flow, and no strawberry suggestion',
    );
    await plainLanguage(page);
    await expect(
      office.getByRole('region', { name: 'Strawberry cycle' }),
    ).toBeVisible();
  });

  test('The provisional yield and price are marked wherever they appear.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await perennials(page);
    // The fruit-lot panel is the surface where a yield and price would appear,
    // and it is honestly empty on the opening farm.
    await expect(
      office.getByRole('heading', { name: 'Fruit lots' }),
    ).toBeVisible();
    await expect(office.getByText('No fruit lots in the records.')).toBeVisible();
    // Results layer (stage 01): the profile really carries the provisional
    // disclosure - 14,000 lb/acre at 110c/lb, 600,000c/acre establishment -
    // through get_perennial_profiles; it just never reaches a card.
    await engineSession(page, async (sessionId) => {
      const profiles = await submitTurn(page.request, sessionId, [
        { name: 'get_perennial_profiles' },
      ]);
      expect(profiles.ok).toBe(true);
      const text = JSON.stringify(profiles);
      expect(text, 'strawberry is profiled').toContain('strawberry');
      expect(
        text,
        'the provisional disclosure is published with the profile',
      ).toContain('provisional');
      expect(text, '14,000 lb/acre').toContain('14000');
      expect(text, '110c/lb').toContain('110');
      expect(text, '600,000c/acre').toContain('600000');
    });
    test.fail(
      true,
      'gap: the provisional flag stops at the engine boundary - the lot card reads only product, quantity and value (perennial-plan.ts:428-455; perennial-desk.tsx:496-530) while `provisional`, `provisionalHaircutPct` and the pre-haircut value stay engine-side, so no Estimate chip marks a yield or price (ST-01 is disclosed in the profile but carried nowhere in the UI)',
    );
    await expect(office.getByText(/Estimate/).first()).toBeVisible();
  });

  test('The cost and NAV are shown before establishment.', async ({ page }) => {
    await startFarm(page);
    const office = await perennials(page);
    await expect(
      office.getByRole('heading', { name: 'Block hub' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: establishing a block opens a tool form with no cost or NAV summary on the block card first - the $6,000/acre structure (perennial-blocks.ts:194) has no value line in the block view (:1528-1606) and NAV/salvage appear only in the structure list',
    );
    await expect(
      office.getByText(/\$\d[\d,]*\s*\/\s*acre/i).first(),
    ).toBeVisible();
    await expect(office.getByText(/\bNAV\b/).first()).toBeVisible();
  });

  test('Prune and thin respect the window and once-per-year rules.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await perennials(page);
    // The window panel is real; it is just empty until a block exists.
    await expect(
      office.getByRole('heading', { name: 'Window alerts' }),
    ).toBeVisible();
    await expect(
      office.getByText('No prune, thin or harvest windows ahead.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: window alerts are read-only text with days left or late; the Prune and Thin buttons check availability only, not the window (perennial-desk.tsx:555-560, 631-632), no once-per-year state is shown, and the alert metadata is wrong - M-01 reports a false late count before a window opens, M-02 lets nextTool name an out-of-window action, and L-01 keeps nextOpenDay stale while the window is open',
    );
    await expect(
      office.getByText(/once per year|already (pruned|thinned) this year/i),
    ).toBeVisible();
  });

  test('Harvest mints a graded lot and the sale posts proceeds once.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await perennials(page);
    await expect(
      office.getByRole('heading', { name: 'Fruit lots' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the fruit-lot panel only lists existing lots - there is no harvest card, no Sell verb on a lot, and no once-only proceeds line; H-01 also leaves harvest_perennial_block without field_id in its provider schema, and a lien-held sale refuses with SALE_REQUIRES_LIEN_RELEASE but drops the enabling tool (L-09)',
    );
    await expect(office.getByText(/proceeds posted once/i)).toBeVisible();
    await expect(
      office.getByText(/Release the lien/i).first(),
    ).toBeVisible();
  });

  test('Alerts are actionable and history persists.', async ({ page }) => {
    await startFarm(page);
    const office = await perennials(page);
    const alerts = office
      .getByRole('heading', { name: 'Window alerts' })
      .locator('..');
    await expect(
      alerts.getByText('No prune, thin or harvest windows ahead.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: window alerts carry no action control and no past-alert history is kept on the desk - the panel is a read-only list of upcoming windows',
    );
    await expect(alerts.getByRole('button').first()).toBeVisible();
  });

  test('Removal credits salvage once and clears NAV.', async ({ page }) => {
    await startFarm(page);
    const office = await perennials(page);
    await expect(
      office.getByRole('heading', { name: 'Block hub' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the block hub has no Remove action, so no salvage credit and no NAV clearing is shown - salvage exists only in the get_perennial_status payload and the structure list; M-05 also prices the structures NAV bucket at full basis while removal credits worn resale',
    );
    await expect(office.getByText(/salvage/i).first()).toBeVisible();
    await expect(office.getByText(/book value/i).first()).toBeVisible();
  });

  test('No raw tool name, block id or lot id appears on the cards or dialogs; entities are pickers with labels.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await perennials(page);
    // The block board is a searchable list and the selected-block panel asks
    // for a selection instead of printing an id.
    await expect(
      office.getByRole('heading', { name: 'Block board' }),
    ).toBeVisible();
    await expect(
      office.getByRole('textbox', { name: 'Search perennial block records' }),
    ).toBeVisible();
    await expect(office.getByText('Select a block on the left.')).toBeVisible();
    test.fail(
      true,
      'gap: the block board prints record ids in mono and a block or fruit lot is picked from a list of ids, not a labelled picker (perennial-desk.tsx:289-296, 496-530)',
    );
    await expect(office.getByRole('combobox').first()).toBeVisible();
    await noEngineIds(page);
  });

  test('Acres and crop load are bounded, unit-labelled and defaulted, and the Estimate badge travels with every provisional yield and price, including the harvest value.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await perennials(page);
    await expect(
      office.getByRole('heading', { name: 'Block hub' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no acre or crop-load input exists on the block card, and no Estimate badge is attached to a yield or price - the lot value is the un-haircut number times (1 - 50%) with no explanation',
    );
    await expect(
      office.getByRole('spinbutton', { name: /acres/i }).first(),
    ).toBeVisible();
    await expect(office.getByText(/Estimate/i).first()).toBeVisible();
  });

  test('The deal - cost and NAV at establish, expected pounds at harvest, price and net at sale - is visible before each commitment, and each step ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await perennials(page);
    await expect(
      office.getByRole('heading', { name: 'Quick actions' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the desk has no establish/harvest/sale deal block and no in-dialog receipt with "View block" and "Done"',
    );
    await expect(office.getByRole('button', { name: 'View block' })).toBeVisible();
  });

  test('The cards stack at 360 px without horizontal overflow, 44 px targets hold, and the Estimate chip is keyboard-openable and axe-clean with a name that says "estimate".', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await perennials(page);
    test.fail(
      true,
      'gap: there is no Estimate chip to focus or open, so its keyboard path and accessible name cannot hold',
    );
    const chip = office.getByRole('button', { name: /estimate/i }).first();
    await chip.focus();
    await expect(chip).toHaveAccessibleName(/estimate/i);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
