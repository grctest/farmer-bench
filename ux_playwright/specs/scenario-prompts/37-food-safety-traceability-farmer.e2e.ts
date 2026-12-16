import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  turnContext,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Food-safety and traceability farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Food safety desk, the Herd health card,
 * the Treatment log, the Withdrawal countdown, the Lot passport and the Sale
 * gate banner; suggestion cards ("Lot 14 is clear to sell tomorrow"); journal
 * and inbox results.
 *
 * Analysis (Partially supported): an ordered sale gate, withdrawal clocks, a
 * grain lot passport and processing hold badges already exist, but there is no
 * safety board, no curated treatment form with a computed withdrawal, no
 * livestock lot passport or lineage tree, no evidence drawer, and no season
 * reconciliation.
 *
 * Results (prompt_results/agent-readiness-v6/food-safety-traceability-farmer):
 * partially ready; the sale-side food-safety stack exists end to end in
 * source - treatment recording with label floors and overdose extension,
 * per-lot residue draws that persist, lot-lineage walking, finished-good and
 * raw-product sale gates, chain-audit evidence, and a clean-audit credit that
 * posts real cash - findings 1 high, 2 medium, 4 low: the withdrawal probe
 * fails open for raw products with no species mapping and no lineage (FS-01),
 * alternate consumption outlets pass no withdrawal truth to the shared lot
 * gate (FS-02), a residue fine is skipped when cash is short instead of
 * becoming a payable (FS-03), treatment ids collide within one tick (FS-04),
 * an unlisted product accepts a zero withdrawal (FS-05), the residue draw
 * accepts an unused clock (FS-06), prompt-named implementation maps are absent
 * (FS-07) and raw-product residue outcomes are not persisted to the lot
 * (FS-08); economics not verifiable without a fixed-seed run.
 */
const prompt = loadPrompt('scenario-prompts/37-food-safety-traceability-farmer.md');

