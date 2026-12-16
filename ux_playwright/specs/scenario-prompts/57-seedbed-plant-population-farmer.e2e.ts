import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Seedbed and plant-population farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Planting desk with a field card; a
 * Population guide; a Planter setup sheet; an Emergence monitor; a Replant
 * advisor; suggestion cards ("Field 2 crusted after the rain - check
 * emergence"); journal and inbox.
 *
 * Analysis (Partially supported): the dashboard already shows trafficability,
 * seed rate, emerged plants and a replant trigger, and the plant dialog exposes
 * population factor and depth, but there is no planter setup sheet, no
 * population guide band, no separate seeds-per-acre versus plants-per-acre
 * preview, no emergence monitor and no replant advisor with remaining GDD.
 *
 * Results (prompt_results/agent-readiness-v6/seedbed-plant-population-farmer):
 * partially functional; findings 1 high, 2 medium, 1 low - the zoned planting
 * path trusts a caller `seedSkuId` at the signed-programme gate and persists it
 * (F-SP-01), no crop but canola gets a default target population so the
 * thin-stand alert is dead by default (F-SP-02), and planter setup checks are
 * substring-based and dropped on the zoned path (F-SP-03).
 */
// biome-ignore format: the checker requires the prompt path as one literal
const prompt = loadPrompt('scenario-prompts/57-seedbed-plant-population-farmer.md');

/** The farm office with one desk open. */
async function officeAt(page: Page, desk: string): Promise<Locator> {
  await openOffice(page, desk);
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Trafficability is shown with a reason before the planting dialog opens.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeAt(page, 'Fields');
    const environment = office.getByRole('region', {
      name: 'Field environment for F-001',
    });
    await expect(environment).toBeVisible();
    // The trafficable state is shown...
    await expect(environment.getByText('trafficable')).toBeVisible();
    // ...but only an untrafficable field gets a reason line, and no next dry
    // window is shown. The report: "Trafficability appears among ten generic
    // agronomy hints and disappears entirely when the field is trafficable, so
    // there is no 'go' word either."
    test.fail(
      true,
      'gap: a trafficable field shows a badge with no reason and no next dry window - the reason renders only when the field is already blocked',
    );
    await expect(office.getByText(/trafficability:/i)).toBeVisible();
  });

  test('Seeds per acre and expected plants per acre are shown separately.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeAt(page, 'Crops');
    // The stand card really does publish emerged plants per acre...
    await expect(
      office.getByRole('heading', { name: 'Stand & replant' }),
    ).toBeVisible();
    await expect(office.getByText('Emerged').first()).toBeVisible();
    // ...but no seed rate is shown beside it. The report: "the plant dialog
    // never separates seeds from plants. seed_units is the only required
    // input, and populationFactor is a bare multiplier with no expected
    // plants/ac."
    test.fail(
      true,
      'gap: the stand card shows emerged plants/ac against a target; seeds/ac is never displayed separately from expected plants/ac; F-SP-02 (Medium): targetPlantsPerAcre is stamped only when the caller passes it (canola is the one catalog default), so for other crops the thin-stand alert and replant recommendation cannot fire',
    );
    await expect(office.getByText(/seeds\/ac/i)).toBeVisible();
  });

  test('A queued planting is never valued as a stand.', async ({ page }) => {
    await startFarm(page);
    const office = await officeAt(page, 'Crops');
    await expect(
      office.getByRole('heading', { name: 'Stand & replant' }),
    ).toBeVisible();
    // The stand card prints a stand row whether or not the pass ran. The
    // report: "A queued pass is not distinguished from a planted stand on the
    // stand card, so field value can be trusted before emergence."
    test.fail(
      true,
      'gap: there is no queued/active/completed distinction on the stand card and no valuation basis line - a queued pass prints a stand row like a planted one; the engine itself is sound (stage 6: a queued order creates no stand and seed is charged on bind), so the card overstates a stand the valuation never counted',
    );
    await expect(office.getByText(/queued for day/i)).toBeVisible();
  });

  test('Plate/meter mismatch and unverified cleanout are surfaced as warnings with an enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeAt(page, 'Crops');
    await expect(
      office.getByRole('heading', { name: 'Stand & replant' }),
    ).toBeVisible();
    // No planter setup sheet exists. The report: "downforce, plate, meter,
    // cleanout, implement weight and tyre pressure are buried in 'More
    // arguments' with no state word or explanation."
    test.fail(
      true,
      'gap: there is no planter setup sheet - plate/meter mismatch and unverified cleanout are not surfaced with a state word and an enabling action; F-SP-03 (Medium): the plate check is a substring test (corn_whatever passes) and the zoned path validates and persists none of depth, downforce, plate, meter, tender, weight or tyre pressure',
    );
    await expect(office.getByText(/plate/i)).toBeVisible();
  });

  test('Replant advice shows the failed-stand verdict and remaining GDD before terminate.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeAt(page, 'Crops');
    // The stand card really does publish the replant figures...
    await expect(
      office.getByRole('heading', { name: 'Stand & replant' }),
    ).toBeVisible();
    await expect(office.getByText('Crust loss').first()).toBeVisible();
    // ...but no remaining GDD is shown before a terminate action. The report:
    // "the button opens a fresh plant without remaining-GDD feasibility, seed
    // cost or a terminate step."
    test.fail(
      true,
      'gap: the verdict is shown but the remaining GDD and the terminate-then-replant path are not; get_replant_advice exists as a read tool that uses the same remainingSeasonGddForDay path as the advice, and a replant order is accepted only for a failed stand or a flagged recommendation',
    );
    await expect(
      office.getByText(/remaining GDD|GDD remaining/i),
    ).toBeVisible();
  });

  test('The planting preview names the machine and operator, or states the pass will queue and when it can run.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeAt(page, 'Fields');
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    // The field desk is real; no planting preview names a machine/operator or
    // a queue day.
    test.fail(
      true,
      'gap: the field desk has no planting preview naming a machine and operator, or stating the pass will queue and the day it can run',
    );
    await expect(
      office.getByRole('region', { name: 'Planting preview' }),
    ).toBeVisible();
  });

  test('The plant form uses pickers for field, machine and operator, and bounded steppers for population, depth and downforce with their units.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeAt(page, 'Fields');
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    // No plant form is reachable from the desk, so the steppers do not exist.
    test.fail(
      true,
      'gap: no plant form is reachable from the desk - population, depth and downforce steppers with units do not exist',
    );
    await expect(
      office.getByRole('spinbutton', { name: /downforce/i }),
    ).toBeVisible();
  });

  test('Seeds per acre and expected plants per acre appear together in the preview and in the stand receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeAt(page, 'Crops');
    await expect(
      office.getByRole('heading', { name: 'Stand & replant' }),
    ).toBeVisible();
    // No stand receipt shows a seed rate beside the emerged plant count.
    test.fail(
      true,
      'gap: no stand receipt shows seeds/ac beside expected plants/ac - the stand card has only an emerged count',
    );
    await expect(
      office.getByRole('region', { name: 'Stand receipt' }),
    ).toBeVisible();
  });

  test('A blocked pass writes its reason on the Plant control, and the control offers the enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeAt(page, 'Fields');
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    // No Plant control carries a blocked reason or an enabling action.
    test.fail(
      true,
      'gap: there is no Plant control on the field desk carrying a blocked reason and an enabling action - a blocked pass is only discoverable after Review',
    );
    await expect(
      office.getByRole('button', { name: /plant/i }).first(),
    ).toHaveAttribute('title', /too wet|mismatch|cleanout/i);
  });

  test('At 360 px the setup sheet has no horizontal overflow and every control meets 44 px.', async ({
    page,
  }) => {
    await startFarm(page);
    await officeAt(page, 'Fields');
    await noOverflow360(page, { dialog: true });
    // The desk fits at 360 px, but there is no setup sheet to measure.
    test.fail(
      true,
      'gap: there is no planter setup sheet, so there are no steppers to measure at 44 px',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('spinbutton', { name: /depth/i }),
    ).toBeVisible();
  });

  test('The emergence monitor labels its band as an estimate until a count lands, and axe reports no serious or critical violation on the dialog.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeAt(page, 'Crops');
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('heading', { name: 'Stand & replant' }),
    ).toBeVisible();
    // Before emergence the card says "not reported" but never labels a band as
    // an estimate.
    await expect(office.getByText('Emerged').first()).toBeVisible();
    test.fail(
      true,
      'gap: the stand card prints "not reported" for a missing emergence count - there is no estimate-labelled emergence band and no day-by-day monitor',
    );
    await expect(
      office.getByRole('region', { name: 'Emergence monitor' }),
    ).toBeVisible();
  });
});
