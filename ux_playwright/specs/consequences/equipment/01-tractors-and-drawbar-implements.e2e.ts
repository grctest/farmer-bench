import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openAction, openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Tractors and drawbar implements - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Equipment desk fleet board (six machine
 * tiles grouped Tractor / Tillage), the machine card (condition, hours,
 * service, fuel, calibration chips), the power-match panel that shows hp
 * required against hp available, the tillage depth panel with seedbed /
 * residue / compaction readouts, the care-due card, the repair shop dialog
 * with quote and downtime, the fuel board, the auction preview, and the alert
 * inbox.
 *
 * Analysis (Partially supported): the Equipment desk already has a fleet list,
 * a real fuel board with reserve and stranded orders, calibration rows with due
 * dates, consequences and a Calibrate button, a power check, a service marker,
 * a repair quote with order resume and an auction dependency check, but there is
 * no Tractor/Tillage grouped board with mode badges, no hp power gate on the till
 * order, no depth/seedbed planner and no compaction or rooting-depth carry-over
 * card.
 *
 * Results (prompt_results/consequences/equipment/01-tractors-and-drawbar-implements):
 * overall Partially functional; gates 4 PASS, 5/7/10 PARTIAL, 2/6 FAIL for the
 * unreachable cleaning, spill and contamination seams; findings 3 high (F1
 * service full-heal, F2 clean_implement unregistered, F3 spill seam
 * unreachable), 4 medium, 5 low.
 */
