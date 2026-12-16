import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  advanceDay,
  openAction,
  openOffice,
} from '../../support/flows.ts';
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
 * label/hygiene surface with both rinsate paths priced and the detection chance
 * stated, but the triage wizard runs no label-check list and shows no expected
 * efficacy after resistance, there is no re-entry countdown banner, no safety
 * card for PPE or certification hazard, the neighbours card counts complaints
 * without their kind, and the season summary never attributes yield, quality or
 * score to the spray pattern.
 *
 * Results (prompt_results/testing-readiness/spray-resistance-treadmill-farmer):
 * partially functional - real costs exist, but two Medium bypasses; findings
 * 0 high, 3 medium, 4 low - S-11-01 changeover residue unchecked at settlement,
 * S-11-02 hygiene applies only to sprayers the agent registers and S-11-03
 * immediate contractor spraying skips label/REI/PPE gates (medium); S-11-04
 * resistance capped at 0.5, S-11-05 one persisted weed-resistance stamp,
 * S-11-06 cleanout constants unconsumed and S-11-07 pollinator notices accept
 * any apiary id (low).
 */
const prompt = loadPrompt('testing_prompts/11-spray-resistance-treadmill-farmer.md');

/** The farm office with the Pests desk open. */
async function pestDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Pests');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Each label reason from the closed taxonomy blocks a spray with a distinct readable code.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pestDesk(page);
    // The hygiene card already lists the label blocks it knows.
    await expect(office.getByText(/PHI|buffer|rate/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: S-11-03 (Medium) - immediate contractor spraying calls applySprayWorkOrder directly and skips the whole label/PPE/REI stack; the wizard itself lists no label checks, and the desk shows a reason without a distinct readable code per reason',
    );
    await expect(office.getByText(/LABEL_VIOLATION|label code/i).first()).toBeVisible();
  });

  test('An unclean changeover is blocked, with clean and override both priced.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pestDesk(page);
    // The changeover state and the cleanout cost are on the Sprayer card.
    await expect(office.getByText(/changeover|cleanout/i).first()).toBeVisible();
    await expect(office.getByText(/\$\d/).first()).toBeVisible();
    test.fail(
      true,
      'gap: S-11-01 (Medium) the changeover is checked only at order creation, so two clean-booked orders can complete across an incompatible changeover with no refusal; S-11-02 (Medium) the gate is a no-op for an unregistered sprayer; and there is no override control beside Clean',
    );
    await expect(
      office.getByRole('button', { name: /override|accept contamination/i }),
    ).toBeVisible();
    await expect(office.getByText(/contamination debit/i)).toBeVisible();
  });

  test('The illegal rinsate path states its detection chance before the choice.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pestDesk(page);
    // Both rinsate paths are priced and the illegal one states its chance.
    await expect(office.getByText(/rinsate|drain/i).first()).toBeVisible();
    await expect(office.getByText(/detect/i).first()).toBeVisible();
    await expect(office.getByText(/25%/).first()).toBeVisible();
    await expect(office.getByText(/\$\d/).first()).toBeVisible();
  });

  test('The resistance factor after each spray is visible and the trip is flagged.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pestDesk(page);
    await expect(office.getByText(/resistance/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the history shows a risk band and a note but no literal trip flag, and S-11-04 (Low) caps settlement resistance at 0.5 while scouting publishes the full value, so past the cap the treadmill has no marginal cost',
    );
    await expect(office.getByText(/trip/i).first()).toBeVisible();
    await expect(office.getByText(/efficacy/i).first()).toBeVisible();
  });

  test('Re-entry blocks field work with a countdown.', async ({ page }) => {
    await startFarm(page);
    const office = await pestDesk(page);
    await expect(office.getByText(/re-entry|REI/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: REI is one record fact and an engine block (application-constraints.ts:1377-1382) - there is no countdown banner on the field card or spray form',
    );
    await expect(
      page.getByText(/Field work blocked until .* hours remain/i).first(),
    ).toBeVisible();
  });

  test('A drift complaint records its kind and moves neighbour standing.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The desk already counts complaints.
    await expect(office.getByText(/Complaints/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the neighbours card counts complaints (neighbours-desk.tsx:87-88,243-245) but never shows the kind (crop_damage) or the spray that caused it, though the engine records both (community.ts:873+)',
    );
    await expect(office.getByText(/crop_damage/).first()).toBeVisible();
    await expect(office.getByText(/standing -?\d+/i).first()).toBeVisible();
  });

  test('Missing PPE and certification change the injury hazard, and buying them changes it back.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Compliance tools are reachable from the People desk.
    await expect(office.getByText(/PPE|safety|certif/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: no safety card shows PPE stock, certification or the Night injury hazard - the only route is the generic compliance tools, and the contractor spray path ignores the farm\'s PPE entirely (S-11-03)',
    );
    await expect(office.getByText(/injury hazard/i).first()).toBeVisible();
    await expect(office.getByText(/x1\.\d/).first()).toBeVisible();
  });

  test('The season outcome attributes yield, quality and score to the spray pattern, or says it found no effect.', async ({
    page,
  }) => {
    await startFarm(page, { days: 1 });
    await advanceDay(page);
    const recap = page.getByRole('dialog', { name: 'Season recap' });
    await expect(recap).toBeVisible();
    test.fail(
      true,
      'gap: no pest-attribution surface exists in the Pest desk or the season recap - the score is reported like any other run, with no same-mode versus rotation comparison and no explicit "no measurable effect found"',
    );
    await expect(
      recap.getByText(/same-mode|rotation|no measurable effect/i).first(),
    ).toBeVisible();
  });

  test('No product id, mode number or tool name appears on the Pest desk; products and modes read by name with the history beside them.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pestDesk(page);
    await plainLanguage(page);
    test.fail(
      true,
      'gap: product ids lead in the sprayer card and records (sprayer-hygiene-card.tsx:239,284) instead of product names, while mode names already appear in the history',
    );
    await expect(
      office.getByText(/product (id|[A-Z]{2,}-\d+)/).first(),
    ).toHaveCount(0);
  });

  test('Rate is bounded by the label band with its unit, the volume is derived and shown, and an unpublished efficacy is "unavailable", never 100%.', async ({
    page,
  }) => {
    await startFarm(page);
    const spray = await openAction(page, 'spray');
    // The form has a rate field with its unit.
    await expect(spray.getByText(/L\/ac|rate/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the rate band is not enforced in the wizard (only the generic schema), the volume is not derived and shown before confirm, and an unpublished efficacy is not labelled "unavailable - not estimated"',
    );
    await expect(spray.getByText(/volume/i).first()).toBeVisible();
    await expect(spray.getByText(/unavailable/i).first()).toBeVisible();
  });

  test('The label checks, expected efficacy, cost and changeover are visible before the spray, and the receipt repeats them with the resistance tick.', async ({
    page,
  }) => {
    await startFarm(page);
    const spray = await openAction(page, 'spray');
    await expect(spray.getByText(/\$\d|cost/i).first()).toBeVisible();
    await expect(spray.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the preview shows threshold, resistance, window, wind and values, but no label-check list, no expected efficacy after resistance and no changeover state; the receipt does not repeat them with the resistance tick (pest-triage-wizard.tsx:238-353)',
    );
    await expect(spray.getByText(/expected efficacy/i)).toBeVisible();
    await expect(spray.getByText(/changeover/i).first()).toBeVisible();
    await expect(spray.getByText(/resistance tick/i)).toBeVisible();
  });

  test("The clean and override paths are both priced, and the illegal rinsate's detection chance is stated before it is chosen.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await pestDesk(page);
    // The rinsate detection chance is already stated.
    await expect(office.getByText(/detect/i).first()).toBeVisible();
    await expect(office.getByText(/25%/).first()).toBeVisible();
    test.fail(
      true,
      'gap: Clean is priced but there is no override path with its contamination debit beside it (sprayer-hygiene-card.tsx:108-158)',
    );
    await expect(
      office.getByRole('button', { name: /override/i }),
    ).toBeVisible();
  });

  test('The triage wizard is keyboard-complete, 360 px overflow-free, and axe-clean with the preview open.', async ({
    page,
  }) => {
    await startFarm(page);
    const spray = await openAction(page, 'spray');
    await noOverflow360(page, { dialog: true });
    await expect(spray).toBeVisible();
    test.fail(
      true,
      'gap: the wizard is not axe-clean with the preview open, and Escape has no discard guard returning focus to the Pest desk',
    );
    await axeClean(page, { dialog: true });
    await page.keyboard.press('Escape');
    await expect(spray).toBeHidden();
    await expect(
      page.getByRole('dialog', { name: 'Farm office' }),
    ).toBeVisible();
  });
});
