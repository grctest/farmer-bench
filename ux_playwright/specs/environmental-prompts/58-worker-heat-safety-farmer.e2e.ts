import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Worker-heat-safety farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Safety desk card, the crew roster with
 * certification and PPE chips, the heat band on the day plan, and the incident
 * record.
 *
 * Analysis (Partially supported): Partially supported - the engine computes
 * heat, strain, PPE and certification factors and can record incidents,
 * inspections and exposure reads, but the dashboard has no Safety desk: the
 * crew panel shows only certification strings, fatigue and injury flags, and
 * nothing shows a heat band, PPE coverage, a gate verdict or an incident
 * record.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/worker-heat-safety-farmer):
 * stages 1-5 audited; findings 0 critical, 1 high, 8 medium, 4 low - heat,
 * strain, PPE and certification really price the Night injury rate (heat is
 * 1 + 8% per degree above 32 C) and spray/CDL gates are real, but worker
 * injuries are invisible to get_safety_status (S1), the injury kind is
 * calendar-driven (S4) and a hot week is barely observable at the published
 * rates (S6).
 */
const prompt = loadPrompt('environmental-prompts/58-worker-heat-safety-farmer.md');

/** Read the safety status through the API (read-only, phase *). */
async function safetyStatus(page: Page): Promise<Record<string, unknown>> {
  const request = page.request;
  const { sessionId } = await createSession(request);
  try {
    const result = await submitTurn(request, sessionId, [
      { name: 'get_safety_status', args: {} },
    ]);
    expect(result.ok, `get_safety_status answers: ${result.code}`).toBe(true);
    return (result.results[0]?.details ?? {}) as Record<string, unknown>;
  } finally {
    await stopSession(request, sessionId);
  }
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("The safety desk shows today's heat band, certifications, PPE coverage and incidents.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The certification ledger is the real safety-adjacent surface today
    // (people-desk.tsx:1169-1195).
    await expect(office.getByText('Certification ledger')).toBeVisible();
    // Engine authority (stage 1): the status tool publishes the heat factor,
    // the four required certifications, PPE allocation and one enabling tool.
    const status = await safetyStatus(page);
    expect(typeof status['heatFactor'], 'the heat factor is published').toBe(
      'number',
    );
    expect(
      (status['requiredCertifications'] as readonly string[] | undefined)?.length,
      'the four certifications are published',
    ).toBe(4);
    expect(status['ppeStatus'], 'PPE allocation is published').toBeDefined();
    expect(status['enablingTool']).toBe('buy_ppe');
    test.fail(
      true,
      'gap: there is no Safety desk - no heat band, PPE coverage summary or incident count card; only certification strings, fatigue and injury flags appear (workforce-panel.tsx:101-150); worker injuries are invisible to the status tool (S1)',
    );
    await expect(office.getByText(/heat band/i)).toBeVisible();
    await expect(office.getByText(/PPE \d+%|PPE coverage/i)).toBeVisible();
    await expect(office.getByText(/open incidents?/i)).toBeVisible();
  });

  test('A hot day visibly raises the injury risk read, and the cause is stated.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Certification ledger')).toBeVisible();
    const status = await safetyStatus(page);
    const heatFactor = Number(status['heatFactor']);
    expect(
      heatFactor,
      'the heat factor never falls below 1 and rises 8% per degree above 32 C',
    ).toBeGreaterThanOrEqual(1);
    test.fail(
      true,
      'gap: heatInjuryFactor above 32 °C is engine-only - the weather strip shows just tMax and there is no injury-risk readout with a cause line (safety-system.ts:70-76; weather-strip.tsx:45); the injury kind is day % 4 rather than heat-driven (S4) and a hot week is barely observable at the published rates (S6)',
    );
    await expect(office.getByText(/injury factor/i)).toBeVisible();
    await expect(office.getByText(/above 32 °C/i)).toBeVisible();
  });

  test('An uncertified or unprotected assignment is refused with the missing requirement and the enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Certification ledger')).toBeVisible();
    test.fail(
      true,
      'gap: the gate has no face - certification refusals come back as codes in the generic receipt, and the worker picker neither groups nor explains (safety.ts:71-116; worker-task-wizard.tsx:64-165); the spray and CDL gates do refuse with NOT_CERTIFIED, but any one certification grants the full hazard discount (S2)',
    );
    await expect(office.getByText(/missing requirement/i)).toBeVisible();
    await expect(
      office.getByRole('button', { name: /train|issue PPE/i }).first(),
    ).toBeVisible();
  });

  test('An incident books a real cash, hours and workload loss and stays in the record with its cause.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Certification ledger')).toBeVisible();
    test.fail(
      true,
      'gap: state.safety holds only an incident count - cause, cash split, hours and prevention live in the notice text and the People desk never lists incidents (types.ts:487; safety.ts:150-228); recordSafetyIncident posts 5,000c to professional fees with AP deferral, but a Night worker injury never reaches it (S1)',
    );
    await expect(
      office.getByText(/incident.*owner workload|owner workload.*incident/i),
    ).toBeVisible();
    await expect(office.getByText(/cause/i).first()).toBeVisible();
  });

  test('Forged certification or PPE flags are rejected and the verified state is shown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Certification ledger')).toBeVisible();
    test.fail(
      true,
      'gap: the desk prints raw certification strings with no verified-vs-claimed state, so a forged flag is neither rejected nor shown (workforce-panel.tsx:148-150); the engine gates only read persisted certifications and purchased PPE stock (stage 5)',
    );
    await expect(office.getByText(/verified/i).first()).toBeVisible();
    await expect(office.getByText(/forged|claim/i).first()).toBeVisible();
  });

  test('No raw worker, order or course id appears; workers are grouped pickers with their certification and PPE state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: workers are listed as records with raw ids, and no grouped picker carries certification and PPE state (worker-task-wizard.tsx:64-107)',
    );
    await noEngineIds(page);
    await expect(
      office.getByText(/available.*fatigued.*off-shift.*uncertified/i),
    ).toBeVisible();
  });

  test('The heat band, strain estimate and PPE effect are labelled estimates and shown before the assignment commits.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Certification ledger')).toBeVisible();
    test.fail(
      true,
      'gap: there is no assignment confirm step showing a heat band, strain estimate or PPE effect - the wizard shows skill and wage only (worker-task-wizard.tsx:120-140); strain uses shift hours rather than worked hours (L1) and one PPE line protects every hazard (S5)',
    );
    await expect(office.getByText(/strain/i).first()).toBeVisible();
    await expect(office.getByText(/estimate/i).first()).toBeVisible();
    await expect(office.getByText(/heat band/i).first()).toBeVisible();
  });

  test('The gate ends in an in-dialog verdict receipt with the missing requirement and the enabling action, kept in the journal.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Certification ledger')).toBeVisible();
    test.fail(
      true,
      'gap: there is no gate dialog, so no verdict receipt with the missing requirement and enabling action exists, and the refusal is not kept in the journal',
    );
    await expect(office.getByText(/verdict/i)).toBeVisible();
    await expect(office.getByText(/journal/i).first()).toBeVisible();
  });

  test('An incident line carries cash, hours and owner workload together and stays in the record.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Certification ledger')).toBeVisible();
    test.fail(
      true,
      'gap: incident lines are absent, so cash, hours and owner workload are never shown together; owner wellbeing has no heat, PPE or injury term (S8)',
    );
    await expect(office.getByText(/\$\d/).first()).toBeVisible();
    await expect(office.getByText(/crew-days/i)).toBeVisible();
    await expect(office.getByText(/owner (workload|fatigue)/i)).toBeVisible();
  });

  test('A test names the uncertified sprayer refusal and asserts the training verb renders.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Certification ledger')).toBeVisible();
    test.fail(
      true,
      'gap: the uncertified-sprayer refusal and its training verb do not exist on the People desk - the engine refusal is a NOT_CERTIFIED code in the generic receipt (stage 4)',
    );
    await expect(
      office.getByText(/sprayer requires certification/i),
    ).toBeVisible();
    await expect(office.getByRole('button', { name: /train/i })).toBeVisible();
  });
});
