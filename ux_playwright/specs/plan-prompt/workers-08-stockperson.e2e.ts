import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Stockperson (stock handling and health specialty) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the herd health card, the stockperson chip
 * in the Crew panel, health task list, diagnostics panel and biosecurity
 * badge.
 *
 * Analysis (Partially supported): the specialty exists, herd care publishes
 * disease, quarantine, withdrawal and bedding chips, the sale gate blocks
 * quarantined sales, and health-programme tools are registered with a
 * stockperson skill gate, but there is no herd-health task list, no
 * diagnostics panel with band words, no quarantine pen with release criteria,
 * and no biosecurity checklist.
 *
 * Results (prompt_results/entity-readiness/workers/stockperson): overall
 * partially functional; findings 0 critical, 1 high, 4 medium, 4 low - the Night
 * duty round bypasses care-task cost and settlement (STK-01), several
 * stockperson duties bind no worker (STK-04) and a drench does not clear the
 * persisted FEC burden (STK-05).
 */
const prompt = loadPrompt('plan-prompt/workers-08-stockperson.md');

/** Open the Farm office on the Animals desk's herd board. */
async function openAnimals(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Animals');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Herd board')).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can assign a stockperson and run a body condition check without reading JSON.', async ({
    page,
  }) => {
    const office = await openAnimals(page);
    test.fail(
      true,
      'gap: no herd-health task list is rendered and no body condition check can be run with a stockperson - the health programme tools exist only in the tool registry; results: track_condition (BCS) takes no operator and charges no crew hours, so the stockperson has no role in it (STK-04)',
    );
    await expect(office.getByText(/Body condition check due/)).toBeVisible();
  });

  test('Each health task shows who did it, when, and what reading resulted.', async ({
    page,
  }) => {
    const office = await openAnimals(page);
    test.fail(
      true,
      'gap: no task history row carries the hand, the date and the resulting reading - latestHerdDiagnostics is assembled into herdCare but dropped by herdCareRows; results: the Night duty round records the care stamp and health credit without the cash cost or the husbandry settlement (STK-01)',
    );
    await expect(office.getByRole('region', { name: /Diagnostics/ })).toBeVisible();
  });

  test('A quarantine or biosecurity breach has a visible herd consequence and a recovery action.', async ({
    page,
  }) => {
    const office = await openAnimals(page);
    test.fail(
      true,
      'gap: quarantine is a word beside the pathogen and the sale gate blocks the herd, but no breach banner states a herd consequence or offers a recovery action, and no biosecurity checklist exists; results: quarantine really blocks sale outlets and standstill/held milk are engine state (stage-7), yet quarantine_herd binds no worker (STK-04)',
    );
    await expect(office.getByText(/Quarantine release criteria/)).toBeVisible();
  });

  test('Missing the required specialty blocks the task with a specific reason and next step.', async ({
    page,
  }) => {
    const office = await openAnimals(page);
    test.fail(
      true,
      'gap: the specialty gate is a tool error on run_herd_diagnostic - no task row names the requirement and offers Assign, Hire, Train; results: the engine gate is real (the diagnostic refuses a named worker without the stockperson specialty), with a 0.5 floor on the seam (STK-02)',
    );
    await expect(office.getByText(/stockperson \(skill 0\.5\+\)/)).toBeVisible();
  });

  test('Diagnostics are visible before a health issue becomes a loss.', async ({
    page,
  }) => {
    const office = await openAnimals(page);
    test.fail(
      true,
      'gap: no diagnostics panel shows body condition, parasite load or foot score with a band word before a loss; results: latestHerdDiagnostics is assembled into herdCare and then dropped by herdCareRows (stage-9)',
    );
    await expect(office.getByText('Diagnostics')).toBeVisible();
  });

  test('The stockperson never appears with a separate wage band.', async ({
    page,
  }) => {
    const office = await openAnimals(page);
    await expect(office.getByText('Herd board')).toBeVisible();
    // The specialty is a worker capability; no stockperson wage line exists.
    await expect(
      office.getByText(/stockperson wage|wage band for stockpeople/i),
    ).toHaveCount(0);
  });

  test('An untested diagnostic reads `Not tested`, never 0 or a flat sparkline at zero, and every reading carries its band word and unit.', async ({
    page,
  }) => {
    const office = await openAnimals(page);
    test.fail(
      true,
      'gap: there is no diagnostic readout - an untested metric is not distinguished from a zero reading, and no band word or unit is attached',
    );
    await expect(office.getByText('Not tested')).toBeVisible();
  });

  test('Running a check ends in a receipt with the reading, supplies used and money line; a missed check keeps its overdue row and consequence.', async ({
    page,
  }) => {
    const office = await openAnimals(page);
    test.fail(
      true,
      'gap: no check can be run, so there is no receipt with a reading, supplies and a money line, and no overdue row to keep; results: the Night round charges wages for the hours but skips the supplies (a vet duty avoids its 15,000¢ fee yet still grants +5 health) (STK-01)',
    );
    await expect(office.getByText(/supplies used/i)).toBeVisible();
  });

  test('Quarantine and movement actions name days remaining, release criteria or destination before confirm.', async ({
    page,
  }) => {
    const office = await openAnimals(page);
    test.fail(
      true,
      'gap: no quarantine or movement action is offered with days remaining, release criteria or a destination before confirm - the movement tool is read-only; results: quarantine_herd and movement mint state with no bound operator or crew hours (STK-04)',
    );
    await expect(
      office.getByText(/days remaining.*release criteria/i),
    ).toBeVisible();
  });

  test('Herd card and dialogs are axe clean, keyboard-complete (Enter to run, Escape to close), and overflow-free at 360 px.', async ({
    page,
  }) => {
    await openAnimals(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no health-check dialog to run with Enter or close with Escape',
    );
    await axeClean(page, { dialog: true });
    await expect(
      page.getByRole('dialog', { name: /Health check/i }),
    ).toBeVisible();
  });

  test('A test names the behaviour: quarantine release is gated, a biosecurity gap blocks the next arrival, and a diagnostic is never shown as a diagnosis.', async ({
    page,
  }) => {
    const office = await openAnimals(page);
    test.fail(
      true,
      'gap: no quarantine release is gated, no biosecurity checklist blocks an arrival, and no diagnostic is drawn with its band word; results: a drench costs 1,500¢ and a withdrawal but never lowers the persisted fecEpg, so the diagnostic that justified it never improves (STK-05)',
    );
    await expect(office.getByText(/Biosecurity gap/)).toBeVisible();
  });
});
