import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Logistics driver - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Haul action on grain lots and bins, the
 * Haul run planner, the driver card in the Crew panel, and the elevator queue
 * board.
 *
 * Analysis (Partially supported): the Destination board and the Haul & settle
 * wizard already show receiving capacity, queue days, handling and the net
 * estimate, but there is no driver or truck step, no gate checklist, and the
 * CDL, frost-axle and GVW gates are only enforced when the work order
 * activates, never previewed on the run.
 *
 * Results (prompt_results/entity-readiness/workers/logistics-driver): overall
 * partially functional; findings 0 critical, 0 high, 4 medium, 5 low - every
 * haul weight gate weighs bushels at 56 lb/bu (LOG-01) and the CDL requirement
 * is unreachable (LOG-02).
 */
const prompt = loadPrompt('plan-prompt/workers-06-logistics-driver.md');

/** Open the Farm office on the Storage desk. */
async function openStorage(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Storage');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Storage records')).toBeVisible();
  return office;
}

/** Open the Farm office on the Settlement desk, where the haul wizard lives. */
async function openSettlement(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Settlement');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('region', { name: 'Settlement destinations' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can plan and send a legal haul without knowing what a CDL exemption is beforehand, because the planner explains it.', async ({
    page,
  }) => {
    const office = await openSettlement(page);
    // The receiving board is real, but no exemption radius is explained.
    await expect(office.getByText('Destinations')).toBeVisible();
    test.fail(
      true,
      'gap: there is no haul run planner and no explanation of the CDL exemption radius before a run is planned; the only hint is `CDL-exempt within N mi` on a worker card; results: the exemption is 150 mi while the longest haul is 42 km (26 mi), so the CDL gate can never fire (LOG-02)',
    );
    await expect(office.getByText(/exemption radius/i)).toBeVisible();
  });

  test('Every blocked gate names a specific reason and a way forward.', async ({
    page,
  }) => {
    const office = await openStorage(page);
    test.fail(
      true,
      'gap: no gate checklist exists - CDL, frost axle, GVW and payload refusals arrive at activation, after the player has committed; results: the gates are real codes (PAYLOAD_EXCEEDED, GVW_BREACH, AXLE_FROST_LIMIT) but every weight is weighed at 56 lb/bu, wrong for soybean and wheat at 60 (LOG-01), and the GVW check omits truck tare (LOG-05)',
    );
    await expect(office.getByText(/blocked gate/i)).toBeVisible();
  });

  test('Queue wait and fuel reserve are shown before the player commits.', async ({
    page,
  }) => {
    const office = await openSettlement(page);
    // The queue is one number with no range or timestamp.
    await expect(office.getByText(/Queue \d+ days/)).toBeVisible();
    test.fail(
      true,
      'gap: the queue is a single number with no range or as-of timestamp, and fuel reserve never appears in the haul wizard (it lives on the Equipment desk); results: queue wait consumes no driver hours and its idle fee is not posted on the haul path (LOG-03), while the 5 L reserve really does stall the order instead of going negative',
    );
    await expect(office.getByText(/queue wait/i)).toBeVisible();
    await expect(office.getByText(/fuel reserve/i)).toBeVisible();
  });

  test('A rejected haul never loses the load or mints freight revenue.', async ({
    page,
  }) => {
    const office = await openStorage(page);
    test.fail(
      true,
      'gap: no haul can be attempted from the Storage desk and no freight line is shown, so neither the load nor the revenue can be observed on a rejection; results: activation re-checks every gate and freight posts only after it succeeds, so a rejected haul really is non-destructive (stage-5)',
    );
    await expect(office.getByText(/freight revenue/i)).toBeVisible();
  });

  test('Hired driving and contractor hauling are never visually or economically conflated.', async ({
    page,
  }) => {
    const office = await openStorage(page);
    test.fail(
      true,
      'gap: the haul planner shows neither hired driving nor a `Custom haul` contractor quote side by side - the contractor desk is a separate place entirely',
    );
    await expect(office.getByText(/Custom haul/)).toBeVisible();
  });

  test('The settlement ticket is reachable from the load tracker and from the records list.', async ({
    page,
  }) => {
    const office = await openStorage(page);
    test.fail(
      true,
      'gap: there is no load tracker, and the records list does not link to a settlement ticket',
    );
    await expect(
      office.getByRole('region', { name: 'Settlement ticket' }),
    ).toBeVisible();
  });

  test('Load, destination and driver are pickers or bounded unit-labelled inputs with safe defaults; no id is typed as text.', async ({
    page,
  }) => {
    const office = await openStorage(page);
    test.fail(
      true,
      'gap: no haul form exists, so load, destination and driver are neither pickers nor bounded inputs',
    );
    await expect(
      office.getByRole('combobox', { name: /Destination/i }),
    ).toBeVisible();
  });

  test('Every blocked gate names its reason on the row and on the button, with a fix link that opens the right step.', async ({
    page,
  }) => {
    const office = await openStorage(page);
    test.fail(
      true,
      'gap: there is no gate checklist and no primary button that states the first blocker - the button is just the next action label',
    );
    await expect(
      office.getByRole('button', { name: /blocked/i }),
    ).toBeVisible();
  });

  test('The pre-run net is labelled `estimate`, and the settlement ticket replaces it with settled figures and the difference.', async ({
    page,
  }) => {
    const office = await openStorage(page);
    test.fail(
      true,
      'gap: no pre-run net estimate or settlement comparison exists on the desk',
    );
    await expect(office.getByText(/pre-run net/i)).toBeVisible();
  });

  test('The planner is axe clean, keyboard-complete (Enter advances, Escape leaves), and overflow-free at 360 px.', async ({
    page,
  }) => {
    await openStorage(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no haul planner to open, step through or leave with Escape',
    );
    await axeClean(page, { dialog: true });
    await expect(
      page.getByRole('region', { name: /Haul run planner/i }),
    ).toBeVisible();
  });

  test('A test names the behaviour: an unlicensed out-of-radius run is blocked, and a rejected haul rolls back the load and fuel.', async ({
    page,
  }) => {
    const office = await openStorage(page);
    test.fail(
      true,
      'gap: no haul run can be planned, so the radius block and the rollback of load and fuel cannot be observed',
    );
    await expect(office.getByText(/outside the exemption radius/i)).toBeVisible();
  });
});
