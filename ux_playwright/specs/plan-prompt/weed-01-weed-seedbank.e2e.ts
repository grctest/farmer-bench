import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Weed seedbank - gameplay UX prompt
 *
 * Where it appears (Guided Farm): `Weeds` chip on field cards, a Weed detail
 * screen, suggestion cards ("Weeds are escaping in Field 2 - hoe or spray this
 * week"), journal and inbox.
 *
 * Analysis (Partially supported): the Pest desk already shows a per-field weed
 * table with stage band, pressure, seedbank projection, carryover and
 * resistance, and the Crop desk offers weeder and row-hoe passes with refusal
 * text, but there is no seedbank meter, no tool ladder with cost and hours, no
 * multi-season forecast panel, no history list, and escapes are never
 * announced at Night.
 *
 * Results (prompt_results/entity-readiness/weeds/weed-seedbank): overall
 * partially functional; findings 0 critical, 0 high, 1 medium, 2 low - the
 * nightly control branch of advanceWeedSeedbank has no production caller
 * (WS-01), disclosure differs across three surfaces (WS-02) and escaped growth
 * saturates fast (WS-03).
 */
const prompt = loadPrompt('plan-prompt/weed-01-weed-seedbank.md');

/** Open the Farm office on the Pest desk's Weed screen. */
async function openWeeds(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Pests');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Weed screen')).toBeVisible();
  return office;
}

