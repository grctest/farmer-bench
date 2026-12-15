import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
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
  });

  test('No raw tool name, engine id or JSON appears on the safety board, passport or gate; herds, lots and outlets are named as the player knows them.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Animals' })).toBeVisible();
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
  });
});
