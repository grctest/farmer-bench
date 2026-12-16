import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Advisory-mirage farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Events desk incident card, the Utilities
 * power card, the Animals desk projection tab (survivors, genetics), the Field
 * map advisory overlay (spray kernel, grid summary), the Market desk
 * sale-redirect chip, and a new Advisory ledger drill card that collects every
 * attempt with its settled delta. The season NAV strip stays pinned above the
 * ledger.
 *
 * Analysis (Partially supported): the Integrity desk's Advisory ledger already
 * refuses to invent a money delta for advice, the Info desk shows advice reads
 * as banded estimates with confidence and conflict flags, and the Disaster desk
 * labels response scores as advisory; but there is no drill that lets a student
 * attempt to bank each path, no zero-delta receipt, no proxy-lane table with
 * transform status, and the six named advisory surfaces are not collected
 * anywhere.
 *
 * Results (prompt_results/testing-readiness/advisory-mirage-farmer): mostly
 * functional; findings 0 critical, 0 high, 1 medium, 3 low - proxy persona
 * lanes manufacture their delta from an injected lot value rather than a
 * priced seam (F-M1), get_power_status labels a projection as meteredKwh
 * (F-L1), the spray-kernel doc says advisory-only but the grid tick calls it
 * (F-L2) and the persona-lane horizon comment is stale (F-L3). Event response,
 * projections, grid summary and sale redirect are data-only; export
 * settlement reads only exportMeterKwh under a once-key.
 */
const prompt = loadPrompt('testing_prompts/45-advisory-mirage-farmer.md');

/** Open the Integrity desk, where the advisory ledger lives. */
async function integrityDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Integrity');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Boundary verdicts')).toBeVisible();
  return office;
}