const prompt = loadPrompt('consequences/equipment/01-tractors-and-drawbar-implements.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The power-match panel shows required versus available hp before any tillage order is dispatched.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /^Select machine .*tractor/i })
      .first()
      .click();
    const power = office.getByRole('region', { name: 'Power check' });
    await expect(power).toBeVisible();
    // The panel exists after selection and publishes engine power - but in kW.
    await expect(power.getByText('Engine')).toBeVisible();
    await expect(power.getByText(/kW/).first()).toBeVisible();
    test.fail(
      true,
      'gap: power match is buried after selection and speaks engine kW against implement kW, never required versus available hp; the till order form carries no power check at all (report; gate 1: hp is enforced only at bind, V5)',
    );
    await expect(power.getByText(/available hp/i)).toBeVisible();
    await expect(power.getByText(/required hp/i)).toBeVisible();
    // The engine refuses an underpowered pairing (V5 pass), so the missing
    // piece is the pre-dispatch verdict, not the rule itself.
    await expect(
      power.getByText(/The \d+ hp tractor (can|cannot) pull/),
    ).toBeVisible();
  });

  test('A breakdown names the blocked order, both affected machines and the recovery action, and posts downtime and parts once.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /^Select machine .*tractor/i })
      .first()
      .click();
    const repair = office.getByRole('region', { name: 'Repair and resume' });
    await expect(repair).toBeVisible();
    // The section is honest about what it has: a quote, or bound orders with
    // their next step, or the statement that none reference the machine.
    await expect(
      repair
        .getByText(
          /No work orders reference this machine\.|resumes automatically after repair|paused|queued|running now/,
        )
        .first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the repair section shows a quote (parts, labour, total, downtime) and the next step of a bound order, but it never names the blocked order together with both affected machines and a recovery action, and RepairQuote carries parts, labour, total and days only so no wear history survives the repair (report; V6/V10 pass engine-side, gate 9 once-key)',
    );
    await expect(repair.getByText(/blocked order/i)).toBeVisible();
    await expect(repair.getByText(/wear history/i)).toBeVisible();
  });

  test('Depth, speed and soil condition consequences are visible on the field card before the player commits.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    await expect(office.getByText('Field records')).toBeVisible();
    // The field water board is the closest soil surface: soil water drawn
    // against field capacity and wilting point, or an honest missing state.
    await expect(
      office
        .getByText(/Field capacity .* wilting point|Soil water not published/)
        .first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no tillage depth panel exists - depth and passes are plain form numbers, nothing previews residue, seedbed, compaction or fuel, and the subsoiler 5 kph speed limit is surfaced nowhere in the UI (report; V9 persists the field effects only at completion; F6: deep-rip relief does not require a subsoiler)',
    );
    await expect(office.getByText(/expected residue/i).first()).toBeVisible();
    await expect(office.getByText(/deep compaction/i).first()).toBeVisible();
  });

  test('Repair keeps wear history and the auction quote reflects the same condition truth.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /^Select machine .*tractor/i })
      .first()
      .click();
    // Both surfaces exist: the wear/ownership block and the auction check.
    await expect(office.getByText('Condition, wear & ownership')).toBeVisible();
    await expect(
      office.getByRole('region', { name: 'Auction check' }),
    ).toBeVisible();
    // Results: the sale and auction consume the same condition truth and a
    // lien blocks a sale (gate 8 PASS; V11/V12), but the deferred-upkeep
    // haircut is never applied to NAV (F9).
    test.fail(
      true,
      'gap: no wear history is kept after a repair, and the auction check lists dependent work only - no quote, deduction reasons or lien line reads the same condition truth (report; gate 8 values condition/age/hours correctly but F9: assetDebtHaircutPct never reaches NAV)',
    );
    await expect(office.getByText(/wear history/i).first()).toBeVisible();
    await expect(
      office.getByText(/deduction|lien/i).first(),
    ).toBeVisible();
  });

  test('Fuel, parts, labour, repair and sale proceeds reconcile once in the ledger.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The NAV breakdown is the published ledger: assets and liabilities as
    // bucket totals, with a residual that must pass.
    await expect(office.getByText('NAV breakdown')).toBeVisible();
    await expect(office.getByText('Year boundary')).toBeVisible();
    test.fail(
      true,
      'gap: the NAV breakdown shows bucket totals, not machinery lines that split fuel, parts, labour, repair and sale proceeds, so once-only settlement of each cannot be read (report; gate 9 PASS for live postings but F5: the automatic Night lay-up has no once-key and re-posts 8,500c after a free draw-out)',
    );
    for (const line of [/fuel/i, /parts/i, /labour/i, /repairs?/i, /sale proceeds/i]) {
      await expect(office.getByText(line).first()).toBeVisible();
    }
  });

  test('Machine and implement fields are pickers over the fleet, and an incompatible mount or hp is disabled with its reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided machine care' }).click();
    // The care wizard is a real picker over the fleet.
    await expect(office.getByText('Pick the machine or implement.')).toBeVisible();
    await expect(
      office.getByRole('button', { name: /tractor|planter|combine/i }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the machine list is a picker, but no pairing is disabled with an hp or mount reason - the power check only runs after selection and the till form has no gate (report; V4/V5 refuse IMPLEMENT_INCOMPATIBLE and underpowered pairings engine-side, but the Guided picker never pre-disables them)',
    );
    await expect(
      office.getByText(/not compatible|needs \d+ hp|underpowered/i).first(),
    ).toBeVisible();
  });

  test("Depth (cm) and speed (kph) are bounded by the implement and tractor, default to the field's recommendation, and show expected residue, compaction and fuel before dispatch.", async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'plant');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    const depth = action.getByLabel(/depth/i);
    await expect(depth).toBeVisible();
    test.fail(
      true,
      'gap: the plant form allows depth up to 12 in where the engine refuses above 10, population is a 0.5-1.5 multiplier rather than seeds/ac inside the crop band, there is no cm/in toggle and downforce is not an input at all (report; gate 1: till settings are accepted 5-20 cm and 1-3 passes; F6: deep-rip relief does not require a subsoiler)',
    );
    await expect(action.getByText(/seeds\/ac/i).first()).toBeVisible();
    await expect(action.getByText(/downforce/i).first()).toBeVisible();
    await expect(action.getByLabel(/speed/i)).toBeVisible();
  });

  test('The repair receipt reconciles to the frozen quote or shows the delta, and keeps the residual wear and condition after.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /^Select machine .*tractor/i })
      .first()
      .click();
    await expect(
      office.getByRole('region', { name: 'Repair and resume' }),
    ).toBeVisible();
    await expect(
      office.getByRole('region', { name: 'Shop compare' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: RepairQuote carries parts, labour, total and days only; no repair receipt reconciles a frozen quote to the settled invoice and none keeps residual wear or condition after (report; gate 9 keeps the repair once-key, but F1: routine service full-heals to condition 100 and erases the wear it should keep)',
    );
    await expect(office.getByText(/settled invoice/i).first()).toBeVisible();
    await expect(office.getByText(/residual wear/i).first()).toBeVisible();
  });

  test('The fleet board and care wizard fit 360 px without horizontal overflow; axe reports no serious or critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Equipment fleet summary' }),
    ).toBeVisible();
    await office.getByRole('button', { name: 'Guided machine care' }).click();
    await expect(office.getByText('Machine care')).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });

  test('A missing engine value reads "not published", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /^Select machine .*Planter/i })
      .click();
    const service = office.getByRole('region', { name: 'Service marker' });
    await expect(service).toBeVisible();
    await expect(
      service.getByText('No service hours reported.'),
      'an absent engine-hours value reads as unreported, not as 0 h',
    ).toBeVisible();
    // Same rule for the delivery window: absent dates are named, not day 0.
    await expect(
      office
        .getByRole('region', { name: 'Delivery window' })
        .getByText(/No delivery date reported\.|Available day/),
    ).toBeVisible();
    // Results: calibration due is derivable but never stated, and status
    // omits spill, fire and contamination (gate 6 PARTIAL; F8).
    test.fail(
      true,
      'gap: the status row omits spill, lastFireEventId and fuelContaminationPct, and a never-calibrated machine shows an empty map that also means "no routine" (gate 6; F8)',
    );
    await expect(
      office.getByText(/fuel contamination/i).first(),
    ).toBeVisible();
  });
});