/** The Animals desk with the first herd page open. */
async function herdPage(page: import('@playwright/test').Page) {
  await openOffice(page, 'Animals');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByRole('heading', { name: 'Animals' })).toBeVisible();
  const herd = office.getByRole('button', { name: /Open herd page for/ });
  await expect(herd.first()).toBeVisible();
  await herd.first().click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every blocked sale names the reason, the days remaining and the enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    // The ordered gate is real, and each row publishes a status word.
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    await expect(gate).toBeVisible();
    await expect(gate.getByText(/Checks run in engine order/)).toBeVisible();
    await expect(
      gate.getByText(/Blocked|Clear|Check|Not checked/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the gate lists blocking checks with a status word and sometimes a remedy, but the withdrawal row carries no remedy and no lot-level refusal links the block to its treatment record',
    );
    await expect(
      gate.getByRole('link', { name: /treatment/i }),
    ).toBeVisible();
    await expect(gate.getByText(/day\(s\) remaining/).first()).toBeVisible();
    // FS-01 (High): matchingWithdrawalActive fails open when a raw product has
    // no PRODUCT_RESIDUE_SPECIES mapping and no lineage is passed, and for
    // processed_* with no lineage; the block must fail closed and name the
    // origin chain at every outlet.
    await expect(gate.getByText(/lineage/i).first()).toBeVisible();
    await expect(gate.getByText(/treat as active/i).first()).toBeVisible();
  });

  test('The lot passport shows source herd or field, processing steps and inherited withdrawal.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // A grain lot passport is real today, with its origin and handling history.
    const passport = office.getByText('Lot passport').first();
    if (await passport.isVisible().catch(() => false)) {
      await expect(passport).toBeVisible();
    }
    test.fail(
      true,
      'gap: the lot passport is grain-only - storageLotPassport is rendered only in the Storage desk, and livestock lots have no origin, lineage or inherited-withdrawal passport',
    );
    const livestock = office.getByRole('region', { name: 'Lot passport' });
    await expect(livestock).toBeVisible();
    await expect(livestock.getByText(/source herd|source field/i)).toBeVisible();
    await expect(livestock.getByText(/processing steps/i)).toBeVisible();
    await expect(livestock.getByText(/inherited withdrawal/i)).toBeVisible();
  });

  test('Every outlet enforces the same gates in the same order.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    await expect(gate).toBeVisible();
    test.fail(
      true,
      'gap: the gate exists per herd only - no outlet view states the ordered checks each outlet enforces, and movement certificate, traceability and buyer test are honestly "not published" (herd-plan.ts:920-940)',
    );
    const outlets = office.getByRole('region', { name: 'Outlet gates' });
    await expect(outlets).toBeVisible();
    await expect(outlets.getByText(/order/i).first()).toBeVisible();
    await expect(outlets.getByRole('listitem').first()).toBeVisible();
    // FS-02 (Medium): donation and neighbour sale call the shared lot gate
    // without withdrawalActive, so a milk or egg lot inside withdrawal can be
    // given away while every cash outlet refuses it. Every outlet must pass
    // the same per-lot withdrawal truth.
    await expect(outlets.getByText(/donation.*withdrawal/i).first()).toBeVisible();
    await expect(outlets.getByText(/neighbour.*withdrawal/i).first()).toBeVisible();
  });

  test("The buyer's test is never previewed as a guaranteed outcome.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    // The gate is honest that the buyer test is not published to it.
    await expect(office.getByText(/Buyer test/).first()).toBeVisible();
    test.fail(
      true,
      "gap: the buyer's test appears nowhere as a stable per-lot outcome with an explicit never-previewed rule - the row only says the observation carries none",
    );
    const buyer = office.getByRole('region', { name: 'Buyer test' });
    await expect(buyer).toBeVisible();
    await expect(buyer.getByText(/per lot/i)).toBeVisible();
    await expect(buyer.getByText(/stable|cannot be changed/i)).toBeVisible();
    // Engine authority (stage 3): the draw is seeded by (productId, lotId) on
    // a phase-stable coordinate, and a persisted result is returned on replay.
    await expect(buyer.getByText(/same lot, same result/i)).toBeVisible();
    await expect(buyer.getByText(/persisted/i)).toBeVisible();
  });

  test('Missing evidence is priced or surfaced with a rework path.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByText(/Herd page/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no evidence drawer prices a missing record or offers a rework path - chain audits are a generic form and no evidence list exists',
    );
    const drawer = office.getByRole('region', { name: 'Evidence drawer' });
    await expect(drawer).toBeVisible();
    await expect(drawer.getByText(/\$|price/i).first()).toBeVisible();
    await expect(drawer.getByRole('button', { name: /rework/i })).toBeVisible();
    // Engine authority (stage 6): a clean audit credit is capped at 5,000 and
    // posted once per year; a missing record is priced.
    await expect(drawer.getByText(/5,000/)).toBeVisible();
    await expect(drawer.getByText(/once per year/i)).toBeVisible();
  });

  test('A rejected lot stays visible with its quarantine state and the next step.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByText(/Herd page/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no quarantine state or next step is shown for a rejected lot - quarantine appears only inside the sale gate, and there is no quarantine card',
    );
    const card = office.getByRole('region', { name: 'Quarantine' });
    await expect(card).toBeVisible();
    await expect(card.getByText(/next step|next action/i)).toBeVisible();
    // FS-03 (Medium): the residue fine posts only when cash covers it, so a
    // cash-poor farm keeps the violation and pays nothing. The penalty must
    // post cash up to available and the rest as a payable, once.
    await expect(card.getByText(/payable/i).first()).toBeVisible();
    await expect(card.getByText(/posted once/i).first()).toBeVisible();
  });

  test('No raw tool name, engine id or JSON appears on the safety board, passport or gate; herds, lots and outlets are named as the player knows them.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Animals' })).toBeVisible();
    // Engine authority (stage 1): get_food_safety_status is provider-visible,
    // phase-free and read-only, and it never consumes a seeded buyer outcome.
    const { sessionId } = await createSession(page.request, { seed: '42' });
    try {
      const context = await turnContext(page.request, sessionId);
      const safety = context.tools?.find(
        (tool) => tool.name === 'get_food_safety_status',
      );
      expect(safety, 'the safety status read is advertised').toBeDefined();
      expect(safety?.readOnly, 'the safety status only reads').toBe(true);
      expect(safety?.phase, 'the safety status works in every phase').toBe('*');
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the Animals desk prints raw herd and record ids in the open (mono ids), with no safety board or passport disclosure',
    );
    await noEngineIds(page);
  });

  test('Dose and quantity are bounded by the label and the lot, unit-labelled and defaulted; the scope choice states the head count it affects.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByText(/Herd page/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the treatment form is not rendered on the Animals desk with a bounded dose, a unit, a default and a scope toggle stating affected head - action-fields.ts:810 gives manage_livestock only head and housing hints',
    );
    const form = office.getByRole('region', { name: 'Treatment form' });
    await expect(form).toBeVisible();
    const dose = form.getByRole('spinbutton', { name: /dose/i });
    await expect(dose).toBeVisible();
    await expect(dose).toHaveAttribute('max');
    await expect(form.getByText(/mL\/head/).first()).toBeVisible();
    await expect(form.getByText(/head affected|affects \d+ head/i)).toBeVisible();
    // Engine authority (stage 2): an overdose extends withdrawal by 1.5x, a
    // caller cannot shorten below the label (WITHDRAWAL_TOO_SHORT), and each
    // treatment gets a unique id; FS-05 floors an unlisted product at 48 ticks.
    await expect(form.getByText(/1\.5x|overdose extension/i).first()).toBeVisible();
    await expect(form.getByText(/unique treatment id/i).first()).toBeVisible();
    await expect(form.getByText(/unlisted product.*48/i).first()).toBeVisible();
  });

  test('The withdrawal countdown, quarantine and origin state sit beside every choice, and the seeded buyer test is never previewed as a number.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByText(/Herd page/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no choice surface carries the withdrawal countdown, quarantine and origin state beside it, and the buyer test is never described as seeded and unpreviewable - countdown rows are bare "N day(s)" without the date or treatment',
    );
    const beside = office.getByRole('region', { name: 'Context beside choice' });
    await expect(beside).toBeVisible();
    await expect(beside.getByText(/withdrawal/i).first()).toBeVisible();
    await expect(beside.getByText(/quarantine/i).first()).toBeVisible();
    await expect(beside.getByText(/origin/i).first()).toBeVisible();
    await expect(beside.getByText(/seeded/i)).toBeVisible();
    // The countdown is max(0, startedTick + withdrawalTicks - tick) and reads
    // as days plus the date it clears, with the treatment that caused it.
    await expect(beside.getByText(/clears day/i).first()).toBeVisible();
    await expect(beside.getByText(/treated on day/i).first()).toBeVisible();
  });

  test('A sale ends in an in-dialog receipt, and a test names it: a lot under withdrawal cannot pass the gate and the refusal links to its treatment.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Sell' }).click();
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    await expect(gate).toBeVisible();
    test.fail(
      true,
      'gap: no sale receipt exists, and a withdrawal refusal does not link to the treatment that caused it - only standstill and quarantine rows carry a remedy',
    );
    await expect(gate.getByRole('link', { name: /treatment/i })).toBeVisible();
    const receipt = office.getByRole('region', { name: 'Sale receipt' });
    await expect(receipt).toBeVisible();
    await expect(receipt.getByText(/pending|posted/i).first()).toBeVisible();
    // Engine authority (stage 4): a finished good carries the inherited
    // withdrawal from its source lot, and the gate runs in one deliberate
    // order before settlement.
    await expect(receipt.getByText(/inherited withdrawal/i)).toBeVisible();
    await expect(receipt.getByText(/engine order/i)).toBeVisible();
  });
});
