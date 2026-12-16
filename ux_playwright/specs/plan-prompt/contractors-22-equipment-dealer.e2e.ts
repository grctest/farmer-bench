import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * The equipment dealer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Shop's Machinery tab, the dealer card
 * in the Advisors section, the field card's "machine unavailable" suggestion
 * and the equipment purchase checklist.
 *
 * Analysis (Partially supported): the dealer exists as a real catalog and
 * toolchain - showroom rows with new/used/lease prices and lead times,
 * financed purchases through the shared `dealer_financing` credit product,
 * repair quotes, auction dependency checks and a delivery window - but there
 * is no dealer advice card with a seller-conflict badge, no quote that shows
 * the loan payment and total interest before commitment, no order tracker
 * against the work window and no purchase receipt, so the "separate good
 * advice from a good sales pitch" lesson is never staged.
 *
 * Results (prompt_results/entity-readiness/contractors/equipment-dealer):
 * partially functional; findings 1 medium, 2 low - there is no agent-facing
 * machine-specific purchase quote because `equipmentId` is ignored (EQD-01),
 * prompt lead-time and financing figures drift from the catalog (EQD-02) and
 * dealer interactions are standing-neutral (EQD-03).
 */
const prompt = loadPrompt('plan-prompt/contractors-22-equipment-dealer.md');

/** The Equipment desk inside the Farm office. */
async function equipmentDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Fleet')).toBeVisible();
  return office;
}

