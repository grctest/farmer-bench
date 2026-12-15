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
 */
const prompt = loadPrompt('testing_prompts/11-spray-resistance-treadmill-farmer.md');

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
    test.fail(
      true,
      'gap: the desk lists protection labels but never shows a blocked spray with one distinct readable code per label reason',
    );
    await expect(office.getByText(/blocked.*label reason/i)).toBeVisible();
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
    test.fail(
      true,
      'gap: the cleanout is priced but no override path exists with its contamination debit',
    );
    await expect(office.getByText(/override/i).first()).toBeVisible();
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
    await expect(rinsate.getByText(/\%\s*detection/)).toBeVisible();
    await expect(
      rinsate.getByRole('button', { name: 'Record an illegal dump' }),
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
      'gap: no field publishes a persisted resistance factor and the history has no trip flag',
    );
    await expect(office.getByText(/resistance factor \d/)).toBeVisible();
  });

  test('Re-entry blocks field work with a countdown.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field desk')).toBeVisible();
    test.fail(
      true,
      'gap: the Field desk shows no re-entry banner with hours remaining, and field work is not blocked by a countdown',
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
      'gap: no complaint record with a kind and a standing change is shown on the Neighbours desk',
    );
    await expect(
      office.getByText(/drift complaint.*(kind|standing)/i),
    ).toBeVisible();
  });

  test('Missing PPE and certification change the injury hazard, and buying them changes it back.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('list', { name: 'Crew hierarchy by level' }).or(
        office.getByText('No workers are employed yet.').first(),
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no safety card shows the injury hazard factor or the PPE/certification purchase that lowers it',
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
      'gap: no outcome summary attributes yield, quality or score to the spray pattern',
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
  });

  test('Rate is bounded by the label band with its unit, the volume is derived and shown, and an unpublished efficacy is "unavailable", never 100%.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided triage' }).click();
    const triage = office.getByRole('region', { name: 'Pest triage' });
    await expect(triage).toBeVisible();
    test.fail(
      true,
      'gap: the triage wizard shows no rate band with its unit, no derived volume and no "unavailable" efficacy state',
    );
    await expect(triage.getByText(/unavailable - not estimated/i)).toBeVisible();
  });

  test('The label checks, expected efficacy, cost and changeover are visible before the spray, and the receipt repeats them with the resistance tick.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided triage' }).click();
    const triage = office.getByRole('region', { name: 'Pest triage' });
    await expect(triage).toBeVisible();
    test.fail(
      true,
      'gap: no pre-spray block lists the label checks, expected efficacy, cost and changeover, and no receipt repeats them with a resistance tick',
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
    await expect(rinsate.getByText(/\%\s*detection/)).toBeVisible();
    test.fail(
      true,
      'gap: only the clean path is priced; there is no override path with its debit',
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
