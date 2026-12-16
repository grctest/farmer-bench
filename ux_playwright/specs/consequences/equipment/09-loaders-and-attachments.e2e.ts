import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../../support/probes.ts';

/**
 * Loaders and attachments - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Equipment desk loader tile with the
 * attachment rack, the construct job planner (ditch, culvert, lane, entrance,
 * fence), the infrastructure status and drainage status cards, the overload and
 * tip warning, the repair shop and the worker safety card.
 *
 * Analysis (Partially supported): the loader bay is a real attachment rack with
 * a Mount action, and the Water & Energy desk already carries drainage assets
 * and an asset-watch list, but there is no construct job planner, no rated-load
 * or tip card, no attachment suitability text and no defect-to-storm story in
 * the loader flow.
 *
 * Results (prompt_results/consequences/equipment/09-loaders-and-attachments):
 * overall Partially functional - fitting, construct gain, storm/flood,
 * inspection/repair, fire and spill seams exist, but suitability, overload wear
 * and tip hazard are computed and never settled; findings 2 medium (F1-F2),
 * 5 low (F3-F7), none high.
 */
const prompt = loadPrompt('consequences/equipment/09-loaders-and-attachments.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('An unsuitable attachment is refused before dispatch with the task and the reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The fleet list is real; the loader bay only exists once a loader does,
    // and the opening fleet has none.
    await expect(
      office.getByRole('region', { name: 'Equipment fleet summary' }),
    ).toBeVisible();
    await expect(office.getByText(/^Machines \(\d+\)/)).toBeVisible();
    test.fail(
      true,
      'gap: the opening fleet has no loader, and even with one the slot card shows only Available/Mounted - suitableConstructTasks and ratedLoadT are never projected, so no task can be refused with its reason (report; F2: construct work orders carry no subTask, so the suitability gate never runs on real work)',
    );
    await expect(
      office.getByText(/unsuitable attachment/i).first(),
    ).toBeVisible();
  });

  test('Load versus rated load and tip hazard are shown before a construct order.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Equipment fleet summary' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no load input, rated-load bar, tip band or slope readout exists anywhere in the bay, and no construct action is curated to carry them (report; F1: wearUpliftPct, tipHazardPct and injuryRiskPct are echoed but loaderHazardFires has no caller and applyMachineWear never receives loadT/ratedLoadT)',
    );
    await expect(office.getByText(/tip hazard/i).first()).toBeVisible();
  });

  test('A construct defect is visible on the asset and can be inspected and repaired.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Infrastructure watch', { exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: defects are invisible - the asset rows show condition, due and service state, but nothing draws a suspected construct defect on the asset or offers an inspect-then-repair path (report; F5: construction applies a flat gain with no seeded defect roll)',
    );
    await expect(office.getByText(/construct defect/i).first()).toBeVisible();
  });

  test("Drainage failure reaches field access and neighbour liability through the asset's state.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Drainage', { exact: true })).toBeVisible();
    test.fail(
      true,
      "gap: the drainage card lists per-field facts and retention, but not the downstream fields and structures a blocked ditch or culvert would flood, and no neighbour liability is posted against the asset (report; gate 4 proves failed access/drainage assets do block field work and derate drainage engine-side)",
    );
    await expect(office.getByText(/neighbour liability/i).first()).toBeVisible();
  });

  test('Storm damage posts once per event and the protection comparison is shown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    // Storm and flood stamps exist on the structure, honestly not published
    // when the engine has no value.
    await expect(
      office.getByText(/Storm damage not published|storm \d+%/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: storm damage and flood protection are readouts on a structure - no card compares forecast exposure with sandbag cost before an event, and no receipt proves one posting per event (report; verification passes storm/flood damage reaching condition once per event stamp)',
    );
    await expect(office.getByText(/protection comparison/i).first()).toBeVisible();
  });

  test('Fuel, repair, labour and violations reconcile once in the ledger.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('NAV breakdown')).toBeVisible();
    await expect(office.getByText('Year boundary')).toBeVisible();
    test.fail(
      true,
      'gap: the NAV breakdown is bucket totals - no fuel, repair, labour or violation lines settle once where the player can read them (report; gate 9 finds the source-level once-key design holds for construct gains, storms and repairs)',
    );
    await expect(office.getByText(/labour/i).first()).toBeVisible();
  });

  test('No raw attachment id, task code or JSON appears on a player surface; the attachment and task are named in words.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Equipment fleet summary' }),
    ).toBeVisible();
    await plainLanguage(page);
    test.fail(
      true,
      'gap: the machine rows lead with raw mono ids and there is no attachment or task surface at all to name in words',
    );
    await expect(office.getByText(/task code/i).first()).toBeVisible();
  });

  test('Load, fuel and hours are bounded, unit-labelled and defaulted; an unpublished value reads "not published", not 0.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Equipment fleet summary' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no load, fuel or hours input exists for loader work, so no bounds, units or defaults are applied (report; F1: the booked load is a caller argument, and F4: purchased attachments get a phantom 70 L loader tank)',
    );
    await expect(office.getByText(/unit-labelled/i).first()).toBeVisible();
  });

  test('The construct dialog shows the deal (condition gain, load versus rating, tip hazard, fuel, cash before → after) before Confirm and ends in a receipt with "Do another".', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Equipment fleet summary' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no construct dialog - no condition-gain, load-versus-rating, tip-hazard, fuel or cash-before block and no receipt with "Do another" (report; F7: the infrastructure gain needs a second tool call after the paid work order)',
    );
    await expect(office.getByText(/load versus rating/i).first()).toBeVisible();
  });

  test("The construct dialog is 360 px overflow-free and axe serious/critical clean, and overload and defect read without the tip band's tilt.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Equipment fleet summary' }),
    ).toBeVisible();
    // The desk as shipped must be clean and fit a phone width.
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no construct dialog to test, and no overload or defect state that reads in words rather than the tip band tilt',
    );
    await expect(office.getByText(/tip band/i).first()).toBeVisible();
  });
});