/** The Equipment desk with one machine selected, so its dossier renders. */
async function machineDossier(page: Page): Promise<Locator> {
  const office = await equipmentDesk(page);
  await office
    .getByRole('button', { name: /^Select machine / })
    .first()
    .click();
  await expect(office.getByText('Machine dossier')).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can request advice, build a quote, compare new versus used and see delivery time before buying.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await machineDossier(page);
    // The dossier publishes a delivery window before any purchase.
    await expect(
      office.getByRole('region', { name: 'Delivery window' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no advice card and no quote builder - the dealer is rows in the generic shop, and the delivered advice read can never be consumed because recommendationId appears nowhere in the client. EQD-01: equipmentDealerQuote ignores its equipmentId and is no standalone purchase quote, so the quote authority is not the charge authority',
    );
    await expect(
      office.getByRole('region', { name: /dealer advice/i }),
    ).toBeVisible();
    await expect(office.getByText(/total interest/i)).toBeVisible();
  });

  test('The seller conflict is visible on every advice card, with a path to a second opinion.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipmentDesk(page);
    // The conflict is only disclosed in the Info desk's source catalog.
    await office.getByRole('button', { name: 'Info', exact: true }).click();
    await office.getByRole('tab', { name: 'Sources & plans' }).click();
    await expect(office.getByText('Source catalog')).toBeVisible();
    await expect(
      office.getByText(/sells what it recommends/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no dealer advice card exists at the purchase decision, and the source table has no second-opinion link - the conflict is disclosed only on a different desk. The published source is accuracy 0.65, bias 0.20, and the bias both lowers quality and raises the chance of recommending a new unit',
    );
    await expect(
      office.getByText(/accuracy: fair|usually right, sometimes optimistic/i),
    ).toBeVisible();
    await expect(
      office.getByRole('button', { name: /second opinion/i }),
    ).toBeVisible();
  });

  test('The loan preview shows payment, term and total interest before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await machineDossier(page);
    await expect(
      office.getByRole('region', { name: 'Delivery window' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the buy form asks only a `financed` boolean; the rate, term, payment, total interest and due date the engine computes are never shown before the order (dealer_financing is prime 8% plus an A 2.5 / B 4 / C 6 point spread over a 1,095-day term)',
    );
    await expect(office.getByText(/payment/i).first()).toBeVisible();
    await expect(office.getByText(/total interest/i)).toBeVisible();
  });

  test('A delivery that misses the work window is warned about, with an alternative.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await machineDossier(page);
    // Both halves exist separately: delivery window and booking board.
    await expect(
      office.getByRole('region', { name: 'Delivery window' }),
    ).toBeVisible();
    await expect(
      office.getByRole('region', { name: 'Booking board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: nothing overlays delivery on the work window - there is no "this delivery misses the window" warning and no contractor alternative on the tracker. The engine refuses an order past the horizon with LEAD_TIME_EXCEEDS_HORIZON and a future machine is not usable until machineDelivered',
    );
    await expect(office.getByText(/misses the window/i)).toBeVisible();
    await expect(
      office.getByRole('button', { name: /Book a contractor instead/ }),
    ).toBeVisible();
  });

  test('Auction, relist and repair fees are shown before they are charged.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await machineDossier(page);
    // The repair quote and auction dependency check are published.
    await expect(
      office.getByRole('region', { name: 'Repair and resume' }),
    ).toBeVisible();
    await expect(office.getByRole('region', { name: 'Auction check' })).toBeVisible();
    test.fail(
      true,
      'gap: no fee or net-proceeds preview is shown - relist and settle are raw tools, and the repair bay has no repair-versus-replace hint. The engine charges a 7,500c relist fee once, a 3% auction commission plus 15,000c transport',
    );
    await expect(office.getByText(/net proceeds/i)).toBeVisible();
    await expect(office.getByText(/relist fee/i)).toBeVisible();
  });

  test('Every purchase appears in the ledger and NAV, with the loan as a liability.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await machineDossier(page);
    await expect(office.getByText('Selected asset')).toBeVisible();
    test.fail(
      true,
      'gap: the dealer has no purchase receipt tying the machine price, loan liability and NAV together, so a financed purchase is never reconciled in front of the player; the engine already posts the purchase and loan through the ledger and scoring counts both the machine asset and the term-loan balance',
    );
    await expect(office.getByText(/^NAV/)).toBeVisible();
    await expect(office.getByText(/loan liability/i)).toBeVisible();
  });

  test('A cancelled or duplicate order never mints money.', async ({ page }) => {
    await startFarm(page);
    const office = await equipmentDesk(page);
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: cancel_machine_order is not in the curated catalog, so the cancellation terms and refund preview cannot be reached from the guided surface. Duplicate orders are idempotent through the order key (DUPLICATE_EQUIPMENT) and no path delivers a machine without payment',
    );
    await expect(
      office.getByRole('button', { name: /Cancel order/ }),
    ).toBeVisible();
    await expect(office.getByText(/refund/i).first()).toBeVisible();
  });

  test('No raw tool name, machine id or JSON appears on the showroom; ids live only in hover titles.', async ({
    page,
  }) => {
    await startFarm(page);
    await equipmentDesk(page);
    test.fail(
      true,
      'gap: pickers read `Machine name (machine.id)` - the id is in the primary label, not a hover title',
    );
    await plainLanguage(page);
    const picker = page
      .getByRole('dialog', { name: 'Farm office' })
      .getByText(/^[A-Za-z][\w ]+ \([\w-]+\)$/);
    await expect(picker.first()).toHaveAttribute('title', /./);
  });

  test('The quote total, loan payment and total interest are distinct labelled dollar lines before the order is placed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await machineDossier(page);
    await expect(
      office.getByRole('region', { name: 'Shop compare' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the buy summary shows only price, cash after and lead; there is no quote sheet, so total, payment and interest are not separate labelled lines. EQD-01: the purchase charge recomputes catalog price plus options independently of the quote',
    );
    await expect(office.getByText(/^Quote total/)).toBeVisible();
    await expect(office.getByText(/^Loan payment/)).toBeVisible();
    await expect(office.getByText(/^Total interest/)).toBeVisible();
  });

  test('The order receipt lists the machine, total, delivery date and loan cost and stays until dismissed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await machineDossier(page);
    await expect(
      office.getByRole('region', { name: 'Delivery window' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the receipt is the generic action-dialog stage - it is not shaped as machine, options, total, delivery date, loan payment and total interest and offers no "Track delivery"; the purchase result already carries machine, price, lead and financing',
    );
    await expect(
      office.getByRole('button', { name: 'Track delivery' }),
    ).toBeVisible();
  });

  test('A locked financing option explains itself in text and keeps used and cancel available.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await machineDossier(page);
    await expect(office.getByText('Machine dossier')).toBeVisible();
    test.fail(
      true,
      'gap: financing is a bare boolean, so a locked option cannot explain itself; used and cancel are not offered together as alternatives',
    );
    await expect(
      office.getByText(/financing opens after|why financing is locked/i),
    ).toBeVisible();
  });

  test('A 360 px render of the quote has no horizontal overflow, and axe reports no serious or critical violations with the confirm step open.', async ({
    page,
  }) => {
    await startFarm(page);
    await machineDossier(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no quote and no confirm step to render at 360 px; only the open dossier could be checked for overflow and axe',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByText(/quote total/i),
    ).toBeVisible();
  });
});
