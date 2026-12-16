import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  advanceDay,
  createSession,
  openAction,
  openOffice,
  stopSession,
  turnContext,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { plainLanguage } from '../../support/probes.ts';

/**
 * Soil-class ceiling stones farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Field desk with a Soil quality tab - a
 * class card with ceiling, a compaction meter, a stone risk row, a lime card
 * with age and status; the Crop plan preview showing ceiling-adjusted yield;
 * the Harvest grade card; and the season recap's soil panel.
 *
 * Analysis (Partially supported): Partially supported. Lime is the one
 * complete loop and the stone survey is a real planner, but the class ceiling
 * is only a parcel-board string, compaction is a single chip, and the harvest
 * grade card has no ceiling-versus-management split.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/soil-class-ceiling-stones-farmer):
 * overall READY-WITH-CAVEATS; stages 1, 3, 4 works, 2 works whole-field but the zoned
 * path bypasses the ceiling, 5 works with a perception gap, 6 consequential but not
 * profitable; findings 0 critical, 1 high, 2 medium, 3 low.
 */
const prompt = loadPrompt('environmental-prompts/08-soil-class-ceiling-stones-farmer.md');

/** The Field desk of the Farm office. */
async function fieldDesk(page: Page) {
  await openOffice(page, 'Fields');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Field desk', exact: true }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("Each field's class and implied yield ceiling are visible before a crop is planned.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    // The class exists only as a parcel-board table column.
    await expect(
      office.getByRole('columnheader', { name: 'Soil', exact: true }),
    ).toBeVisible();
    // Engine authority: class, its multiplier and a confidence label are
    // published together, even though no card renders them.
    const { sessionId } = await createSession(page.request);
    try {
      const context = (await turnContext(page.request, sessionId)) as unknown as {
        fields?: readonly {
          soilClass?: string;
          soilClassMultiplier?: number;
          evidenceStatus?: string;
        }[];
      };
      const field = context.fields?.[0];
      expect(field?.soilClass, 'the field publishes its class').toBeDefined();
      expect(
        field?.soilClassMultiplier,
        'the class multiplier is the priced ceiling',
      ).toBeDefined();
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the class is a parcel-board string only - there is no class card and no yield-ceiling band anywhere, and the Field desk never shows either; an unknown class silently returns a neutral 1 (SOC-04)',
    );
    await expect(office.getByText(/yield ceiling/i)).toBeVisible();
  });

  test("The crop plan's expected yield reflects the class ceiling.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop catalog' }),
    ).toBeVisible();
    test.fail(
      true,
      "gap: the crop plan shows no yield line at all, and the catalog's yield potential is not multiplied by the field's soil class; on the zoned path plantZone hardcodes soilClassMultiplier to 1, so planting per zone erases the ceiling entirely (SOC-01)",
    );
    await expect(office.getByText(/ceiling-adjusted yield/i)).toBeVisible();
  });

  test('A wet pass visibly raises compaction and the drag is attributed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Field environment' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: compaction is at best one chip with no scale, no wet-pass warning before the pass and no attributed yield drag after it; the harvest uplift and the machine-pass uplift are computed from different inputs without a label, and no artifact measures the drag (stage 3)',
    );
    await expect(office.getByText(/wet pass/i).first()).toBeVisible();
    await expect(office.getByText(/yield drag/i).first()).toBeVisible();
  });

  test('Stone dockage appears in the harvest grade card and the journal.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field performance' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the lot table lists grade and moisture only - no dockage column, no stones line, and the lot projection exposes no stone-attributed dockage to carry into the journal; the engine does settle stone bruise dockage and harvester damage at harvest (stage 4), the UI just never reads it',
    );
    await expect(office.getByText(/stone dockage/i).first()).toBeVisible();
  });

  test('Stale lime is tracked with its age and effect, and a lime order restores the response.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    await expect(office.getByText('Lime', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: the lime card shows a status badge and pH gauge, but not the age in seasons, and no order can restore a response the card does not track; LIME_STALE_SEASONS = 3 settles a 0.97 yield factor at harvest, but the observation publishes only limeStatus (SOC-02)',
    );
    await expect(office.getByText(/lime applied \d+ seasons? ago/i)).toBeVisible();
    await expect(office.getByText(/next useful in \d+ seasons?/i)).toBeVisible();
  });

  test('Any class, grade or band value the engine does not publish shows an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    // The lime card is honest when it has no rate to recommend.
    await expect(
      office.getByText(/No lime rate recommended\.|t\/ac recommended/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no class card or grade card exists, so a missing class, test-weight band or ceiling has no unavailable state to render in; a bad class string silently yields a neutral ceiling instead of an unavailable state (SOC-04)',
    );
    await expect(office.getByText(/test weight band not published/i)).toBeVisible();
  });

  test('No raw tool name, JSON or field id appears on the soil card, crop plan or grade card; fields and machines are named.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    // The desk currently identifies the field by its raw engine id.
    await expect(office.getByText('F-001').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Field desk lists the field as the raw engine id F-001, and there is no soil card, crop plan yield line or grade card naming it',
    );
    await plainLanguage(page);
    await expect(office.getByText('F-001')).toHaveCount(0);
  });

  test('The ceiling is a labelled band in percent, dockage a percent with one decimal, and lime age in seasons.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    await expect(
      office.getByText(/No lime rate recommended\.|t\/ac recommended/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no ceiling band and no dockage figure, and lime age is not shown at all (status is a word, never an age in seasons); the applied year and last soil test are already read for staleness, so the age in seasons is projectable (stage 5)',
    );
    await expect(
      office.getByText(/yield ceiling \d+% of potential/i),
    ).toBeVisible();
    await expect(office.getByText(/lime applied \d+ seasons? ago/i)).toBeVisible();
  });

  test('The lime order shows product, rate, cost and the expected pH response before Confirm, and ends in a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    const spread = office.getByRole('button', { name: 'Spread lime' });
    await expect(spread, 'the lime verb is on the card').toBeVisible();
    test.fail(
      true,
      "gap: the lime order form carries only a rate and spreader - the card's pH estimate is not repeated in the preview and its receipt is the generic settlement ticket; staleness settles correctly at harvest, but the briefing never shows the drag (SOC-02)",
    );
    await spread.click();
    const limeForm = page.getByRole('dialog', { name: 'Apply lime' });
    await expect(limeForm).toBeVisible();
    await expect(limeForm.getByText(/pH before/i)).toBeVisible();
    await expect(limeForm.getByText(/seasons the response holds/i)).toBeVisible();
  });

  test('A wet pass warns before the work order and the compaction drag is attributed after it.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: the work-order preview for tillage carries machine, operator, depth and passes, but never a wet-ground warning or the compaction uplift it would add; compactionAfterPass already derives the uplift from WFPS, implement weight and tyre pressure (stage 3)',
    );
    const till = await openAction(page, 'till');
    await expect(till.getByText(/compaction uplift/i)).toBeVisible();
  });

  test('A test names the behaviour: a stale-lime field loses its pH response, a fresh application restores it, and the recap splits ceiling from management.', async ({
    page,
  }) => {
    await startFarm(page, { days: 1 });
    await advanceDay(page);
    const recap = page.getByRole('dialog', { name: 'Season recap' });
    await expect(recap).toBeVisible();
    await expect(
      recap.getByRole('heading', { name: 'Inputs and water' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the recap reports amendment factors and an average yield, never a labelled split of class ceiling versus management, and no lime response is tracked to restore; the persona lens prices stoneLoad + N and never exercises class ceiling or stale lime (SOC-03)',
    );
    await expect(recap.getByText(/class ceiling/i)).toBeVisible();
    await expect(recap.getByText(/management:/i)).toBeVisible();
  });
});