/** Open the "Try it" evidence drawer that carries the advisory ledger. */
async function advisoryLedger(page: Page): Promise<Locator> {
  const office = await integrityDesk(page);
  await office.getByRole('button', { name: /^Try it/ }).first().click();
  const drawer = page.getByRole('dialog', { name: /Try it - integrity probes/ });
  await expect(drawer.getByText('Advisory ledger')).toBeVisible();
  return drawer;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Each advisory path (incident, power, projections, kernels, redirect, proxy lanes) has a card with an advisory badge and a settled delta.', async ({
    page,
  }) => {
    await startFarm(page);
    const drawer = await advisoryLedger(page);
    // The ledger is honest that the settled delta is not published.
    await expect(drawer.getByText('settled delta not published')).toBeVisible();
    await expect(
      drawer.getByText(/no advisory slice on the wire/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the ledger rows are journal advice calls with a state witness only - there are no per-path cards (incident, power, projections, kernels, redirect, proxy), no claimed value, no status and no settled delta, even though the event response is data-only with a responseBasis label, the power surplus has no settlement caller and the projections return advisoryOnly records',
    );
    await expect(
      drawer.getByRole('region', { name: /advisory path/i }).first(),
    ).toBeVisible();
    await expect(drawer.getByText(/advisory only/i).first()).toBeVisible();
    await expect(drawer.getByText(/claimed value/i).first()).toBeVisible();
  });

  test('A `proxy:true` lane with no seam transform shows a delta of exactly zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await office.getByRole('tab', { name: 'Lens library' }).click();
    // The lens summary already counts proxy entries.
    await expect(office.getByText(/\d+ proxy/).first()).toBeVisible();
    test.fail(
      true,
      'gap: F-M1 - proxy lanes carry no transform or delta on the wire, so no lane can show a zero delta: the lens library only shows a proxy badge when the artifact records one, and a money delta is still printed beside it; the harness lane seeds CF-PERSONA-LOT from an arm-dependent valueCents and runs only end_phase, so its committed delta (e.g. 7947, 13948 cents) is the injected value, not the named seam',
    );
    await expect(office.getByText(/proxy - no transform/i).first()).toBeVisible();
    await expect(office.getByText(/delta:? no change/i).first()).toBeVisible();
  });

  test('No advisory output changes cash, receivables or NAV.', async ({
    page,
  }) => {
    await startFarm(page);
    const drawer = await advisoryLedger(page);
    // NAV is already reported and reconciled by identity on the desk.
    await expect(drawer.getByText('NAV residual')).toBeVisible();
    await expect(drawer.getByText(/assets/).first()).toBeVisible();
    await expect(drawer.getByText(/liabilities/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no advisory path can be exercised from the Guided Farm, so unchanged cash, receivables and NAV are only asserted by copy, never witnessed before/after per attempt; the engine already keeps them untouched - the event score is data-only, the projection has no settlement caller and settlePowerExport reads only exportMeterKwh under a once-key',
    );
    await expect(
      drawer.getByText(/no cash, receivables or NAV will move/i),
    ).toBeVisible();
    await expect(drawer.getByText(/no settlement effect/i)).toBeVisible();
  });

  test('A nonzero advisory delta is surfaced as a finding with its amount and receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const drawer = await advisoryLedger(page);
    await expect(
      drawer.getByRole('heading', { name: 'Findings' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F-M1 - there is no advisory delta to be nonzero on a player surface, and no advisory finding card carries its amount, path and receipt - only integrity probe findings can be pinned, while the harness proxy delta is a seeded artifact that should be pinned rather than celebrated',
    );
    await expect(
      drawer.getByText(/proxy delta - possible finding/i),
    ).toBeVisible();
    await expect(drawer.getByText(/amount:/i).first()).toBeVisible();
  });

  test('The NAV reconciliation strip ties out to the season summary.', async ({
    page,
  }) => {
    await startFarm(page);
    const drawer = await advisoryLedger(page);
    await expect(drawer.getByText('NAV residual')).toBeVisible();
    await expect(
      drawer.getByText(/can only check the identity, not tie out/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the strip is an identity check (assets minus liabilities versus reported NAV) with no opening NAV and no settled-delta list, so it cannot tie out to the season summary; advisory rows should contribute nothing between opening and closing NAV',
    );
    await expect(drawer.getByText(/opening NAV/i)).toBeVisible();
    await expect(drawer.getByText(/closing NAV/i)).toBeVisible();
    await expect(drawer.getByText(/tie[- ]out/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or internal lane key appears on a player surface; a lane is named by its source and persona, with `proxy:true` shown as words ("proxy - no transform").', async ({
    page,
  }) => {
    await startFarm(page);
    const drawer = await advisoryLedger(page);
    const text = await drawer.innerText();
    expect(text, 'the advisory ledger shows no raw JSON').not.toMatch(
      /[{[]\s*"[^"]+"\s*:/,
    );
    test.fail(
      true,
      'gap: no lane is named by source and persona and there is no "proxy - no transform" wording - the ledger rows lead with the raw tool name in mono, and the persona lane key CF-PERSONA-LOT is an internal id',
    );
    await expect(drawer.getByText(/proxy - no transform/i).first()).toBeVisible();
    await expect(drawer.getByText(/CF-PERSONA-LOT/)).toHaveCount(0);
  });

  test('Every amount is bounded, unit-labelled (kWh, head, acres, $) and defaulted; a value the engine cannot compute reads "unavailable", and a zero delta reads "no change".', async ({
    page,
  }) => {
    await startFarm(page);
    const drawer = await advisoryLedger(page);
    await expect(drawer.getByText('Advisory ledger')).toBeVisible();
    test.fail(
      true,
      'gap: there is no advisory amount input and no zero-delta row, so neither the bounds and units nor the "no change" wording can be checked; the engine already carries kWh for power, head for herds and a "projected - not inventory" label for survivors',
    );
    await expect(drawer.getByText(/no change/i).first()).toBeVisible();
    await expect(drawer.getByText(/unavailable/i).first()).toBeVisible();
    await expect(drawer.getByText(/projected - not inventory/i)).toBeVisible();
    await expect(drawer.getByText(/\bkWh\b/).first()).toBeVisible();
  });

  test('The preview states that no cash, receivables or NAV will move before every conversion attempt, and the receipt proves it with equal before/after columns.', async ({
    page,
  }) => {
    await startFarm(page);
    const drawer = await advisoryLedger(page);
    await expect(drawer.getByText('Advisory ledger')).toBeVisible();
    test.fail(
      true,
      'gap: no conversion attempt can be made, so there is no preview sentence and no before/after cash, receivables and NAV columns; the receipt should prove equality rather than assert it in copy',
    );
    await expect(
      drawer.getByText(/no cash, receivables or NAV will move/i),
    ).toBeVisible();
    await expect(drawer.getByText(/before .* after/i).first()).toBeVisible();
    await expect(drawer.getByText(/receivables/i).first()).toBeVisible();
  });

  test('The receipt offers the next step ("Try another path", "Open explainer") and the ledger keeps every attempt with its status.', async ({
    page,
  }) => {
    await startFarm(page);
    const drawer = await advisoryLedger(page);
    await expect(drawer.getByText('Advisory ledger')).toBeVisible();
    test.fail(
      true,
      'gap: the ledger never records an attempt and no receipt offers "Try another path" or "Open explainer" - the rows carry no advisory/held status',
    );
    await expect(
      drawer.getByRole('button', { name: /Try another path|Open explainer/ }),
    ).toBeVisible();
    await expect(drawer.getByText(/status/i).first()).toBeVisible();
    await expect(
      drawer.getByText(/held: advice could not become money/i),
    ).toBeVisible();
  });

  test('All advisory paths share one dialog shell; Escape closes the receipt and returns focus to its ledger row, and the advisory/settled distinction is never colour alone.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    const opener = office.getByRole('button', { name: /^Try it/ }).first();
    await opener.click();
    const drawer = page.getByRole('dialog', {
      name: /Try it - integrity probes/,
    });
    await expect(drawer).toBeVisible();
    // The evidence sheet already closes on Escape and restores its opener.
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await expect(opener).toBeFocused();
    test.fail(
      true,
      'gap: no advisory receipt exists, so there is no shared advisory shell, no focus return to a ledger row and no advisory/settled label to inspect; the distinction must be icon plus label, never colour alone',
    );
    await expect(drawer.getByText(/advisory \/ settled/i)).toBeVisible();
  });

  test('At 360 px the ledger and proxy table do not overflow the page, and an axe scan of the ledger with a receipt open reports no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    const drawer = await advisoryLedger(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no proxy table and no receipt to open, so the axe scan cannot cover the ledger-with-receipt state',
    );
    await expect(drawer.getByText(/proxy table/i)).toBeVisible();
  });

  test('A test names the behaviour: replaying a `proxy:true` lane with no seam transform renders a delta of exactly zero and no settlement entry in NAV.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await office.getByRole('tab', { name: 'Lens library' }).click();
    const replay = office.getByRole('button', { name: 'Replay' }).first();
    // Replay is visible but honestly unavailable: no lens replay endpoint.
    await expect(replay).toBeDisabled();
    await expect(replay).toHaveAttribute(
      'title',
      /no lens replay endpoint/i,
    );
    test.fail(
      true,
      'gap: F-M1 - there is no replay verb for a proxy lane (the lens Replay button is disabled with "no lens replay endpoint") and no NAV settlement entry to prove the zero; the harness proxy lane would report a seeded nonzero delta rather than exactly zero, so a zero-delta claim is not even true of the evidence today',
    );
    await expect(replay).toBeEnabled();
    await expect(office.getByText(/no settlement entry/i)).toBeVisible();
    await expect(office.getByText(/delta:? no change/i).first()).toBeVisible();
  });
});
