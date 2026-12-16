import type { APIRequestContext } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
} from '../../support/probes.ts';

/**
 * Net metering and grid power - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Utilities" card with power status and the
 * month's electricity cost; an outage alert in the journal; the electricity
 * line in the expense breakdown; a "Can I sell power?" help card.
 *
 * Analysis (Partially supported): the power seam is already an honest card
 * (grid up or down, outage days, generator fuel and reserve, transfer switch,
 * paused automation) and the core actually has a net-metered export meter
 * settled by `sell_power_export`, so the prompt's "no export path" premise is
 * out of date; what is missing is a player-facing Utilities surface with an
 * electricity bill, usage by activity, an outage cost trail, and curated
 * refuel/report verbs.
 *
 * Results (prompt_results/agent-sales-readiness-v2/54-net-metering-farmer):
 * works with findings; findings 0 high, 3 medium, 3 low - the electricity
 * catalog row is stranded buy-only with no supplier or consumer (F1), export
 * needs a converted energy site (F2), manual irrigation ignores a power outage
 * (F6), caller price/kWh keys are ignored rather than refused (F3),
 * `creditStandalonePowerSurplus` has no caller (F4) and annual energy
 * settlement has no day gate (F5); net metering itself is implemented.
 */
const prompt = loadPrompt('sales-prompts/54-net-metering-farmer.md');

interface EnergyDetails {
  readonly capitalCents?: number;
  readonly annualRevenueCents?: number;
}

interface ExportDetails {
  readonly exportKwh?: number;
  readonly tariffCentsPerKwh?: number;
  readonly creditCents?: number;
}

interface FieldView {
  readonly id: string;
  readonly cropStand?: unknown;
  readonly energyUse?: unknown;
}

async function cashCents(
  request: APIRequestContext,
  sessionId: string,
): Promise<number> {
  const detail = await sessionDetail(request, sessionId);
  return detail.context?.finance?.cashCents ?? 0;
}

