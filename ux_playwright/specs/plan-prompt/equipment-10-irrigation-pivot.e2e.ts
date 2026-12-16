import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Irrigation pivot - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Water" card on the field panel when the ET
 * deficit crosses a threshold; an Irrigation Planner dialog; a "Winter is
 * coming" banner on the pivot card from 14 days before the freeze; a post-run
 * summary card; a burst-pipe recovery card.
 *
 * Analysis (Partially supported): the Water desk already carries a Guided
 * irrigation wizard, a pivot-uniformity gauge, a winterisation checklist and a
 * burst-pipe banner, but the planner is not bound to the pivot's field, never
 * draws the wilting-point / field-capacity / saturation bands, shows no stress
 * relief before Confirm, and the pivot itself has no asset page, no curated
 * winterise or repair action and no AI job view.
 *
 * Results (prompt_results/entity-readiness/equipment/irrigation-pivot): overall
 * Partially functional; technical support partially supported and economic
 * result not established; stages 1-7 and 9-11 fully functional, 8 partially
 * functional and 12 not verifiable; findings 0 critical, 0 high, 1 medium, 4
 * low - winterisation is field-level and not bound to the pivot (PIV-F01),
 * inspect_pivot needs no owned pivot (PIV-F02) and the cold wear multiplier is
 * 4 not 2 (PIV-F03).
 */
