import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Root and specialty harvest - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Equipment desk specialist tiles, the
 * lifting planner (field, depth, speed), the holding-window card for the root
 * cellar, the flower cut planner with the grade window, the cooler card, the
 * florist demand card and the repair shop.
 *
 * Analysis (Partially supported): the florist bench is an unusually complete
 * flower card (grade mix, vase life, cooler readings, demand cap, sale gate,
 * price ladder) and root lots carry clamp and prep facts, but there is no
 * lifting planner with a scope verdict, bruise risk, holding-window or frost
 * card, and no receipt, cull or sort flow on the root side.
 *
 * Results (prompt_results/consequences/equipment/08-root-and-specialty-harvest):
 * overall Partially functional - the scope, grade, holding, frost, cooler and
 * settlement seams are live, but F1/F2/F5/F6/F7 are caller-declared or
 * unreachable; findings 4 medium (F1-F4), 5 low (F5-F9), none high.
 */
const prompt = loadPrompt('consequences/equipment/08-root-and-specialty-harvest.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A wrong scope is refused before dispatch with the crop named.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Harvest readiness' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the harvest form has a plain machine picker with no scope chip, so a wrong machine is discovered only from the engine refusal, which does not name the crop in the UI (report; gate 1 proves the engine refuses with IMPLEMENT_INCOMPATIBLE and names the crop plus configure_machine)',
    );
    await expect(office.getByText(/wrong scope/i).first()).toBeVisible();
  });

  test('Bruise risk, holding window and frost are visible before lifting.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    // The field water board is the nearest soil surface; it carries no bruise,
    // holding or frost forecast for a lift.
    test.fail(
      true,
      'gap: no lifting planner exists - the field card shows water and microclimate, but no bruise risk, holding-window countdown or frost forecast before a lift (report; gate 1 proves stone dockage and frost exposure are live engine-side, but F8: the holding alert fires only after the window is exceeded)',
    );
    await expect(office.getByText(/bruise risk/i).first()).toBeVisible();
    await expect(office.getByText(/frost forecast/i).first()).toBeVisible();
  });

  test("The cooler's temperature and capacity reach flower decay and buyer grade.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const bench = office.getByRole('region', { name: 'Florist bench' });
    await expect(bench).toBeVisible();
    test.fail(
      true,
      'gap: the cooler card reads held lots and wilting, but cooler capacity in bunches is not shown and the decay rate is explicitly not published, so neither reaches the buyer grade (report; F3: flower harvest stamps cooler setpoints without reserving capacity or linking the lot, so a later cooler failure cannot downgrade it)',
    );
    await expect(bench.getByText(/decay risk/i).first()).toBeVisible();
  });

  test('Florist demand caps are shown before the sale, not after.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Florist bench' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the demand cap is a budget line on the bench, but no cut planner uses it to decide bunch size before cutting, and no sale surface shows it before the sale (report; floristDemandCapBunches is 120-480 and settleFloristDemand is once-keyed per year/crop/day)',
    );
    await expect(
      page
        .getByRole('dialog')
        .getByText(/demand cap|bunch cap/i)
        .first(),
    ).toBeVisible();
  });

  test('Long parts leads are shown against the remaining window.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /^Select machine / })
      .first()
      .click();
    await expect(
      office.getByRole('region', { name: 'Florist bench' }),
    ).toBeVisible();
    // The bench as shipped must be clean and fit a phone width.
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the repair quote and downtime live in the dossier and the crop window lives elsewhere - no card weighs a parts lead against a beet window (report; verification refutes the 42-day parts lead: 35/42 days is the acquisition lead, repairPartsDelayDays is 0/5/2)',
    );
    await expect(office.getByText(/lead days/i).first()).toBeVisible();
  });

  test('Lots, culls, repairs and sales reconcile once in the ledger.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('NAV breakdown')).toBeVisible();
    await expect(office.getByText('Year boundary')).toBeVisible();
    test.fail(
      true,
      'gap: the NAV breakdown is bucket totals - no lot, cull, repair or specialty-sale lines settle once where the player can read them (report; gate 9 finds the source-level once-key design holds for deterministic lot ids, repair keys and florist settlements)',
    );
    await expect(office.getByText(/cull/i).first()).toBeVisible();
  });

  test('No raw lot id, scope code or JSON appears on a player surface; the crop is named in words and any id sits in a disclosure.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Inventory' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: inventory rows lead with a raw mono lot id and no disclosure separates the id from the crop name',
    );
    await expect(office.getByText(/scope code/i).first()).toBeVisible();
  });

  test('Depth, bunch size and acres are bounded, unit-labelled and defaulted; an unpublished value reads "not published", not 0.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Harvest readiness' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no depth, bunch-size or acres control exists for a specialty lift, so nothing is bounded, labelled or defaulted (report; gate 3 bounds the cure/storability curves 0.45-0.95 and the cumulative storage loss at 0.95)',
    );
    await expect(office.getByText(/bunch size/i).first()).toBeVisible();
  });

  test('The lift dialog shows the deal (expected cwt or bunches, bruise risk, holding days, fuel, cash before → after) before Confirm and ends in a receipt with "Do another".', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Harvest readiness' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no lift dialog with expected cwt or bunches, bruise risk, holding days, fuel or cash before -> after, and no in-dialog receipt (report; F1: store_root_crop accepts a caller-declared protected clamp for free)',
    );
    await expect(office.getByText(/cash before/i).first()).toBeVisible();
  });

  test('The lift dialog is 360 px overflow-free and axe serious/critical clean, and scope, frost and demand read without colour.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Florist bench' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no lift dialog to test, and the scope, frost and demand chips are not rendered with words beside their colour anywhere a lift is planned (report; gate 1 names the refusal in words engine-side, but F4 keeps the potato outlet refusal advisory only)',
    );
    await expect(office.getByText(/without colour/i).first()).toBeVisible();
  });
});
