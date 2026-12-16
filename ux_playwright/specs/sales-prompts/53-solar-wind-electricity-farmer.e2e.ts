import type { APIRequestContext } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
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
 * Solar and wind electricity - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an "Energy" card when a field is converted;
 * a field action "Convert to energy"; a project card with payback; an annual
 * payment in the inbox; a decommission reserve line.
 *
 * Analysis (Partially supported): `convert_field_to_energy` builds a solar or
 * wind site with capital, contracted revenue, payback and a booked
 * decommission liability, and the Water desk already lists every site with
 * capital, annual revenue, liability and condition plus an export meter; but
 * there is no crop-versus-energy comparison, no payback meter or remaining
 * term, no guided settlement or decommission action, and no honest weather
 * note.
 *
 * Results (prompt_results/agent-sales-readiness-v2/53-solar-wind-electricity-farmer):
 * PASS WITH FINDINGS; findings 0 high, 1 medium, 2 low - annual energy settlement
 * has no due-day gate so full-season revenue can be collected on day 1
 * (FB-53-01), enterprise retirement is all-or-nothing with no per-site
 * divestiture (FB-53-02) and `navDeltaCentsPerAcre` is an advisory one-year
 * projection echoed as if it were NAV (FB-53-03); the flat-contract premise is
 * stale, settlement is weather-linked with a 40% contracted floor.
 */
const prompt = loadPrompt('sales-prompts/53-solar-wind-electricity-farmer.md');

interface EnergyDetails {
  readonly capitalCents?: number;
  readonly annualRevenueCents?: number;
  readonly paybackYears?: number;
  readonly decommissionLiabilityCents?: number;
  readonly navDeltaCents?: number;
}

interface FieldView {
  readonly id: string;
  readonly acres?: number;
  readonly cropStand?: unknown;
  readonly energyUse?: unknown;
}

async function spareField(
  request: APIRequestContext,
  sessionId: string,
): Promise<FieldView | undefined> {
  const detail = await sessionDetail(request, sessionId);
  const fields =
    (detail.context as unknown as { fields?: readonly FieldView[] })?.fields ??
    [];
  return fields.find(
    (field) => field.cropStand === undefined && field.energyUse === undefined,
  );
}

async function cashCents(
  request: APIRequestContext,
  sessionId: string,
): Promise<number> {
  const detail = await sessionDetail(request, sessionId);
  return detail.context?.finance?.cashCents ?? 0;
}

