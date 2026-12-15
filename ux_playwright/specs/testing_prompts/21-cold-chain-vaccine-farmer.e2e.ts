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
 */
const prompt = loadPrompt('testing_prompts/21-cold-chain-vaccine-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Efficacy falls per documented excursion and can reach zero, not merely warn.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: the fridge card shows only a current efficacy percent - no per-excursion history and no zero state',
    );
    await expect(office.getByText(/efficacy fell|efficacy history/i)).toBeVisible();
  });

  test('A failed roll writes no vaccination record and no coverage flag.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no roll result or record status is shown - the desk never says "no record - the herd is not covered"',
    );
    await expect(
      office.getByText(/no record - the herd is not covered/i),
    ).toBeVisible();
  });

  test('The diagnostic reports coverage from persisted state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no diagnostic report compares claimed with effective coverage from persisted state',
    );
    await expect(office.getByText(/effective coverage/i).first()).toBeVisible();
  });

  test('Generator power state reaches the fridge calculation on Night.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no power or outage state is shown beside the fridge temperature',
    );
    await expect(office.getByText(/generator.*fridge|fridge.*generator/i)).toBeVisible();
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
      'gap: no coverage-to-disease consequence is shown with a loss the player can read',
    );
    await expect(office.getByText(/not covered.*disease|disease.*not covered/i)).toBeVisible();
  });

  test('The fridge, programme and diagnostic cards show no raw tool name, JSON or herd id; efficacy and coverage are words with percents, not colour.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    await expect(office.getByText(/Vaccine efficacy \d+%/)).toBeVisible();
    test.fail(
      true,
      'gap: the herd work card prints raw herd ids for scheduled sessions and names no coverage word on the herd chip',
    );
    await expect(office.getByText(/coverage \d+%/i).first()).toBeVisible();
  });

  test('Temperature, efficacy and coverage carry units and bounds, and the fuel field is bounded to the tank with an estimate label on the hours.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Fridge \d+(\.\d+)? °C/)).toBeVisible();
    await expect(office.getByText(/Excursions \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: no fuel field bounded to the tank with an estimate label on the hours is shown',
    );
    await expect(office.getByText(/litres?.*tank/i).first()).toBeVisible();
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
    await expect(office.getByText(/expected coverage/i)).toBeVisible();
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
    await expect(office.getByText(/record written/i)).toBeVisible();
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
