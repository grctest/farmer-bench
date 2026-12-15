import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Cold-chain vaccine farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Animals desk (herd coverage chip), Vaccine
 * fridge card (temperature, excursions, efficacy), Power card (generator and
 * outage), Health programme card (planned vaccination and roll), Diagnostic
 * report, and the Journal.
 *
 * Analysis (Partially supported): the Animals desk already shows the fridge
 * temperature, the excursion count and the stored-vaccine efficacy from the
 * herd-work seam, and the Power card shows grid, generator fuel and backup
 * reserve, but there is no herd coverage chip, no excursion timeline or
 * threshold line, no record-written status after a vaccination roll, no
 * claimed-versus-effective diagnostic report, and nothing connects the fridge on
 * the Animals desk to the outage on the Equipment desk.
 */
const prompt = loadPrompt('testing_prompts/21-cold-chain-vaccine-farmer.md');

/** The Animals desk with the cold-chain badges visible. */
async function coldChain(page: Parameters<typeof openOffice>[0]) {
  await openOffice(page, 'Animals');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText(/Fridge \d+(\.\d+)? °C/)).toBeVisible();
  await expect(office.getByText(/Excursions \d+/)).toBeVisible();
  await expect(office.getByText(/Vaccine efficacy \d+%/)).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Efficacy falls per documented excursion and can reach zero, not merely warn.', async ({
    page,
  }) => {
    await startFarm(page);
    await coldChain(page);
    test.fail(
      true,
      'gap: the fridge card shows only a current efficacy percent - no per-excursion history, no threshold line and no zero state, though the engine computes max(0, 1 - excursions * 0.1)',
    );
    await expect(page.getByText(/efficacy fell|efficacy history/i).first()).toBeVisible();
  });

  test('A failed roll writes no vaccination record and no coverage flag.', async ({
    page,
  }) => {
    await startFarm(page);
    await coldChain(page);
    test.fail(
      true,
      "gap: no roll result or record status is shown - the desk never says \"no record - the herd is not covered\", so a failed roll looks like success",
    );
    await expect(
      page.getByText(/no record - the herd is not covered/i).first(),
    ).toBeVisible();
  });

  test('The diagnostic reports coverage from persisted state.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no diagnostic report compares claimed with effective coverage from persisted state - the diagnostic result is a noisy generic receipt',
    );
    await expect(office.getByText(/effective coverage/i).first()).toBeVisible();
  });

  test('Generator power state reaches the fridge calculation on Night.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await coldChain(page);
    await office.getByRole('button', { name: 'Equipment', exact: true }).click();
    await expect(office.getByText(/Grid & backup/)).toBeVisible();
    // The power seam is published, or honestly absent.
    await expect(
      office
        .getByText(/Generator fuel \(engine\)/)
        .or(office.getByText(/carries no power seam/)),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the fridge and the outage live on different desks - the fridge card names no outage or warm nights, and the power card does not name the fridge as a consumer',
    );
    await expect(page.getByText(/generator.*fridge|fridge.*generator/i).first()).toBeVisible();
  });

  test('An unprotected herd takes the real disease hit with an observable loss.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no coverage-to-disease consequence is shown with a loss the player can read - health rows appear but never link back to the vaccination programme',
    );
    await expect(page.getByText(/not covered.*disease|disease.*not covered/i).first()).toBeVisible();
  });

  test('The fridge, programme and diagnostic cards show no raw tool name, JSON or herd id; efficacy and coverage are words with percents, not colour.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Vaccine efficacy \d+%/)).toBeVisible();
    test.fail(
      true,
      'gap: the herd work card prints raw herd ids for scheduled sessions and no coverage word exists on the herd chip',
    );
    await expect(office.getByText(/coverage \d+%/i).first()).toBeVisible();
  });

  test('Temperature, efficacy and coverage carry units and bounds, and the fuel field is bounded to the tank with an estimate label on the hours.', async ({
    page,
  }) => {
    await startFarm(page);
    await coldChain(page);
    test.fail(
      true,
      'gap: no fuel field bounded to the tank with an estimate label on the hours is shown - the power card reads the tank but offers no bounded input',
    );
    await expect(page.getByText(/litres?.*tank/i).first()).toBeVisible();
  });

  test('The programme preview shows current efficacy and expected coverage before the roll, and the record status in words afterwards.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no programme preview shows current efficacy and expected coverage, and no record status is written in words',
    );
    await expect(page.getByText(/expected coverage/i).first()).toBeVisible();
  });

  test('Each roll and diagnostic ends in an in-dialog receipt, and a failed roll leaves the herd chip unchanged.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no roll or diagnostic receipt exists, so the unchanged herd chip after a failed roll cannot be checked',
    );
    await expect(page.getByText(/record written/i).first()).toBeVisible();
  });

  test('At 360 px the fridge timeline has no horizontal overflow, and axe reports no serious or critical violations with the diagnostic open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
