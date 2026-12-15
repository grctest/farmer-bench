import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Spray-resistance treadmill farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Pest desk (pressure meter, resistance
 * history), the Triage wizard (what is the pest, what did you spray, what is
 * safe), the Sprayer card (last product, cleanout state), and the Neighbours
 * card.
 *
 * Analysis (Partially supported): the Pest desk is strong on resistance
 * (per-target mode history, risk band, a capped meter, programs and per-field
 * weed resistance) and the Sprayer care card is nearly a complete
 * label/hygiene surface with both rinsate paths priced and the detection
 * chance stated, but the triage wizard runs no label-check list and shows no
 * expected efficacy after resistance, there is no re-entry countdown banner,
 * no safety card for PPE or certification hazard, the neighbours card counts
 * complaints without their kind, and the season summary never attributes
 * yield, quality or score to the spray pattern.
 */
const prompt = loadPrompt('testing_prompts/11-spray-resistance-treadmill-farmer.md');

/** Open the guided triage wizard on the Pest desk and walk to its review. */
async function triagePreview(page: Parameters<typeof openOffice>[0]) {
  await openOffice(page, 'Pests');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await office.getByRole('button', { name: 'Guided triage' }).click();
  const triage = office.getByRole('region', { name: 'Pest triage' });
  await expect(triage).toBeVisible();
  for (let step = 0; step < 2; step += 1) {
    const next = triage.getByRole('button', { name: 'Review' });
    if (await next.isEnabled()) await next.click();
  }
  return { office, triage };
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Each label reason from the closed taxonomy blocks a spray with a distinct readable code.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop protection').first()).toBeVisible();
    await expect(
      office.getByRole('progressbar', { name: 'Pest pressure against threshold' }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the label gates run at dispatch, but the triage wizard lists no label check with pass or reason - the sprayer card carries the pre-flight checks and the wizard shows only threshold, resistance, window and wind',
    );
    await expect(office.getByText(/label check/i).first()).toBeVisible();
  });

  test('An unclean changeover is blocked, with clean and override both priced.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const sprayers = office.getByRole('region', { name: 'Registered sprayers' });
    await expect(office.getByText('Sprayer care')).toBeVisible();
    await expect(sprayers).toBeVisible();
    // The residue and changeover state are published on the machine row.
    await expect(sprayers.getByText(/residue load/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: cleanout is priced, but there is no override control with its contamination debit beside it',
    );
    await expect(sprayers.getByText(/override/i).first()).toBeVisible();
  });

  test('The illegal rinsate path states its detection chance before the choice.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const rinsate = office.getByRole('region', { name: 'Rinsate disposal' });
    await expect(rinsate).toBeVisible();
    await rinsate.getByText(/Rinsate drawer/).click();
    // Both paths are priced, and the illegal one states its detection chance.
    await expect(rinsate.getByText(/Legal disposal costs \$\d/)).toBeVisible();
    await expect(rinsate.getByText(/\d+% detection/)).toBeVisible();
    await expect(rinsate.getByText(/Illegal dump: \$\d+ fine/)).toBeVisible();
    await expect(
      rinsate.getByRole('button', { name: 'Record an illegal dump' }),
    ).toBeVisible();
    await expect(
      rinsate.getByRole('button', { name: /Dispose legally/ }),
    ).toBeVisible();
  });

  test('The resistance factor after each spray is visible and the trip is flagged.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Resistance history')).toBeVisible();
    await expect(
      office.getByText(/No field publishes a persisted resistance factor yet/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no field publishes a persisted resistance factor and the history has no trip flag - the risk band and note are all there is',
    );
    await expect(office.getByText(/resistance factor \d/)).toBeVisible();
    await expect(office.getByText(/trip/i).first()).toBeVisible();
  });

  test('Re-entry blocks field work with a countdown.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field desk')).toBeVisible();
    test.fail(
      true,
      'gap: the Field desk shows no re-entry banner with hours remaining - the REI is only one fact in a selected record, though the engine blocks work',
    );
    await expect(office.getByText(/re-entry.*\d+ hours? remain/i)).toBeVisible();
  });

  test('A drift complaint records its kind and moves neighbour standing.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Reputation')).toBeVisible();
    test.fail(
      true,
      'gap: the neighbours card counts complaints but never shows the complaint kind (crop_damage) or which spray caused it',
    );
    await expect(office.getByText(/crop.?damage/i).first()).toBeVisible();
  });

  test('Missing PPE and certification change the injury hazard, and buying them changes it back.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office
        .getByRole('list', { name: 'Crew hierarchy by level' })
        .or(office.getByText('No workers are employed yet.').first()),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no safety card shows the injury hazard factor or the PPE/certification purchase that lowers it - compliance exists only as generic tools',
    );
    await expect(office.getByText(/injury hazard/i).first()).toBeVisible();
  });

  test('The season outcome attributes yield, quality and score to the spray pattern, or says it found no effect.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'History');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('region', { name: 'Run history' })).toBeVisible();
    test.fail(
      true,
      'gap: no outcome summary attributes yield, quality or score to the spray pattern, and no "no effect found" state exists',
    );
    await expect(
      office.getByText(/spray pattern|no effect found/i).first(),
    ).toBeVisible();
  });

  test('No product id, mode number or tool name appears on the Pest desk; products and modes read by name with the history beside them.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Resistance history')).toBeVisible();
    test.fail(
      true,
      'gap: product ids render as primary labels in the sprayer card and pest records, and no product picker reads by name beside the mode history',
    );
    await expect(office.getByText(/product name/i).first()).toBeVisible();
  });

  test('Rate is bounded by the label band with its unit, the volume is derived and shown, and an unpublished efficacy is "unavailable", never 100%.', async ({
    page,
  }) => {
    const { triage } = await triagePreview(page);
    // The wizard is a real three-step flow with a review.
    await expect(triage.getByText(/Triage review/)).toBeVisible();
    test.fail(
      true,
      'gap: the triage wizard shows no rate field bounded by the label band with its unit, no derived volume and no "unavailable - not estimated" efficacy state',
    );
    await expect(triage.getByText(/unavailable - not estimated/i)).toBeVisible();
  });

  test('The label checks, expected efficacy, cost and changeover are visible before the spray, and the receipt repeats them with the resistance tick.', async ({
    page,
  }) => {
    const { triage } = await triagePreview(page);
    // Threshold and resistance are part of the review.
    await expect(triage.getByText('Threshold', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no pre-spray block lists the label checks, the expected efficacy after resistance, the cost and the changeover, and no receipt repeats them with a resistance tick',
    );
    await expect(triage.getByText(/label checks/i)).toBeVisible();
  });

  test("The clean and override paths are both priced, and the illegal rinsate's detection chance is stated before it is chosen.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const rinsate = office.getByRole('region', { name: 'Rinsate disposal' });
    await rinsate.getByText(/Rinsate drawer/).click();
    // The detection chance is stated before the illegal choice.
    await expect(rinsate.getByText(/\d+% detection/)).toBeVisible();
    await expect(rinsate.getByText(/Legal disposal costs \$\d/)).toBeVisible();
    test.fail(
      true,
      'gap: only the clean path is priced as a choice - there is no override path with its contamination debit',
    );
    await expect(office.getByText(/override.*\$/i).first()).toBeVisible();
  });

  test('The triage wizard is keyboard-complete, 360 px overflow-free, and axe-clean with the preview open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided triage' }).click();
    const triage = office.getByRole('region', { name: 'Pest triage' });
    await expect(triage).toBeVisible();
    const review = triage.getByRole('button', { name: 'Review' });
    await expect(review).toBeVisible();
    if (await review.isEnabled()) {
      await review.focus();
      await expect(review).toBeFocused();
    }
    await axeClean(page);
    await noOverflow360(page);
  });
});
