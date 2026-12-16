import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { noEngineIds } from '../../../support/probes.ts';

/**
 * Qualification-daylight-gate farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Crew board - worker cards with skill
 * badges, authority, a fatigue meter and "available until dusk" - and the
 * Assign dialog, where eligible workers are bright and ineligible ones are
 * dimmed with a reason. The order card shows "waiting for a qualified
 * operator".
 *
 * Analysis (Partially supported): the engine enforces qualification, fatigue
 * and shift gates and the dashboard surfaces per-worker readiness (fatigue
 * band, certificates, qualified operations, blocked capabilities) plus
 * per-order flags, but there is no daylight window on a worker card, no
 * grouped eligible/ineligible assign picker with reasons, no rest verb on the
 * card and no next-up explanation.
 *
 * Results (prompt_results/agent-extra-readiness/operations/qualification-daylight-gate-farmer):
 * the gates are live and enforced on both booking and dispatch -
 * operatorQualifiedForOperation checks fatigue, shift caps, skill, specialty
 * and certifications, daylight is enforced at the phase level through
 * phaseCapacity.fieldHours, and selectNextQueuedOrder advances without
 * skipping eligible orders; findings 4 low - docs claim owner injury gates the
 * source lacks (F1), the owner wellbeing gate differs between dispatch and
 * activation (F2), daylight is a boolean per order (F3) and a phase-length
 * prefilter can exclude short shifts (F4).
 */
const prompt = loadPrompt('extra-prompts/operations/14-qualification-daylight-gate-farmer.md');

/** Open the People desk and return the office dialog. */
async function peopleDesk(page: import('@playwright/test').Page) {
  await startFarm(page);
  await openOffice(page, 'People');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Guided task')).toBeVisible();
  return office;
}

/** Open the guided task wizard (the operator picker under test). */
async function assignWizard(page: import('@playwright/test').Page): Promise<void> {
  const office = await peopleDesk(page);
  await office.getByRole('button', { name: 'Guided task' }).click();
  await expect(page.getByText('Assign a task')).toBeVisible();
  await expect(page.getByText('Guided setup')).toBeVisible();
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('An unqualified or over-fatigued operator cannot bind an order.', async ({
    page,
  }) => {
    const office = await peopleDesk(page);
    // Readiness is published per worker: the fatigue band is on the card.
    await expect(office.getByText(/Fatigue \d+\/100/).first()).toBeVisible();
    test.fail(
      true,
      'gap: worker rows show a numeric skill and fatigue but no eligibility gate, and the assign wizard does not group or refuse an unqualified or exhausted operator. The engine gate is enforced on booking and dispatch, but F2 (Low) lets dispatch bind an owner that activate_work_order would refuse (fatigue >= 90 versus ownerWellbeingScore < 30)',
    );
    await expect(page.getByText(/needs .*certificate|too tired/i).first()).toBeVisible();
  });

  test('Only operators inside daylight hours are considered.', async ({
    page,
  }) => {
    const office = await peopleDesk(page);
    await expect(office.getByRole('article', { name: /crew card/ }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no daylight window ("available until dusk", "06:10 - 19:40") is shown on the worker cards or in the assignment picker; only an order-level daylight flag exists. Daylight is enforced at the phase level through phaseCapacity.fieldHours, but F3 (Low) shows it as one boolean per order with no remaining hours, and F4 (Low) can exclude a short-shift hand from a whole phase',
    );
    await expect(page.getByText(/available until|daylight/i).first()).toBeVisible();
  });

  test('The next eligible queued order is selected, and skipped orders show why they wait.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('tab', { name: /^Crew/ }).click();
    await expect(page.getByText(/^Work orders/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the queue lists orders by priority but has no next-up indicator or per-order waiting reason for a skipped order; the engine selection itself is verified - selectNextQueuedOrder advances without skipping an eligible order (stage 5)',
    );
    await expect(page.getByText(/next up|waiting for/i).first()).toBeVisible();
  });

  test("The bound operator's qualification, fatigue and daylight window are inspectable.", async ({
    page,
  }) => {
    const office = await peopleDesk(page);
    await expect(office.getByText(/Fatigue \d+\/100/).first()).toBeVisible();
    test.fail(
      true,
      'gap: a bound order names no operator and the worker card publishes no daylight window or binding receipt',
    );
    await expect(page.getByText(/bound operator|operator:/i).first()).toBeVisible();
  });

  test('An order with no eligible operator stays queued with a named reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('tab', { name: /^Crew/ }).click();
    await expect(page.getByText(/^Work orders/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the queue shows no "waiting for a qualified operator" reason per order; only a generic priority and due day are printed',
    );
    await expect(page.getByText(/waiting for a qualified operator/i).first()).toBeVisible();
  });

  test('No raw worker id, skill code or JSON appears on a player surface; workers read by name and skills by their plain names.', async ({
    page,
  }) => {
    const office = await peopleDesk(page);
    test.fail(
      true,
      'gap: the worker card prints the raw worker id in monospace under the name (people-desk.tsx:326-327), and skills are a decimal number rather than plain skill names',
    );
    const monospace = await office
      .locator('.font-mono')
      .evaluateAll((nodes) =>
        nodes.map((node) => (node.textContent ?? '').trim()).filter(Boolean),
      );
    expect(monospace, 'no raw engine id on the card face').toEqual([]);
    await noEngineIds(page);
  });

  test('Every gate reason is visible text (skill, authority, fatigue, daylight) and the default operator is never a disabled one.', async ({
    page,
  }) => {
    await assignWizard(page);
    // The wizard shows the worker chooser and its honesty chips, but no gate
    // list.
    await expect(page.getByText('Nothing is committed here')).toBeVisible();
    test.fail(
      true,
      'gap: the operator picker is a flat list defaulting to workers[0] (worker-task-wizard.tsx:49) with no eligible/ineligible groups and no reason per worker',
    );
    await expect(page.getByText(/too tired|off shift|needs .*certificate/i).first()).toBeVisible();
  });

  test('The preview shows hours, fatigue after and daylight left before confirm, and the receipt repeats them after.', async ({
    page,
  }) => {
    await assignWizard(page);
    // The wizard's three bounded steps are stated before anything is entered.
    await expect(page.getByText('3 steps')).toBeVisible();
    test.fail(
      true,
      'gap: the preview carries hours and a wage estimate but no fatigue after and no daylight left, and no binding receipt repeats them',
    );
    await expect(page.getByText(/fatigue after|daylight left/i).first()).toBeVisible();
  });

  test('A test names the gate: an exhausted or unqualified operator cannot bind, and the next eligible queued order is the one that binds.', async ({
    page,
  }) => {
    await peopleDesk(page);
    test.fail(
      true,
      'gap: there is no binding gate surface to observe, so neither the refusal nor the next-eligible selection can be read',
    );
    await expect(page.getByText(/next eligible/i).first()).toBeVisible();
  });
});
