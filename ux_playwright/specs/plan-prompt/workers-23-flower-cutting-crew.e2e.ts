import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  escapeClosesAndFocusReturns,
  noOverflow360,
} from '../../support/probes.ts';

/**
 * Flower cutting crew - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Crew panel; flower field card "Cut"; cut
 * preview dialog; pass card; cooler card; Inbox cut report; Journal; suggestion
 * "Cut before the heat".
 *
 * Analysis (Needs core work): the engine books flower-cut hours and pay, gates
 * the cut on gloves, shift cap and a serviceable cooler, and the People desk and
 * Florist bench show the crew and the bunches afterwards, but the player only
 * meets a generic harvest work order: no cut preview, no crew picker, no
 * per-cut hours or wage estimate, no heat advisory and no pass card.
 *
 * Results (prompt_results/entity-readiness/workers/flower-cutting-crew):
 * partially functional; findings 1 critical, 2 high, 4 medium, 3 low; FCC-03
 * completes the cut with a cash charge when the crew/PPE refusal is discarded,
 * FCC-01 maps the live harvest to machine_operator and FCC-02 checks no cutter
 * specialty, skill or availability.
 */
const prompt = loadPrompt('plan-prompt/workers-23-flower-cutting-crew.md');

/** Open the Farm office on one desk and return the dialog. */
async function desk(page: Page, tab: string): Promise<Locator> {
  await openOffice(page, tab);
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can hire or use owner labour, cut a flower block and move bunches to the cooler without JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'People');
    // The crew panel and the owner-labour line are real...
    await expect(office.getByText('Crew hierarchy')).toBeVisible();
    await expect(office.getByText(/Owner \(you\)/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no cut preview, no owner-labour option on a cut and no cooler move for bunches - the cut is a generic harvest work order; FCC-03 lets the completion discard the crew/PPE refusal and finish with a cash charge',
    );
    await expect(
      office.getByRole('button', { name: /^cut/i }).first(),
    ).toBeVisible();
  });

  test('Per-cut hours and wage cost are shown before the cut and posted once after.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'People');
    // Payroll exists, but is not connected to the cut that earned it.
    await expect(office.getByText('Payroll board')).toBeVisible();
    test.fail(
      true,
      'gap: the engine posts flowerCutLabour hours and pay, but they are projected nowhere - no per-cut hours or wage estimate before the cut; FCC-08 caps a cut at 24 h on one worker regardless of acreage, and FCC-07 charges both the contractor crew and the per-cut wage for the same 12 h/ac',
    );
    await expect(office.getByText(/per-cut hours/i).first()).toBeVisible();
  });

  test('Only a qualified cutter can be bound to a flower cut, and the UI explains why.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'People');
    await expect(office.getByText('Crew hierarchy')).toBeVisible();
    test.fail(
      true,
      'gap: there is no crew picker for a flower cut - the scheduler assigns an operator and "operator not qualified" appears only after the fact; FCC-01 books the live flower harvest as operation harvest (machine_operator), so the flower_cutter specialty (minSkill 0.6) never qualifies it, and FCC-02 checks neither specialty, skill nor availability when posting the cut',
    );
    await expect(office.getByText(/cut preview/i).first()).toBeVisible();
    await expect(
      office.getByText(/not a flower cutter/i).first(),
    ).toBeVisible();
  });

  test('PPE and heat gates are visible, actionable and honest about their consequences.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'People');
    await expect(office.getByText('Crew hierarchy')).toBeVisible();
    test.fail(
      true,
      'gap: no PPE or heat gate is shown for a cut - crew cards carry no glove or heat status, glove stock is never shown, and heat-stress injury is only a Night outcome; FCC-03 bypasses the cut_gloves gate at completion and FCC-04 rolls no injury at the synchronous cut',
    );
    await expect(office.getByText(/Gloves: missing/i).first()).toBeVisible();
    await expect(office.getByText(/heat advisory/i).first()).toBeVisible();
  });

  test('No-show, shift-cap, fatigue and cooler-full failures each offer a next action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'People');
    await expect(office.getByText('Crew hierarchy')).toBeVisible();
    test.fail(
      true,
      'gap: the four cut failure modes are post-hoc refusals or unprojected - the shift cap and cooler gates (COOLING_REQUIRED, COOLER_FULL) live in the engine and no next action is offered; the completion ignores the shift-cap, PPE and no-worker refusals (FCC-03)',
    );
    await expect(
      office.getByText(/did not show up|daily cap|cooler full/i).first(),
    ).toBeVisible();
  });

  test('Hired and owner labour both show honest costs side by side.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'People');
    // Owner labour is already priced as unpaid beside the crew.
    await expect(office.getByText(/Owner \(you\)/)).toBeVisible();
    await expect(office.getByText(/0¢\/hr, unpaid/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no cut preview comparing hired and owner labour hours and costs side by side; owner labour is published at 0 c/h while a hired cut is charged twice (FCC-07)',
    );
    await expect(office.getByText(/owner labour/i).first()).toBeVisible();
  });

  test('The crew panel shows fatigue, hours, PPE and pay for each worker.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'People');
    await expect(office.getByText('Crew hierarchy')).toBeVisible();
    await expect(office.getByText(/hours/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: crew cards publish some facts, but no PPE or heat badge and no per-worker cut pay view exists; the per-cut posting does not check the cutter specialty, skill or workerAvailable (FCC-02)',
    );
    await expect(office.getByText(/fatigue/i).first()).toBeVisible();
    await expect(office.getByText(/PPE: /i).first()).toBeVisible();
  });

  test('The flow works keyboard-only with reduced motion.', async ({ page }) => {
    await startFarm(page);
    // The workforce dialog is already keyboard-complete...
    await escapeClosesAndFocusReturns(page, { actionId: 'manage-workforce' });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const office = await desk(page, 'People');
    await expect(office.getByText('Crew hierarchy')).toBeVisible();
    test.fail(
      true,
      'gap: there is no cut flow to traverse by keyboard, and its reduced-motion behaviour cannot be checked',
    );
    await expect(
      office.getByRole('button', { name: /^cut/i }).first(),
    ).toBeVisible();
  });

  test('The cut preview uses pickers for field, crew and work order; no worker, field or work-order id is ever typed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'People');
    await expect(office.getByText('Crew hierarchy')).toBeVisible();
    test.fail(
      true,
      'gap: no cut preview exists, so its field, crew and work-order pickers do not exist - ids would be typed into the generic work order',
    );
    await expect(office.getByText('Cut preview').first()).toBeVisible();
  });

  test('Hours, wage and overtime are bounded, unit-labelled ("h", "$/h") and shown as a deal before Confirm, with estimates labelled.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'People');
    // The payroll board publishes hourly money...
    await expect(office.getByText('Payroll board')).toBeVisible();
    test.fail(
      true,
      'gap: no hours/wage/overtime deal block exists, so bounds, units and estimate labels are absent - overtime is estimated only in the generic task wizard; hours saturate at 24 on one worker (FCC-08) and the crew booking double-charges the same labour (FCC-07)',
    );
    await expect(office.getByText(/\$\/h/).first()).toBeVisible();
    await expect(office.getByText(/overtime/i).first()).toBeVisible();
    await expect(office.getByText('Pass card').first()).toBeVisible();
  });

  test('Confirm ends in an in-dialog pass-card receipt (bunches, grade, hours, pay, fatigue) with a next action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'People');
    await expect(office.getByText('Crew hierarchy')).toBeVisible();
    test.fail(
      true,
      'gap: no cut pass card or in-dialog receipt exists - progress is a bare percentage and bunches appear later as storage lots',
    );
    await expect(office.getByText('Pass card').first()).toBeVisible();
  });

  test('A disabled cutter states its reason in text and the default skips it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'People');
    await expect(office.getByText('Crew hierarchy')).toBeVisible();
    test.fail(
      true,
      'gap: there is no cutter picker, so no disabled row with a text reason and no default skip exists; the per-cut posting accepts any employed hand (FCC-02)',
    );
    await expect(office.getByText(/fatigued/i).first()).toBeVisible();
  });

  test('The preview at 360 px has no horizontal overflow, keeps 44 px targets, is axe serious/critical clean, and Escape returns focus to the Cut button.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'manage-workforce');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    const height = await page.evaluate(() => {
      const button = document.querySelector(
        '[role="dialog"] button',
      ) as HTMLElement | null;
      return button === null ? 0 : button.getBoundingClientRect().height;
    });
    test.fail(
      true,
      'gap: there is no cut preview or Cut button to return focus to, and the dialog buttons are 28 px, below the 44 px target',
    );
    expect(height, 'interactive targets keep 44 px').toBeGreaterThanOrEqual(44);
    await expect(
      action.getByRole('button', { name: /^cut/i }),
    ).toBeVisible();
  });
});
