import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Weed-program farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Pest desk with a Weed program card; a
 * scouting sheet per field; a Seedbank drawer; a Resistance strip; a Pass
 * planner (spray, weed, hoe, till); suggestion cards ("Same mode of action
 * three passes running - rotate"); journal and inbox.
 *
 * Analysis (Partially supported): the Pest desk shows a weed screen with
 * stage, pressure, seedbank projection, carryover and resistance, the Crop
 * desk has a weed-window planner with weeder and hoe prefill, resistance
 * history is visible, and the spray tool itself refuses a below-threshold or
 * extreme same-mode booking; but there is no weed program card, no mode-streak
 * warning before a spray, no seedbank-consequence preview for a mechanical
 * pass, no tillage policy notes and no season programme comparison.
 */
const prompt = loadPrompt('scenario-prompts/41-weed-program-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Pressure is always shown against the threshold, never as a bare number.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The weed screen does publish pressure per field...
    await expect(office.getByRole('heading', { name: 'Weed screen' })).toBeVisible();
    await expect(
      office.getByText(
        'Stage band, seedbank projection, carryover and resistance per field.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Weed screen prints pressure as a bare percentage with no threshold line or band beside it',
    );
    const pressure = office.getByRole('region', { name: 'Weed pressure' });
    await expect(pressure).toBeVisible();
    await expect(pressure.getByText(/threshold/i).first()).toBeVisible();
  });

  test('The mode-of-action streak and resistance risk are visible before each spray.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Resistance history is shown, per target.
    await expect(office.getByRole('heading', { name: 'Resistance history' })).toBeVisible();
    test.fail(
      true,
      'gap: resistance is one percentage per field; no mode-of-action streak is shown before a spray, and the engine spray gate is stated as not published',
    );
    const strip = office.getByRole('region', { name: 'Resistance strip' });
    await expect(strip).toBeVisible();
    await expect(strip.getByText(/streak/i).first()).toBeVisible();
  });

  test('A mechanical pass shows its cost and its seedbank consequence before activation.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The pass planner exists on the Crop desk...
    await expect(
      office.getByRole('heading', { name: 'Stone and weed pass planner' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no mechanical pass (weeder or hoe) previews its cost and seedbank consequence before activation - weedPassPlan shows stage, injury risk and a refusal only',
    );
    const planner = office.getByRole('region', { name: 'Pass planner' });
    await expect(planner).toBeVisible();
    await expect(planner.getByText(/cost/i).first()).toBeVisible();
    await expect(planner.getByText(/seedbank/i).first()).toBeVisible();
    await expect(planner.getByText(/may spread seed/i).first()).toBeVisible();
  });

  test('Label rows state pass, advisory or block with a reason before any spray.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The protection-label catalogue is real...
    await expect(
      office.getByRole('heading', { name: 'Crop protection labels' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no label rows with pass, advisory or block verdicts are rendered before a spray - the catalogue lists labels but the spray form shows no per-row verdict with a reason',
    );
    const rows = office.getByRole('region', { name: 'Label rows' });
    await expect(rows).toBeVisible();
    for (const verdict of ['Pass', 'Advisory', 'Block']) {
      await expect(rows.getByText(verdict).first()).toBeVisible();
    }
    await expect(rows.getByText(/reason/i).first()).toBeVisible();
  });

  test('The seedbank estimate is labelled as an estimate, with an honest unavailable state when it cannot be projected.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Weed screen' })).toBeVisible();
    test.fail(
      true,
      'gap: the seedbank column has an honest "not published" state, but a projected seedbank is printed without an estimate label, and the drivers (escapes, control, cover crop, decay) are never shown',
    );
    const drawer = office.getByRole('region', { name: 'Seedbank drawer' });
    await expect(drawer).toBeVisible();
    await expect(drawer.getByText(/estimated/i).first()).toBeVisible();
    await expect(drawer.getByText(/unavailable this tick/i)).toBeVisible();
  });

  test('No raw tool name, engine id or JSON appears on the weed card or planner; fields, products and implements are named as the player knows them.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Weed screen' })).toBeVisible();
    test.fail(
      true,
      'gap: the Pest desk prints raw field and record ids in the open (mono ids in the weed table and pest groups), with no disclosure',
    );
    await noEngineIds(page);
  });

  test('Rate is bounded by the label range, unit-labelled and defaulted; the crop stage and threshold are written beside the pass choice.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Weed screen' })).toBeVisible();
    test.fail(
      true,
      'gap: no pass choice carries a bounded, unit-labelled, defaulted rate together with the crop stage and threshold',
    );
    await expect(office.getByRole('region', { name: 'Pass rate' })).toBeVisible();
    const rate = office.getByRole('spinbutton', { name: /rate/i }).first();
    await expect(rate).toBeVisible();
    await expect(rate).toHaveAttribute('max');
    await expect(office.getByText(/crop stage/i).first()).toBeVisible();
    await expect(office.getByText(/threshold/i).first()).toBeVisible();
  });

  test('The resistance streak and seedbank trend sit beside every pass choice, and the projection is visibly distinct from the observed history.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Weed screen' })).toBeVisible();
    test.fail(
      true,
      'gap: no pass choice shows the resistance streak or seedbank trend beside it, and the projection is not visually separated from observed values',
    );
    const beside = office.getByRole('region', { name: 'Context beside choice' });
    await expect(beside).toBeVisible();
    await expect(beside.getByText(/streak/i)).toBeVisible();
    await expect(beside.getByText(/seedbank trend/i)).toBeVisible();
    await expect(beside.getByText(/projection/i)).toBeVisible();
    await expect(beside.getByText(/observed/i)).toBeVisible();
  });

  test('A pass ends in an in-dialog receipt, and a test names it: a third same-mode spray shows the streak warning before the pass can be activated.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Weed screen' })).toBeVisible();
    test.fail(
      true,
      'gap: no pass receipt exists, and no streak warning appears before a third same-mode spray can be activated - the tool refuses only extreme same-mode resistance, after the form',
    );
    const receipt = office.getByRole('region', { name: 'Pass receipt' });
    await expect(receipt).toBeVisible();
    await expect(receipt.getByText(/streak/i)).toBeVisible();
    await expect(receipt.getByText(/pressure .*->/i)).toBeVisible();
    await expect(receipt.getByRole('button', { name: /plan another pass/i })).toBeVisible();
  });
});