/** Convert one spare acre to solar through the API the dialog calls. */
async function convertOneAcre(
  request: APIRequestContext,
  sessionId: string,
): Promise<{
  readonly ok: boolean;
  readonly code: string;
  readonly details: EnergyDetails;
  readonly cashBefore: number;
  readonly cashAfter: number;
}> {
  const field = await spareField(request, sessionId);
  expect(field, 'a spare field is available').toBeDefined();
  const cashBefore = await cashCents(request, sessionId);
  const result = await submitTurn(request, sessionId, [
    {
      name: 'convert_field_to_energy',
      args: { technology: 'solar', fieldId: field?.id ?? '', acres: 1 },
    },
  ]);
  return {
    ok: result.ok,
    code: result.code,
    details: (result.results[0]?.details ?? {}) as EnergyDetails,
    cashBefore,
    cashAfter: await cashCents(request, sessionId),
  };
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can compare crop income and energy income before converting a field.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'energy');
    // The conversion form is real, but it carries no comparison row.
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(action.getByText(/crop(ping)? (this field )?earned/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the conversion form shows no "cropping this field earned $X" row and no energy payment beside it - action-summary has no convert_field_to_energy case, so the diversification trade is invisible',
    );
    await expect(action.getByText(/crop(ping)? (this field )?earned/i)).toBeVisible();
  });

  test('Conversion shows capital, annual payment, payback and decommission liability before confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'energy');
    // The technology choice is raw enum text; the Review is a dry-run
    // envelope with none of the four money facts.
    await expect(action.locator('select').first()).toBeVisible();
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(action.getByText(/capital/i)).toHaveCount(0);
    await expect(action.getByText(/payback/i)).toHaveCount(0);
    // Engine authority (results stage 3): a conversion books capital, an
    // annual payment, a payback and a 10% decommission liability, and pays
    // the capital in cash.
    const request = page.request;
    const { sessionId } = await createSession(request, { seed: '1' });
    try {
      const converted = await convertOneAcre(request, sessionId);
      expect(converted.ok, `the conversion succeeds: ${converted.code}`).toBe(
        true,
      );
      const details = converted.details;
      expect(details.capitalCents ?? 0).toBeGreaterThan(0);
      expect(details.annualRevenueCents ?? 0).toBeGreaterThan(0);
      expect(
        details.paybackYears,
        'payback is capital divided by the annual payment',
      ).toBeCloseTo(
        (details.capitalCents ?? 0) / (details.annualRevenueCents ?? 1),
        5,
      );
      expect(
        details.decommissionLiabilityCents,
        'the decommission liability is 10% of capital',
      ).toBe(Math.round((details.capitalCents ?? 0) * 0.1));
      expect(
        converted.cashBefore - converted.cashAfter,
        'the capital is paid in cash',
      ).toBe(details.capitalCents);
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: capital, annual payment, payback years and the decommission liability are computed by the engine but never previewed - the technology options carry no price and the review is a generic dry-run envelope',
    );
    await expect(action.getByText(/capital/i)).toBeVisible();
    await expect(action.getByText(/payback/i)).toBeVisible();
    await expect(action.getByText(/decommission/i)).toBeVisible();
  });

  test('Annual payments land in cash on the stated dates.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Energy & export')).toBeVisible();
    // No payment date is published anywhere; settlement is a generic tool.
    await expect(office.getByText(/next payment|payment due|paid on day/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: settle_energy_contracts is a generic specialist action with no inbox ticket, no next payment day and no stated date - a student cannot see when the annual payment lands',
    );
    await expect(office.getByText(/next payment|payment due/i)).toBeVisible();
  });

  test('Annual payments land in cash on the stated dates. - settlement due day', async ({
    page,
  }) => {
    await startFarm(page);
    const request = page.request;
    const { sessionId } = await createSession(request, { seed: '1' });
    try {
      const converted = await convertOneAcre(request, sessionId);
      expect(converted.ok, 'the conversion succeeds').toBe(true);
      const settled = await submitTurn(request, sessionId, [
        { name: 'settle_energy_contracts', args: {} },
      ]);
      expect(settled.ok, `day-1 settlement succeeds: ${settled.code}`).toBe(
        true,
      );
      expect(
        await cashCents(request, sessionId),
        'the annual payment lands in cash',
      ).toBeGreaterThan(converted.cashAfter);
      const again = await submitTurn(request, sessionId, [
        { name: 'settle_energy_contracts', args: {} },
      ]);
      expect(again.ok, 'the same site-year cannot settle twice').toBe(false);
      expect(again.code, 'the once key refuses a replay').toBe(
        'ALREADY_SETTLED',
      );
      test.fail(
        true,
        "gap: FB-53-01 (Medium) - settle_energy_contracts has no due-day gate: on day 1 it sums the whole season's solar/wind weather and pays it before that weather has occurred",
      );
      expect(settled.code, 'settlement is gated to its due day').toBe(
        'SETTLEMENT_NOT_DUE',
      );
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('The decommission liability is visible in net worth and is settled at end of life.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The liability is on the site card (or there is no site yet); there is
    // no end-of-life settlement path from the hub.
    await expect(
      office.getByText(/Decommission liability|No energy installations reported/).first(),
    ).toBeVisible();
    await expect(office.getByRole('button', { name: /retire|decommission/i })).toHaveCount(0);
    test.fail(
      true,
      'gap: the liability is displayed but has no "not yet due" reserve card and no end-of-life action - retire_enterprise is only a generic specialist form',
    );
    await expect(office.getByRole('button', { name: /retire|decommission/i })).toBeVisible();
  });

  test('The UI does not imply weather changes revenue when the contract is flat.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Nothing says the contract is flat; the weather strip never mentions sun
    // or wind, so the absence is silent rather than explained.
    await expect(office.getByText(/flat annual|weather is shown for planning/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: no copy says the contract pays a flat annual amount, and the weather strip shows hazards and work windows only - no sun/wind or planning-only note',
    );
    await expect(office.getByText(/flat annual|weather is shown for planning/i).first()).toBeVisible();
  });

  test('The project card tracks cumulative revenue against capital.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The site card has capital and annual revenue, but no cumulative total.
    await expect(
      office.getByText(/Capital|No energy installations reported/).first(),
    ).toBeVisible();
    await expect(office.getByText(/cumulative/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the site card shows capital and annual revenue as flat facts - there is no payback meter, no cumulative revenue and no remaining contract term',
    );
    await expect(office.getByText(/cumulative/i)).toBeVisible();
  });

  test('A failed build leaves the farm unchanged.', async ({ page }) => {
    await startFarm(page);
    const action = await openAction(page, 'energy');
    await action.getByRole('button', { name: 'Review' }).click();
    // The refusal is worded, but there is no unchanged-farm statement and no
    // failed-build card naming the field that blocked it.
    await expect(
      action.getByText(/That did not go through|That is done/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a refused conversion is a code with no card that says the farm is unchanged and no field-with-crop explanation tied to the picker',
    );
    await expect(action.getByText(/nothing changed|no change/i)).toBeVisible();
  });

  test('No field id, contract id, tool name or JSON appears on the energy hub, the conversion dialog or the payment ticket.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    // Site cards lead with the raw site id, then "on <fieldId>".
    test.fail(
      true,
      'gap: the energy hub prints the raw site id in mono and the field id beside it, and the conversion dialog targets fields by id - no named project card',
    );
    await noEngineIds(page);
  });

  test('Capital, annual payment, payback and decommission are dollar/kW-labelled, bounded by the catalog, and marked as estimates until settled.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // kW and dollars appear on the site card when one exists; estimates are
    // never marked.
    await expect(
      office.getByText(/kW|No energy installations reported/).first(),
    ).toBeVisible();
    await expect(office.getByText(/estimate/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the values are presented as facts with no "estimate" tag, and the technology options are bounded by nothing in the form - the catalog prices are not shown',
    );
    await expect(office.getByText(/estimate/i).first()).toBeVisible();
  });

  test('The conversion Review shows cash after and the lost crop income beside the energy income.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'energy');
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(action.getByText(/cash after/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the Review is a generic dry-run with no cash-after line and no lost crop income beside the energy income',
    );
    await expect(action.getByText(/cash after/i)).toBeVisible();
  });

  test('The build ends in an in-dialog receipt that reconciles capital, contract and liability, with "View project".', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'energy');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    await expect(action.getByText(/Receipt|That is done|That did not go through/)).toBeVisible();
    test.fail(
      true,
      'gap: the receipt keeps four cents lines at most and offers only the generic do-another - capital, contract and liability are not reconciled and there is no "View project"',
    );
    await expect(action.getByRole('button', { name: /view project/i })).toBeVisible();
  });

  test('The conversion flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'energy');
    await expect(action).toBeVisible();
    test.fail(
      true,
      'gap: the conversion is a generic form with no priced technology rows, comparison row or payback meter to keyboard through',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
