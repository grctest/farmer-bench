import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Welfare-premium farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Herd card and a Welfare Desk screen with
 * Score, Care, Housing, Husbandry, Transport, Premium and History tabs; a
 * welfare band meter on the herd tile; suggestion cards ("Herd is 10 days
 * since foot trim - gangrene risk"); journal lines and inbox results.
 *
 * Analysis (Partially supported): the herd board already shows each herd's
 * welfare band, score, premium multiplier, component scores and issues, the
 * certification desk shows the welfare program with premium, fee, audit chance
 * and processor outlets, and the herd page carries care-due chips, stocking
 * density, paddock rest and a sale gate; but there is no Welfare Desk, no care
 * ledger with intervals and coverage, no outlet-level premium comparison, no
 * transport planner and no season reconciliation.
 *
 * Results (prompt_results/agent-readiness-v6/welfare-premium-farmer): partially
 * functional; findings 4 medium, 2 low - a herd below the buyer minimum still
 * sells at 0.9-1.0 on direct and auction outlets (WP-04), the auction records
 * no transport welfare violation (WP-05), caller-declared transport condition
 * and hours price the sale (WP-06), and manual calving bypasses the Night
 * gestation authority (WP-07).
 */
const prompt = loadPrompt('scenario-prompts/50-welfare-premium-farmer.md');

/** The farm office with the Animals desk open. */
async function animalsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** The farm office with the Certification desk open. */
async function certificationDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Certification');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Welfare certification')).toBeVisible();
  return office;
}

