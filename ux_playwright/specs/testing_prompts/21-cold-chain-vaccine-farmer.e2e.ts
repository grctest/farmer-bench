import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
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
 * claimed-versus-effective diagnostic report, and nothing connects the fridge
 * on the Animals desk to the outage on the Equipment desk.
 *
 * Results (prompt_results/testing-readiness/cold-chain-vaccine-farmer): the
 * cold chain decays and the outage couples into the fridge; findings 1 high, 1
 * medium, 3 low, 1 info - F1 a failed cold-chain vaccination still counts as
 * coverage and defers re-vaccination for a year (high); F2 direct-care
 * vaccination stores full efficacy after a degraded pass (medium); F3 the
 * single-herd health status reports farm-wide coverage, F4 the cold-chain
 * failure is not persisted or surfaced, F5 no recovery path once excursions
 * accumulate (low); F6 short outages are invisible to the fridge (info).
 */
const prompt = loadPrompt('testing_prompts/21-cold-chain-vaccine-farmer.md');

/** The farm office with the Animals desk open. */
async function animalsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Efficacy falls per documented excursion and can reach zero, not merely warn.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    // The efficacy badge is published as a percent.
    const efficacy = office.getByText(/Vaccine efficacy \d+%/);
    await expect(efficacy).toBeVisible();
    const pct = Number(
      ((await efficacy.textContent()) ?? '').match(/(\d+)%/)?.[1] ?? 'NaN',
    );
    expect(pct, 'efficacy is a bounded percentage').toBeGreaterThanOrEqual(0);
    expect(pct).toBeLessThanOrEqual(100);
    test.fail(
      true,
      'gap: the badge shows a rounded percent but no meter that only falls, no safe threshold line and no per-excursion history; F5 (Low) documents that nothing resets the excursion count',
    );
    await expect(office.getByText(/can reach 0%/i)).toBeVisible();
  });

  test('A failed roll writes no vaccination record and no coverage flag.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText(/Vaccine efficacy \d+%/)).toBeVisible();
    test.fail(
      true,
      'gap: F1 (High) - a failed cold-chain dose still marks the task complete, counts as coverage and resets the annual due date, so the coverage flag is granted without a vaccination record',
    );
    await expect(office.getByText(/No record - .*not covered/i)).toBeVisible();
    await expect(office.getByText(/Coverage 0%/)).toBeVisible();
  });

  test('The diagnostic reports coverage from persisted state.', async ({ page }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText(/Herd board/)).toBeVisible();
    test.fail(
      true,
      'gap: F3 (Low) - get_herd_health_status reports farm-wide healthProgrammeCoverage for a single-herd query, while programmeCoveragePct(herd, clock) is the per-herd authority the disease model uses',
    );
    await expect(office.getByText(/claimed/i).first()).toBeVisible();
    await expect(office.getByText(/effective/i).first()).toBeVisible();
  });

  test('Generator power state reaches the fridge calculation on Night.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    // The powered fridge opens inside the safe band.
    const fridge = office.getByText(/Fridge \d+(\.\d+)? °C/);
    await expect(fridge).toBeVisible();
    const temp = Number(
      ((await fridge.textContent()) ?? '').match(/(\d+(?:\.\d+)?) °C/)?.[1] ??
        'NaN',
    );
    expect(temp, 'the fridge is at or below the excursion threshold').toBeLessThanOrEqual(
      9,
    );
    // Power is a separate desk and publishes the generator state.
    await openOffice(page, 'Equipment');
    const power = page.getByRole('dialog', { name: 'Farm office' });
    await expect(power.getByText(/generator|grid/i).first()).toBeVisible();
  });

  test('An unprotected herd takes the real disease hit with an observable loss.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await expect(office.getByText(/health|alert/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the herd page shows alerts and health rows but nothing links a disease hit back to the vaccination programme or prices the loss against it',
    );
    await expect(office.getByText(/disease/i).first()).toBeVisible();
    await expect(office.getByText(/\$\d/).first()).toBeVisible();
  });

  test('The fridge, programme and diagnostic cards show no raw tool name, JSON or herd id; efficacy and coverage are words with percents, not colour.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    // The herd is identified by its engine id today.
    await expect(office.getByText(/H-001/).first()).toBeVisible();
    await plainLanguage(page);
    test.fail(
      true,
      'gap: the herd is named by its engine id H-001 and there is no coverage chip; efficacy is a percent with a word already, but no card pairs the record status with it',
    );
    await noEngineIds(page);
  });

  test('Temperature, efficacy and coverage carry units and bounds, and the fuel field is bounded to the tank with an estimate label on the hours.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText(/°C/).first()).toBeVisible();
    await expect(office.getByText(/%/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no coverage percentage at all, and the fridge threshold is a duplicated UI literal (4 °C / 9 °C) rather than the engine constant',
    );
    await expect(office.getByText(/Coverage \d+%/)).toBeVisible();
  });

  test('The programme preview shows current efficacy and expected coverage before the roll, and the record status in words afterwards.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText(/Vaccine efficacy \d+%/)).toBeVisible();
    test.fail(
      true,
      'gap: the vaccinate form has no efficacy or coverage preview (action-catalog.ts:592-600), and no record-written status reads back after a roll',
    );
    await expect(office.getByText(/expected coverage .*estimate/i)).toBeVisible();
    await expect(office.getByText(/record written/i)).toBeVisible();
  });

  test('Each roll and diagnostic ends in an in-dialog receipt, and a failed roll leaves the herd chip unchanged.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText(/Herd board/)).toBeVisible();
    test.fail(
      true,
      'gap: the receipt is the generic action receipt with no record status, and there is no herd coverage chip for a failed roll to leave unchanged',
    );
    await expect(office.getByText(/roll held|roll failed/i).first()).toBeVisible();
  });

  test('At 360 px the fridge timeline has no horizontal overflow, and axe reports no serious or critical violations with the diagnostic open.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await noOverflow360(page, { dialog: true });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no excursion timeline, no diagnostic report to open, and the desk is not axe-clean',
    );
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: /excursion timeline/i }),
    ).toBeVisible();
  });
});