const prompt = loadPrompt('plan-prompt/equipment-10-irrigation-pivot.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can complete the core task - water a stressed field - without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The planner is real: one row per field with its moisture and a pass verb.
    await expect(office.getByText('Irrigation planner')).toBeVisible();
    await expect(
      office.getByRole('button', { name: 'Irrigate' }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stages 2 and 9 Fully functional in the engine (installed-field binding, water-right feasibility, zone water balance on completion) but the planner lists field moisture only - no stress or water-deficit reading explains why a pass is needed',
    );
    await expect(office.getByText(/water deficit/i).first()).toBeVisible();
  });

  test('Every irreversible or expensive action (buy, winterise, repair, sell) has a preview and a confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'irrigate');
    // Irrigation itself previews and confirms.
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(
      action.getByRole('button', { name: /^(Do it|Run check)$/ }),
    ).toBeHidden();
    test.fail(
      true,
      'gap: PIV-F01 (Medium; stage 8 Partially functional) - irrigation previews and confirms, but winterise and repair have no curated action, and winterise_irrigation auto-completes and posts 6,000¢ without binding a delivered pivot or requiring its winterise_irrigation capability',
    );
    await expect(page.getByRole('button', { name: /Winterise/ })).toBeVisible();
  });

  test('The result is visible in the journal/inbox and can be inspected in the pivot log.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('No irrigation logged today.')).toBeVisible();
    test.fail(
      true,
      'gap: stages 10 and 12 source-verify once-keyed ledger settlement and persisted history, but there is no pivot log - runs, maintenance, winterisation and repairs have no home, only the generic journal',
    );
    await expect(office.getByText(/pivot log/i).first()).toBeVisible();
  });

  test('Used and lease are shown as unavailable with a reason, not as zero-cost choices.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Shop', exact: true }).click();
    const shop = page.getByRole('dialog');
    await shop.getByRole('button', { name: 'equipment', exact: true }).click();
    await shop.locator('ul button', { hasText: 'Irrigation pivot' }).first().click();
    // The new option is there; used and lease simply disappear.
    await expect(
      shop.locator('table').first().getByRole('rowheader', { name: 'Buy new' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stage 1 Fully functional in the engine (null used/lease prices refuse with USED_UNAVAILABLE/LEASE_UNAVAILABLE) but the compare card omits those rows silently instead of saying "installed per field only"',
    );
    await expect(
      shop.getByText(/Sold new and installed per field only/i),
    ).toBeVisible();
  });

  test('A saturated field is refused in plain language with a next step.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    test.fail(
      true,
      'gap: stages 3 and 11 source-verify the saturated field is refused or its saturation clamped, with wastedWaterMm reported after settlement - but the preview never names runoff or wasted cost, and no next step is offered',
    );
    await expect(
      page.getByText(/root zone is already full/i).first(),
    ).toBeVisible();
  });

  test('The winterisation deadline is visible at least 14 days ahead; missing it produces a visible repair task.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Frost watch is real, with the deadline and checklist.
    await expect(office.getByText(/Winterise by day \d+/)).toBeVisible();
    await expect(office.getByText('Winterisation checklist')).toBeVisible();
    test.fail(
      true,
      'gap: PIV-F01 (Medium; stage 8 Partially functional) - the deadline (day 280) is shown, but there is no amber-14 / red-3 countdown chip and winterise_irrigation is not curated; a missed deadline persists a burst-pipe repair order at 65,000¢ in the engine, but no visible repair task or winterise button is offered',
    );
    await expect(
      office.getByRole('button', { name: /Winterise/ }),
    ).toBeVisible();
  });

  test('Water applied appears in field moisture and in the ledger exactly once.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Water service')).toBeVisible();
    test.fail(
      true,
      'gap: stages 9 and 12 Fully functional in the engine (zone water written on irrigate_run completion, once-keyed ledger posting) but no irrigation run is reconciled between the field moisture and the ledger in this view',
    );
    await expect(
      page.getByText(/ledger.*irrigat|irrigat.*ledger/i).first(),
    ).toBeVisible();
  });

  test('The contractor fallback is offered when the pivot is out of service.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Pivot panel')).toBeVisible();
    test.fail(
      true,
      'gap: stage 9 source-verifies hire_contractor as an engine fallback, but there is no out-of-service pivot state and no contractor fallback beside it in the UI - the contractor catalog has no irrigation service',
    );
    await expect(page.getByRole('button', { name: /Hire contractor/ })).toBeVisible();
  });

  test('A pivot on field A cannot silently water field B; changing the bound field is an explicit reinstallation flow.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The pivot panel is honest about an empty state.
    await expect(office.getByText('No pivot reported.')).toBeVisible();
    test.fail(
      true,
      'gap: stage 2 Fully functional in the engine (a pivot installed on field A cannot work field B: WRONG_FIELD with configure_machine, so moving it is an explicit reinstall) but no pivot is bound to any field in the UI - the planner lets the player pick any field while the installation lives only in the equipment dossier, and no reinstall flow exists',
    );
    await expect(office.getByText(/bound field|reinstall/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or field id appears in the planner; the field is a labelled chip.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    test.fail(
      true,
      'gap: stage 2 keeps the installed field state-derived, but the irrigation planner prints the raw field id F-001 instead of a labelled chip',
    );
    expect(await page.getByText('F-001').count()).toBe(0);
  });

  test('Rate and duration are bounded, unit-labelled (mm, h) and defaulted to the recommended refill.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'irrigate');
    await expect(action.getByRole('spinbutton', { name: /mm/i })).toBeVisible();
    test.fail(
      true,
      'gap: stage 4 source-verifies a bounded rate (configure 0-100 mm/h, 100 mm per order), but the millimetre field has no published bounds or recommended default in the form, and there is no duration in hours',
    );
    await expect(
      action.getByRole('spinbutton', { name: /hours|duration/i }),
    ).toBeVisible();
  });

  test('The deal - applied mm, diesel, hours, round cost, cash after - sits beside the expected stress relief before Confirm, with estimates labelled.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'irrigate');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: stage 9 source-verifies that water stress feeds yield, but the irrigate form shows no deal block with applied mm, diesel, hours, round cost, cash after or expected stress relief',
    );
    await expect(action.getByText(/cash after/i)).toBeVisible();
  });

  test('An unmeasured moisture reading is never drawn as a dry field, and a test names that behaviour.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // A missing reading is already marked, never drawn as zero.
    await expect(office.getByText(/Not published/).first()).toBeVisible();
    test.fail(
      true,
      'gap: stage 3 clamps saturation instead of silently creating waste, but the planner prints "Not published" in a cell and has no named "moisture not measured" state and withholds no refill recommendation',
    );
    await expect(office.getByText(/moisture not measured/i).first()).toBeVisible();
  });

  test('At 360 px the planner has no horizontal overflow and axe is clean with the planner and burst-pipe card open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: PIV-F01 (Medium; stage 7 Fully functional) - the burst pipe is a persisted, repairable consequence in the engine, but no burst-pipe card exists, so the planner cannot be checked with it open',
    );
    await axeClean(page, { dialog: true });
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('heading', { name: /burst/i }),
    ).toBeVisible();
  });
});
