import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
  turnContext,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Weather spray stops and breaches - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the spray job card with the live gauge, the
 * stop dialog, the breach confirmation, the drift panel and the rainfast
 * countdown.
 *
 * Analysis (Partially supported): Partially supported - the engine checks
 * wind, drift, rainfast and buffer against the label, prices a breach at
 * completion and records it in compliance, and the pest desk publishes the
 * product label terms, but there is no live gauge, no stop dialog, no breach
 * price before the choice, no drift picture and no rainfast countdown in the
 * dashboard.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/weather-spray-stop-breaches-farmer):
 * stages 1-7 audited; findings 0 critical, 0 high, 4 medium, 2 low - stop
 * comparison, 3,000c breach pricing, geometric drift and rainfast gates are
 * wired, but stop weather is regime-blind (WSS-01), there is no post-spray
 * rainfast washoff (WSS-02), mid-job pause needs the opt-in strict policy
 * (WSS-03) and omitting a stop rule avoids breach pricing (WSS-04).
 */
const prompt = loadPrompt('environmental-prompts/53-weather-spray-stop-breaches-farmer.md');

/** Ask the stop-rule preview for a field through the API (read-only, phase *). */
async function sprayStop(
  page: Page,
  stopRule: { readonly windKphMax?: number; readonly rainRisk?: number },
): Promise<Record<string, unknown>> {
  const request = page.request;
  const { sessionId } = await createSession(request);
  try {
    const context = await turnContext(request, sessionId);
    const field = context.records?.find((record) => record.kind === 'field');
    expect(field, 'the farm starts with a field').toBeDefined();
    const result = await submitTurn(request, sessionId, [
      {
        name: 'get_spray_stop_status',
        args: { fieldId: field?.id, stopRule },
      },
    ]);
    expect(result.ok, `get_spray_stop_status answers: ${result.code}`).toBe(
      true,
    );
    return (result.results[0]?.details ?? {}) as Record<string, unknown>;
  } finally {
    await stopSession(request, sessionId);
  }
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The spray ticket shows stop rules, buffer, drift terms and rainfast interval.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: the label catalog is per product, not a per-job spray ticket - field, product, rate and window are spread across the generic spray_field form with no buffer or stop-rule summary (action-fields.ts:544-556)',
    );
    await expect(office.getByText(/stop rule/i).first()).toBeVisible();
    await expect(office.getByText(/buffer/i).first()).toBeVisible();
    await expect(office.getByText(/rainfast/i).first()).toBeVisible();
    await expect(office.getByText(/drift/i).first()).toBeVisible();
  });

  test('A wind or rain rule trip offers stop or a priced breach, never a silent continue.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Quick actions')).toBeVisible();
    // Engine authority (stage 2): the preview really compares the day's wind
    // and rain against a stop rule and returns named reasons.
    const stop = await sprayStop(page, { windKphMax: 0, rainRisk: 0 });
    const breach = (stop['breach'] ?? {}) as {
      breached?: boolean;
      reasons?: readonly string[];
    };
    expect(typeof breach.breached, 'the preview returns a breach verdict').toBe(
      'boolean',
    );
    expect(Array.isArray(breach.reasons), 'the verdict names its reasons').toBe(
      true,
    );
    test.fail(
      true,
      'gap: there is no stop dialog - the breach is detected and priced only when the work order completes (or paused under the opt-in strict policy), so the player never chooses stop or continue with a price in front of them (crop-operations.ts:1214-1280; WSS-03)',
    );
    await expect(
      office.getByRole('button', { name: /stop the job/i }),
    ).toBeVisible();
    await expect(office.getByText(/breach/i).first()).toBeVisible();
  });

  test('The breach receipt itemizes the penalty and the drift factor.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: no breach receipt exists - the 3,000c rebook debit (2 h x 1,500c) and the compliance penalty are split engine numbers that never appear before or after as one itemized receipt (crop-operations.ts:127,1238; compliance.ts:832; WSS-05)',
    );
    await expect(office.getByText(/drift factor/i)).toBeVisible();
    await expect(office.getByText(/penalty/i).first()).toBeVisible();
  });

  test('Rain inside the rainfast interval forces rework with its cost shown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: rainfast is a label magnitude with no countdown, rain probability or rework cost - the washout consequence is engine-side only, and rain after application never revokes efficacy or forces rework (application-constraints.ts:294-300; WSS-02)',
    );
    await expect(office.getByText(/rework/i).first()).toBeVisible();
    await expect(office.getByText(/rework cost/i)).toBeVisible();
  });

  test('Forecast uncertainty is shown on the gauge and window.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: there is no spray gauge or spray window, so neither can carry a forecast uncertainty band - the weather strip spray chip is today-only and names no rule (weather-strip.tsx:143-159); the stop check also reads regime-blind weather (WSS-01)',
    );
    await expect(office.getByText(/forecast band/i)).toBeVisible();
  });

  test('No raw field or product id appears; field, product and window are pickers and the reason note is bounded and optional.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    test.fail(
      true,
      'gap: no spray ticket form exists with field, product and window pickers or a bounded optional reason note - the label panel itself prints the raw product id',
    );
    await noEngineIds(page);
    await expect(
      page.getByText(/product picker|field picker/i),
    ).toBeVisible();
  });

  test('The breach price and drift factor appear in the stop dialog before Continue, and the receipt itemizes them.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: there is no stop dialog, so the breach price and drift factor are never shown before a Continue choice; the penalty is flat at 3,000c regardless of exceedance (WSS-05)',
    );
    await expect(
      office.getByRole('button', { name: /Continue.*\$/ }),
    ).toBeVisible();
    await expect(office.getByText(/drift factor/i)).toBeVisible();
  });

  test('STOP is the default and primary action; continuing requires an explicit acknowledgement.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: there is no stop dialog with STOP as the primary action and an acknowledgement before continuing',
    );
    await expect(office.getByRole('button', { name: /^STOP/ })).toBeVisible();
    await expect(office.getByText(/acknowledg/i).first()).toBeVisible();
  });

  test("The gauge carries the measured value with units and the forecast band's time, and nothing is colour-only.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Quick actions')).toBeVisible();
    // The preview does expose the work-window verdict and a formatted rule.
    const stop = await sprayStop(page, { windKphMax: 20, rainRisk: 30 });
    expect(
      (stop['workWindow'] as { spray?: { status?: unknown } } | undefined)?.spray
        ?.status,
      'the spray work window has a status',
    ).toBeDefined();
    expect(
      String(stop['stopRule'] ?? '').length,
      'the stop rule is formatted for a human',
    ).toBeGreaterThan(0);
    test.fail(
      true,
      'gap: there is no live spray gauge with a measured wind value, units and the forecast band time - and the label panel prints only magnitudes, no state words',
    );
    await expect(office.getByText(/measured at the field/i)).toBeVisible();
    await expect(office.getByText(/km\/h/).first()).toBeVisible();
    await expect(
      office.getByText(/band.*(as of|updated|issued)|(as of|updated|issued).*band/i),
    ).toBeVisible();
  });

  test('A test names the stop-not-failure copy and asserts the job is held, not failed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: no mid-job stop exists and a stopped job is not modelled as held - there is no job state, remaining area, next window or resume verb (the pause exists only under the opt-in strict policy, WSS-03)',
    );
    await expect(office.getByText(/job is held/i)).toBeVisible();
    await expect(office.getByText(/next window/i)).toBeVisible();
    await expect(office.getByText(/held at \d+%/i)).toBeVisible();
  });
});