/** Convert one spare acre to solar, then settle the energy contracts once. */
async function convertAndSettle(
  request: APIRequestContext,
  sessionId: string,
): Promise<void> {
  const detail = await sessionDetail(request, sessionId);
  const fields =
    (detail.context as unknown as { fields?: readonly FieldView[] })?.fields ??
    [];
  const field = fields.find(
    (candidate) =>
      candidate.cropStand === undefined && candidate.energyUse === undefined,
  );
  expect(field, 'a spare field is available').toBeDefined();
  const converted = await submitTurn(request, sessionId, [
    {
      name: 'convert_field_to_energy',
      args: { technology: 'solar', fieldId: field?.id ?? '', acres: 1 },
    },
  ]);
  expect(converted.ok, `the conversion succeeds: ${converted.code}`).toBe(
    true,
  );
  const details = (converted.results[0]?.details ?? {}) as EnergyDetails;
  expect(details.capitalCents ?? 0).toBeGreaterThan(0);
  expect(details.annualRevenueCents ?? 0).toBeGreaterThan(0);
  const settled = await submitTurn(request, sessionId, [
    { name: 'settle_energy_contracts', args: {} },
  ]);
  expect(settled.ok, `the energy settles: ${settled.code}`).toBe(true);
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can see the power state, the cost and what an outage stops.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The power state and what it stops are published.
    await expect(office.getByText('Power & backup')).toBeVisible();
    await expect(office.getByText(/Grid up|Grid DOWN/)).toBeVisible();
    await expect(office.getByText('Automation paused by power')).toBeVisible();
    // The cost is not: no draw, no monthly bill, no outage cost.
    await expect(office.getByText(/electricity bill|monthly cost/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the power panel shows grid state, outage days and reserve, but no draw in kW, no monthly electricity cost and no outage cost trail',
    );
    await expect(office.getByText(/electricity bill|monthly cost/i)).toBeVisible();
  });

  test('Reporting an outage and starting a generator both have visible consequences and costs.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The generator reserve and its estimate label are shown.
    await expect(office.getByText('Reserve at this load')).toBeVisible();
    await expect(
      office.getByRole('progressbar', { name: 'Backup reserve' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: refuel_generator and report_grid_outage are generic specialist forms with no daily cost preview, no cash after and no disabled reason for an empty tank - the consequence is only visible after the call',
    );
    await expect(office.getByText(/daily cost/i)).toBeVisible();
    await expect(office.getByText(/cash after/i)).toBeVisible();
  });

  test('Electricity is presented as a cost with a real bill, never as an income.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // There is no bill panel at all - only generator fuel figures.
    await expect(office.getByText(/kWh used|fixed fee/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: no electricity bill exists - the utilities ledger account and the electricity input product are never aggregated into kWh, rate, fixed fee and total, and nothing attributes cost to irrigation, processing or household',
    );
    await expect(office.getByText(/kWh used/i)).toBeVisible();
  });

  test('The absence of a grid-export path is explained in plain language with alternatives.', async ({
    page,
  }) => {
    // The premise is superseded: the core does have net-metered export, so
    // the honest surface is the export meter, not an absence explainer.
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Export meter' }),
    ).toBeVisible();
    await expect(office.getByText(/cash-out step/)).toBeVisible();
    await expect(
      office.getByText(/Metered export|Not published - the market desk slice/).first(),
    ).toBeVisible();
  });

  test('No UI element implies the farm can sell power when it cannot.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The meter never promises automatic payment: the credit is a step the
    // player settles, and grid-down is refused in words.
    await expect(office.getByText(/cash-out step/)).toBeVisible();
    await expect(
      office.getByText(/Settle export|No export settlement action is available/).first(),
    ).toBeVisible();
    await expect(office.getByText(/Tariff|Not published/).first()).toBeVisible();
    // Engine authority (results stage 6): export is metered, then cashed out
    // once at the engine tariff - never paid automatically.
    const request = page.request;
    const { sessionId } = await createSession(request, { seed: '1' });
    try {
      await convertAndSettle(request, sessionId);
      const cashBefore = await cashCents(request, sessionId);
      const exportCall = await submitTurn(request, sessionId, [
        { name: 'sell_power_export', args: {} },
      ]);
      expect(exportCall.ok, `the export settles: ${exportCall.code}`).toBe(
        true,
      );
      const details = (exportCall.results[0]?.details ?? {}) as ExportDetails;
      expect(details.exportKwh ?? 0).toBeGreaterThan(0);
      expect(
        details.creditCents,
        'the credit is metered kWh at the engine tariff',
      ).toBe(
        Math.round((details.exportKwh ?? 0) * (details.tariffCentsPerKwh ?? 0)),
      );
      expect(
        (await cashCents(request, sessionId)) - cashBefore,
        'cash rises by exactly the export credit',
      ).toBe(details.creditCents);
      const replay = await submitTurn(request, sessionId, [
        { name: 'sell_power_export', args: {} },
      ]);
      expect(replay.ok, 'the same meter credit cannot settle twice').toBe(
        false,
      );
      expect(replay.code, 'the emptied meter has nothing to settle').toMatch(
        /NO_POWER_EXPORT|ALREADY_SETTLED/,
      );
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('The no-export state is reached from a help card, never a disabled mystery button, and axe reports nothing serious on it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The export meter is the help surface, and it is not a dead button.
    await expect(office.getByRole('heading', { name: 'Export meter' })).toBeVisible();
    await expect(
      office.getByRole('button', { name: /can i sell power/i }),
    ).toHaveCount(0);
    test.fail(
      true,
      'gap: there is no "Can I sell power?" help card on a Utilities surface - the export meter is buried in the Water desk and the power card never links to it',
    );
    await expect(
      office.getByRole('button', { name: /can i sell power/i }),
    ).toBeVisible();
    await axeClean(page, { dialog: true });
  });

  test('The usage panel attributes cost to activities.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Automation load is one aggregate kW figure, not per-activity cost.
    await expect(office.getByText('Automation load')).toBeVisible();
    await expect(office.getByText(/irrigation .*kWh|processing .*kWh/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the panel publishes one aggregate automation load; nothing maps power cost to irrigation, processing or household, and no usage table by activity exists',
    );
    await expect(office.getByText(/irrigation .*kWh|processing .*kWh/i).first()).toBeVisible();
  });

  test('An outage leaves a clear trail of what was offline and for how long.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // What is paused is listed; the start day and the running cost are not.
    await expect(office.getByText('Automation paused by power')).toBeVisible();
    await expect(office.getByText(/out since day|cost so far/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: paused automation and days remaining are shown, but the outage start day, the running cost and the final cost are never kept after the card clears',
    );
    await expect(office.getByText(/out since day|cost so far/i)).toBeVisible();
  });

  test('No outage id, asset id, tool name or JSON appears on the Utilities card, the outage sheet or the explainer; the asset is chosen from a picker.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    // Paused automation badges print the raw asset id in mono.
    test.fail(
      true,
      'gap: the power asset table and the paused-automation badges lead with raw asset ids in mono, and no named generator picker exists',
    );
    await noEngineIds(page);
  });

  test('The kWh field is bounded, unit-labelled and shows the cost live; the bill\'s rate, fee and total are labelled engine figures.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // No kWh purchase field and no bill exist; the export meter is kWh-labelled.
    await expect(office.getByText(/kWh/).first()).toBeVisible();
    await expect(office.getByLabel(/kwh/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: there is no bounded kWh field and no bill whose rate, fixed fee and total are labelled engine figures; only the export meter carries kWh',
    );
    await expect(office.getByLabel(/kwh/i)).toBeVisible();
  });

  test('The generator start shows daily cost, offline activities and cash after before it is confirmed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Offline activities are visible; daily cost and cash after are not.
    await expect(office.getByText('Automation paused by power')).toBeVisible();
    await expect(office.getByText(/daily cost/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the pre-commit block is missing - no generator daily fuel cost and no cash after are shown before starting it',
    );
    await expect(office.getByText(/daily cost/i)).toBeVisible();
  });

  test('The generator start ends in an in-dialog receipt with the fuel line and "View utilities".', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // There is no generator-start flow to end in a receipt.
    await expect(
      office.getByRole('button', { name: /view utilities/i }),
    ).toHaveCount(0);
    test.fail(
      true,
      'gap: no generator-start flow exists with an in-dialog receipt - the specialist refuel form ends on the generic receipt, with no fuel line and no "View utilities"',
    );
    await expect(
      office.getByRole('button', { name: /view utilities/i }),
    ).toBeVisible();
  });

  test('The utilities flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