/** Open the Farm office on the Crop desk's pass planner. */
async function openPassPlanner(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Crops');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Stone and weed pass planner')).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can scout and reduce the seedbank without reading JSON or a tool name.', async ({
    page,
  }) => {
    const office = await openWeeds(page);
    await expect(
      office.getByText(
        'Stage band, seedbank projection, carryover and resistance per field.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Weed screen is a read-only table - there is no scout action that refreshes it and no ladder of weeder, hoe and spray tools with which to reduce the seedbank; results: control really enters through work-order completion (mechanical x (1 - 0.5 x efficacy), chemistry by efficacy) while the documented -0.18 nightly branch is dead (WS-01)',
    );
    await expect(
      office.getByRole('button', { name: /Scout field/i }),
    ).toBeVisible();
    await expect(
      office.getByRole('button', { name: /Mechanical weeder/i }),
    ).toBeVisible();
  });

  test('The seedbank, escapes and cover state are visible on the field card.', async ({
    page,
  }) => {
    const office = await openWeeds(page);
    // The screen names exactly the four facts it does publish per field.
    await expect(
      office.getByText(
        'Stage band, seedbank projection, carryover and resistance per field.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Seedbank cell is a bare number only when a weed alert publishes one ("not published (only inside a weed alert)" otherwise), with no band word or meter, no escaped-weed count and no cover chip on the field card',
    );
    await expect(office.getByText('Escaped weeds')).toBeVisible();
    await expect(office.getByText(/Cover/).first()).toBeVisible();
  });

  test('Each ladder tool shows cost, hours and when it is a good fit.', async ({
    page,
  }) => {
    const office = await openPassPlanner(page);
    // Weeder and Row hoe exist as pass buttons with a stage badge beside them.
    await expect(office.getByRole('button', { name: 'Weeder' }).first()).toBeVisible();
    await expect(office.getByRole('button', { name: 'Row hoe' }).first()).toBeVisible();
    test.fail(
      true,
      'gap: the ladder is two buttons (Weeder, Row hoe) with no cost per acre, no hours and no best-for note, and the herbicide row exists only as a generic spray action; results: the engine ladder is weeder 800¢/ac 0.4 h, hoe 1,400¢/ac 0.6 h and herbicide 2,800¢/ac 0.1 h (WEED_TOOL_ECONOMICS, stage-4)',
    );
    const ladder = office.getByRole('region', { name: /Ladder/i });
    await expect(ladder.getByText(/¢\/acre/).first()).toBeVisible();
    await expect(ladder.getByText(/h\/acre|hours/i).first()).toBeVisible();
  });

  test('The forecast is clearly labelled as advice and never looks like a settled result.', async ({
    page,
  }) => {
    const office = await openWeeds(page);
    await expect(
      office.getByText(
        'Stage band, seedbank projection, carryover and resistance per field.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no forecast panel with a chart or a table alternative - the only projection is a one-season arrow inside the Seedbank cell, with no advice-only heading and no assumptions sentence; results: the three-season projection assumes one escape and zero controls, and its control law differs from the live path (WS-01), while raw/banded/absent disclosure differs by surface (WS-02)',
    );
    await expect(
      office.getByText(/Forecast - advice only, not a commitment/i),
    ).toBeVisible();
  });

  test('A pass shows its cost and expected change before confirmation.', async ({
    page,
  }) => {
    const office = await openPassPlanner(page);
    // Opening the weeder goes straight to the generic form: no weed numbers.
    await office.getByRole('button', { name: 'Weeder' }).first().click();
    const action = page.getByRole('dialog').last();
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the pass preview has no weed branch - the generic action dialog shows the target and no cost, hours or seedbank before -> after range',
    );
    await expect(action.getByText(/seedbank before/i)).toBeVisible();
    await expect(action.getByText(/about \d+%/i)).toBeVisible();
  });

  test('Escapes raising the seedbank are reported, not hidden.', async ({
    page,
  }) => {
    const office = await openWeeds(page);
    test.fail(
      true,
      'gap: escapes are silent - the day recap reports clock, cash, messages, alerts and deadlines only, and no seedbank delta line reaches the journal or a Night report; results: the growth is (escaped ? 0.06 : 0.01) x days with cover at -0.05 x days, clamped 0..1, so an unweeded season saturates from the 0.15 default in about 15 days (WS-03)',
    );
    await expect(office.getByText(/seedbank \+\d+%/i)).toBeVisible();
  });

  test('Cross-season carryover is visible at the start of the next season.', async ({
    page,
  }) => {
    const office = await openWeeds(page);
    await expect(office.getByText('Weed screen')).toBeVisible();
    test.fail(
      true,
      'gap: carryover appears only as a bare column value per field, with no start-of-season summary that ties last year to this one; results: the seedbank is a persisted 0..1 field with no year-boundary reset, feeding next season\'s stage, pest quality and soil-memory yield factor (stage-5)',
    );
    await expect(
      office.getByText(/Carryover from last season/i),
    ).toBeVisible();
  });

  test('A rejected tool explains why and offers a valid alternative.', async ({
    page,
  }) => {
    const office = await openPassPlanner(page);
    // The planner row already prints the refusal and the next step when the
    // crop is broadcast (Row hoe disabled).
    const row = office
      .getByRole('listitem')
      .filter({ hasText: 'Row hoe' })
      .first();
    await expect(row).toBeVisible();
    const refusal = row.getByText(/broadcast crop|cannot work between rows/i);
    const nextStep = row.getByText(/Use the mechanical weeder|herbicide/i);
    if ((await refusal.count()) > 0) {
      await expect(refusal).toBeVisible();
      await expect(nextStep.first()).toBeVisible();
    } else {
      await expect(row.getByRole('button', { name: 'Row hoe' })).toBeEnabled();
    }
    test.fail(
      true,
      'gap: the refusal explains itself only for a broadcast crop, and the valid alternative is a sentence rather than a tool the row offers - a stage-out-of-window tool has no refusal at all',
    );
    await expect(
      office.getByText(/out of stage.*valid tools|valid tools for this stage/i),
    ).toBeVisible();
  });

  test('The result appears in the journal/inbox and can be inspected.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    const turns = page.getByRole('region', { name: /Journal turns/ });
    await expect(turns).toBeVisible();
    test.fail(
      true,
      'gap: no weed pass has a receipt with its seedbank delta, so the journal holds no weed result to inspect',
    );
    await expect(turns.getByText('Weed pass receipt')).toBeVisible();
  });

  test('No raw tool name, JSON or field id appears on a player surface; the tool is a ladder row and the field a labelled card.', async ({
    page,
  }) => {
    const office = await openWeeds(page);
    await expect(office.getByText('Weed screen')).toBeVisible();
    test.fail(
      true,
      'gap: when the table has rows it names fields by raw id in mono text, and there is no ladder row or labelled field card',
    );
    await expect(office.getByRole('region', { name: /Weed detail/i })).toBeVisible();
  });

  test('The pass ends on a receipt with cost, hours and the seedbank before -> after; the deal line is on the confirm button with the after value as a range.', async ({
    page,
  }) => {
    const office = await openPassPlanner(page);
    await office.getByRole('button', { name: 'Weeder' }).first().click();
    const action = page.getByRole('dialog').last();
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the generic receipt carries no seedbank before -> after and no hours, and the confirm button carries no deal line',
    );
    await expect(
      action.getByRole('button', { name: /seedbank .*about/i }),
    ).toBeVisible();
  });

  test('A disabled ladder row keeps its cost and hours and states its reason in text; a test names the out-of-stage case.', async ({
    page,
  }) => {
    const office = await openPassPlanner(page);
    // For a broadcast crop the Row hoe is disabled and the reason is printed
    // in the plan row above it, not on the button.
    const row = office
      .getByRole('listitem')
      .filter({ hasText: 'Row hoe' })
      .first();
    const hoe = row.getByRole('button', { name: 'Row hoe' });
    if (await hoe.isDisabled()) {
      await expect(
        row.getByText(/broadcast crop|cannot work between rows/i),
      ).toBeVisible();
    } else {
      await expect(hoe).toBeEnabled();
    }
    test.fail(
      true,
      'gap: a disabled row keeps no cost or hours (there are none), and the reason lives in a separate planner row rather than under the button - the out-of-stage case has no reason text at all',
    );
    await expect(
      office.getByRole('row', { name: /Row hoe.*out of stage/i }),
    ).toBeVisible();
  });

  test('The forecast is labelled advice with range values, never a single settled number; a test names that it is not rendered as a commitment.', async ({
    page,
  }) => {
    const office = await openWeeds(page);
    await expect(office.getByText('Weed screen')).toBeVisible();
    test.fail(
      true,
      'gap: the only projection is a single one-season arrow value ("→ 0.31 projection") in the Seedbank cell, with no range, no advice-only heading and no assumptions sentence - a test cannot yet fail if it were rendered as a commitment; results: projectWeedSeedbank is advisory only (settlementInput: false) and its control law is not the production one (WS-01)',
    );
    const forecast = office.getByRole('region', { name: /Forecast/i });
    await expect(forecast.getByText(/advice only/i)).toBeVisible();
    await expect(forecast.getByText(/\d+-\d+%/).first()).toBeVisible();
  });

  test('At 360 px the weed screen and forecast have no horizontal overflow, 44 px targets and axe is clean.', async ({
    page,
  }) => {
    await openWeeds(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no forecast panel, and the weed table has no tool rows, so there are no 44 px tool targets; the table sits in an overflow-auto wrapper',
    );
    await axeClean(page, { dialog: true });
    await expect(page.getByRole('region', { name: /Forecast/i })).toBeVisible();
  });
});