/** Open the first herd's page and switch it to one tab. */
async function herdPage(page: Page, tab?: string): Promise<Locator> {
  const office = await animalsDesk(page);
  await office
    .getByRole('button', { name: /Open herd page for/ })
    .first()
    .click();
  await expect(office.getByText('Herd page').first()).toBeVisible();
  if (tab !== undefined) {
    await office.getByRole('tab', { name: tab, exact: true }).click();
  }
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The welfare band shows its contributing factors and trend.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    // The herd tile publishes the band, score and premium multiplier...
    const card = office.getByRole('group', { name: /^Herd / }).first();
    await expect(card).toBeVisible();
    await expect(
      card.getByText(/Welfare (excellent|good|acceptable|poor|cruel)/).first(),
    ).toBeVisible();
    await expect(card.getByText(/Welfare parts:/)).toBeVisible();
    // ...but there is no trend: the components are shown once with no
    // history. The report: "No band trend. The component values are shown
    // once with no history, so a student cannot tell whether care is
    // improving the band."
    test.fail(
      true,
      'gap: no band trend - the component values are shown once with no history, so whether care is improving the band cannot be read; WP-08 (Low): bedding staleness is scored only for poultry litter, so every mammal keeps the full bedding score even with very stale bedding',
    );
    await expect(
      office.getByRole('region', { name: /welfare trend/i }),
    ).toBeVisible();
  });

  test('Care tasks show intervals, coverage and gaps.', async ({ page }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board')).toBeVisible();
    // Care is a due chip on the herd card only, and the Welfare Desk does not
    // exist... The report: "No care ledger. The herd page shows only today's
    // due chips; there is no per-task last done, interval, next due, coverage
    // or gap list."
    test.fail(
      true,
      "gap: no care ledger - the herd page shows only today's due chips, with no per-task last done, interval, next due, coverage or gap list",
    );
    await expect(office.getByText(/coverage/i)).toBeVisible();
    await expect(office.getByText(/next due/i)).toBeVisible();
  });

  test('Housing shows capacity, rest days, residual and stocking density.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    // The Housing capacity card is a real surface on the desk...
    await expect(office.getByText('Housing capacity')).toBeVisible();
    // ...but rest days, residual and stocking density live on the separate
    // Pasture board, which needs established paddocks.
    test.fail(
      true,
      'gap: the Housing capacity card shows head against capacity only - rest days, residual and stocking density live on the separate Pasture board and need established paddocks; WP-09 (Low): the welfare crowding score uses the global HERD_HOUSING_CAPS species cap, not the assigned housing capacityHead, so a herd legally inside a large barn can still score overstocked',
    );
    await expect(office.getByText(/AU\/ha/)).toBeVisible();
  });

  test('Transport shows the condition and hours actually used, shrink and mortality risk.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page, 'Sell');
    // The Sell tab carries the ordered sale gate...
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    await expect(gate).toBeVisible();
    await expect(gate.getByText('Movement certificate')).toBeVisible();
    // ...but no transport planner. The report: "Transport args exist on sale
    // forms, but cull_livestock fixes condition standard / 4 hours and
    // ignores caller values."
    test.fail(
      true,
      "gap: no transport planner - the sale form's transport fields are accepted but ignored (the cull path fixes condition standard and 4 hours), so condition, hours used, shrink and mortality risk are never shown; WP-06 (Medium): on sell/auction the caller-declared condition and hours do price the sale (declaring careful and 0 hours yields the 1.02 multiplier), and WP-05: the auction computes transport.violation but never records it while sell, cull and processor do",
    );
    await expect(office.getByText(/shrink/i)).toBeVisible();
  });

  test('The premium screen distinguishes the welfare multiplier, the processor floor and outlets that ignore the standard.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await certificationDesk(page);
    // The certification desk lists the processor outlet names and the herd's
    // welfare score...
    await expect(office.getByText(/Processor outlets:/)).toBeVisible();
    await expect(
      office.getByRole('progressbar', { name: /H-001 welfare score \d+/ }),
    ).toBeVisible();
    // ...but gives each outlet no price treatment. The report: "The processor
    // outlets are names without price, treatment of the standard, or a net
    // for the same lot."
    test.fail(
      true,
      'gap: the processor outlets are names only - no per-outlet treatment of the standard (welfare multiplier, processor floor, or ignores welfare) and no net for the same lot; WP-04 (Medium): below WELFARE_MINIMUM_STANDARD the multiplier is 0.9 + score/min*0.1, so a cruel herd still sells at 0.9 at the ring or direct while only processor delivery refuses',
    );
    await expect(office.getByText(/processor floor/i)).toBeVisible();
  });

  test('A welfare rejection names the failing factors and the recovery.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page, 'Sell');
    // The sale gate lists each check in engine order with its status...
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    await expect(gate).toBeVisible();
    await expect(gate.getByText('Treatment withdrawal')).toBeVisible();
    // ...but no welfare rejection names the failing factors or a recovery
    // path. The report: "No premium receipt. Nothing marks the premium as an
    // estimate on the plan and settled on the ticket."
    test.fail(
      true,
      'gap: no welfare rejection surface names the failing factors and the recovery - the gate is one sentence per check with no remedy for welfare; WP-04: only the processor floor refuses, so the live-animal outlets never name the failing factors either',
    );
    await expect(
      office.getByText(/welfare band is below the minimum standard/i),
    ).toBeVisible();
  });

  test('Care and premium post once, with no repeated shearing or care credit.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await certificationDesk(page);
    // The welfare card keeps a record count against the expected records...
    await expect(office.getByText(/Records: \d+\//)).toBeVisible();
    // ...but no care-round or premium receipt proves a single posting.
    test.fail(
      true,
      'gap: there is no care-round or premium receipt to prove a single posting, and no de-duplication of shearing or care credit is visible',
    );
    await expect(office.getByText(/care credit/i)).toBeVisible();
  });

  test('Herds, tasks, outlets and crew are pickers; no raw id or tool name appears on the Welfare Desk.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    // Herd records are addressed by raw engine id on the herd board...
    await expect(office.getByText('H-001').first()).toBeVisible();
    // ...and there is no Welfare Desk with pickers. The report: "Welfare is a
    // badge on the herd board, a components line and a certification card,
    // not a screen with Score, Care, Housing, Husbandry, Transport, Premium
    // and History."
    test.fail(
      true,
      'gap: there is no Welfare Desk with Score/Care/Housing/Husbandry/Transport/Premium/History tabs, no herd, task, outlet or crew picker, and the herd is addressed by raw id',
    );
    await expect(
      office.getByRole('tab', { name: 'Premium', exact: true }),
    ).toBeVisible();
  });

  test('Head, hours and condition are bounded, unit-labelled and defaulted from the lot; the transport limit is shown before booking.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page, 'Sell');
    await expect(office.getByText('Herd page').first()).toBeVisible();
    // No transport booking form exists, so nothing bounds head, hours or
    // condition. The report: "No transport planner... the form's transport
    // fields are accepted but ignored."
    test.fail(
      true,
      'gap: no transport booking form exists, so head, hours and condition are neither bounded nor unit-labelled, and no transport limit is shown before booking',
    );
    await expect(office.getByText(/transport limit/i)).toBeVisible();
    await expect(office.getByText(/hours/i).first()).toBeVisible();
  });

  test('The sale comparison states per outlet whether it pays the multiplier, applies a floor or ignores welfare, and the premium is marked estimate until settled.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    // The herd tile shows a multiplier with no dollar value and no outlet.
    await expect(office.getByText(/Welfare .* ×\d/).first()).toBeVisible();
    // The report: "no outlet premium comparison... no premium receipt.
    // Nothing marks the premium as an estimate on the plan and settled on the
    // ticket."
    test.fail(
      true,
      'gap: no per-outlet sale comparison and no estimate-to-settled premium line - the multiplier is a bare number on the herd tile; the engine curve is continuous (0.9 at score 0, 1.0 at the minimum, rising only above 65 and capped at +8%), and only the processor enforces the floor',
    );
    await expect(office.getByText(/premium estimate/i)).toBeVisible();
  });

  test('A skipped care task is visible with its reason, not silently reassigned.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board')).toBeVisible();
    // No care roster or skipped-task row exists. The report: "No care
    // ledger... and no crew roster beside it."
    test.fail(
      true,
      'gap: no care roster or skipped-task row exists - an unavailable hand and its skipped task are never shown',
    );
    await expect(office.getByText(/skipped/i)).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names the estimate-to-settled premium transition.', async ({
    page,
  }) => {
    await startFarm(page);
    await animalsDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    // The desk fits and scans clean, but no premium line is marked estimate
    // and then settled for the test to name.
    test.fail(
      true,
      'gap: there is no premium line marked estimate and then settled for a test to name',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByText(/premium .*settled/i),
    ).toBeVisible();
  });
});
