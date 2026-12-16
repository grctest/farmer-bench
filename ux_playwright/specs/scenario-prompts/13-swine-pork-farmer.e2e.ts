import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Swine / pork farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Swine card on the farmstead map; a Swine
 * screen with Barn, Feed, Health, Breeding, Welfare, Process, Sell and History
 * tabs; a processor-slot card; suggestion cards ("Pen 2 is 4 days from market
 * weight"); journal lines and inbox results.
 *
 * Analysis (Partially supported): a swine herd page already has Home, Feed,
 * Litter, Health, Breeding, Sell and History with a working ration card,
 * welfare band, sale gate and processing verbs, but there is no Process tab, no
 * processor-slot card or queue view, no Welfare tab, no weigh-date honesty on
 * an unweighed pen, and carcass delivery versus curing is only distinguished at
 * the tool level.
 *
 * Results (prompt_results/agent-readiness-v6/swine-pork-farmer): partially
 * functional; findings 0 high, 3 medium, 3 low - two farrowing authorities
 * diverge (SW-02), sowHead is persisted but never consumed (SW-03), every
 * default outlet pays less per head than the 30,000 c purchase (SW-04), plus
 * SW-01 (dead feedForGainKg), SW-05 (weight-card rejection without its
 * enabling tool) and SW-06 (action-list drift). Verified: one shared sale gate
 * across live/auction/product/carcass with caller price, grade and weight
 * ignored; the persisted processor slot ledger refuses over-capacity before
 * head removal; the four-component ration and the curing line are live.
 */
const prompt = loadPrompt('scenario-prompts/13-swine-pork-farmer.md');

/** The farm office with the Animals desk open. */
async function animalsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the first herd's page; it renders inside the office dialog. */
async function herdPage(page: Page): Promise<Locator> {
  const office = await animalsDesk(page);
  await office
    .getByRole('button', { name: /Open herd page for/ })
    .first()
    .click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A bought pig shows arrival standstill and pen before it can be sold.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    // The herd board names the pen (its housing) before any sale.
    await expect(office.getByText(/^Housing: /).first()).toBeVisible();
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    // The ordered sale gate always shows the standstill check, and the herd
    // header repeats an active standstill with its days left.
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    await expect(gate).toBeVisible();
    await expect(
      gate.getByText('Movement standstill', { exact: true }),
    ).toBeVisible();
    await expect(gate.getByText('Quarantine', { exact: true })).toBeVisible();
  });

  test('The four-component swine ration names any missing component.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Feed' }).click();
    const ration = office.getByRole('region', { name: 'Ration', exact: true });
    await expect(ration).toBeVisible();
    // The RationCard always names its state: the missing components by name,
    // a complete ration, or the honest empty state.
    await expect(
      ration.getByText(
        /Missing: |Every required component is present|No ration recorded yet/,
      ),
    ).toBeVisible();
  });

  test('A treatment withdrawal blocks every pork outlet and states the days remaining.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Health' }).click();
    // The Health tab publishes the withdrawal clocks, and the gate carries a
    // withdrawal row with its days remaining when one is active.
    await expect(
      office.getByRole('region', { name: 'Withdrawal clocks' }),
    ).toBeVisible();
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    await expect(
      gate.getByText('Treatment withdrawal', { exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the sale gate is one livestock gate with a single withdrawal row - there is no pork outlet list (live, auction, carcass, product), so a withdrawal cannot be shown blocking every outlet with days remaining on each; results stage 6 verifies the engine runs one shared livestockSaleGate for all four outlets and refuses with WITHDRAWAL_BLOCKED plus its cause, but publishes no per-outlet days',
    );
    await expect(office.getByText(/pork outlets?/i)).toBeVisible();
    await expect(
      gate.getByText(/\d+ day\(s\) left/).first(),
    ).toBeVisible();
    await expect(
      gate.getByText(/live|auction|carcass|product/i).first(),
    ).toBeVisible();
  });

  test('A reportable disease starts a visible standstill with the vet path.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    // Standstill and quarantine are real gate rows; the vet path is not a
    // panel yet.
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    await expect(
      gate.getByText('Movement standstill', { exact: true }),
    ).toBeVisible();
    await expect(gate.getByText('Quarantine', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: there is no reportable-disease panel - the Health tab shows withdrawal clocks and the gate has standstill/quarantine rows, while the vet path exists only as an action; results stage 4 verifies report_disease orders a 30-day standstill (REPORTABLE_STANDSTILL_DAYS) and standstill_status reads it, with the sale gate refusing as STANDSTILL_BLOCK plus days remaining, but no panel surfaces the record or the vet path',
    );
    await expect(office.getByText(/reportable disease/i)).toBeVisible();
    await expect(office.getByRole('button', { name: /vet/i })).toBeVisible();
    await expect(office.getByText(/30 days?/).first()).toBeVisible();
  });

  test('Welfare band, crowding and heat are visible with the factors that moved them.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    // The herd board has a welfare chip and the housing capacity it is judged
    // against.
    await expect(office.getByText('Housing capacity')).toBeVisible();
    await expect(office.getByText(/Welfare /).first()).toBeVisible();
    test.fail(
      true,
      'gap: the welfare band is only a chip on the herd row - there is no Welfare tab or panel that shows crowding, heat and mortality together with the factors that moved the band (welfareReadout components and issues are not projected into a view)',
    );
    await expect(
      office.getByRole('region', { name: /welfare/i }),
    ).toBeVisible();
    await expect(office.getByText(/crowding/i)).toBeVisible();
    await expect(office.getByText(/heat/i)).toBeVisible();
  });

  test('Carcass delivery and value-added curing are clearly different actions with different outcomes.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const processing = page.getByRole('dialog', { name: 'Farm office' });
    // The Processing desk is where curing lives, and it explains its lines.
    await expect(processing).toBeVisible();
    await expect(
      processing
        .getByText(/processing lines built|kg today|Next best action/i)
        .first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: carcass delivery and curing live on different screens with no shared explanation - the Swine screen has no Process tab, and the Processing desk never says why curing is not carcass delivery; results stage 6 confirms send_to_processing is carcass delivery while curing needs the capital line (PROCESSING_LINES.curing: 6,800,000 c capital, 90 kg/day, yield 0.72, 540 c/kg energy, 3,000 c/kg finished) and a raw kg pork lot',
    );
    await expect(processing.getByText(/yield/i).first()).toBeVisible();
    const office = await herdPage(page);
    await expect(office.getByRole('tab', { name: 'Process' })).toBeVisible();
  });

  test('The processor slot, capacity and delivery status are visible before committing.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no processor-slot card and no queue view even though get_processor_queue exists - the player books a slot blind; results stage 6 verifies the persisted slot ledger (processorSlotLedgerKey / withProcessorSlotBooking) refuses over-capacity before head removal and returns NO_DELIVERY_SLOT with a plan, none of which is projected',
    );
    await expect(office.getByText(/processor slot/i)).toBeVisible();
    await expect(office.getByText(/capacity/i).first()).toBeVisible();
    await expect(office.getByText(/delivery status/i)).toBeVisible();
    await expect(office.getByText(/no delivery slot|open slots?/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or pen/sow/lot id appears on a player surface; pen, sow and slot pickers show human names with head and stage.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    // The herd board already labels the herd with its species, head count and
    // housing rather than a bare id.
    await expect(office.getByText(/head$/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the Animals desk prints raw herd and field ids in monospace, and there are no pen, sow or processor-slot pickers showing a human name with head and stage',
    );
    await plainLanguage(page);
    await expect(office.getByRole('combobox', { name: /pen/i })).toBeVisible();
  });

  test('Every ration kg, head count, transition day and batch size is bounded, unit-labelled and defaulted; an unweighed pen says "not weighed" rather than showing a stale average.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Feed' }).click();
    await expect(
      office.getByRole('region', { name: 'Ration', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Ration card is read-only, no ration kg, head count, transition day or batch size control exists to bound, label or default, and the batch panel shows avgWeightKg with no weigh date instead of "not weighed this week"; results stage 3 confirms the four required components (cattle-grain, soy-meal, fodder-roots, mineral-mix, silage substitute) are catalog-buyable, but the card only reads them',
    );
    await expect(office.getByText(/transition days/i)).toBeVisible();
    await expect(office.getByText(/not weighed/i)).toBeVisible();
    await expect(office.getByText(/mineral-mix/).first()).toBeVisible();
  });

  test('The feed, treat and sale dialogs show current state (pen weight, withdrawal, welfare band) next to the choice and the full deal before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Sell' }).click();
    // The sale tab does show the ordered gate and the cull quote beside the
    // choice.
    await expect(
      office.getByRole('region', { name: 'Sale gate' }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no feed, treat or sale dialog shows pen weight, withdrawal and welfare band beside the choice, and no deal block (live price, dressing percentage, product yield, net) precedes confirmation; results SW-04 derives every default outlet below the 30,000 c purchase price - live cull 14,850 c at 100 kg prime, carcass 17,130 c at 140 kg grade A - so the missing deal block hides a loss-making default',
    );
    await expect(office.getByText(/pen weight/i)).toBeVisible();
    await expect(office.getByText(/dressing percentage/i)).toBeVisible();
    await expect(office.getByText(/product yield/i)).toBeVisible();
    await expect(office.getByText(/net/i).first()).toBeVisible();
  });

  test('Each action ends in an in-dialog receipt, and the Swine screen is reachable at 360 px with no horizontal overflow and axe-clean.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    // The Animals desk itself is reachable at 360 px and axe-clean; the gap is
    // the Swine-specific receipt.

    test.fail(
      true,
      'gap: the generic action receipt exists but carries money lines only (no gain, slot booked or finished kg), and there is no Swine screen with its own tabs to reach; results stage 6 shows the curing receipt would carry finished kg, grade, yield and expiry from the batch record, none of which the shared receipt (action-dialog.tsx:883-930) prints',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(office.getByText(/in-dialog receipt/i)).toBeVisible();
    await expect(office.getByText(/slot booked|finished kg/i).first()).toBeVisible();
    await expect(
      office.getByRole('tab', { name: 'Welfare' }),
    ).toBeVisible();
  });

  test('A test names the behaviour: the ration names a missing component, and a withdrawal blocks every pork outlet with days remaining.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Feed' }).click();
    // The naming half is real: the ration card prints "Missing: <names>" (or
    // the complete state) in destructive text.
    await expect(
      office.getByText(
        /Missing: |Every required component is present|No ration recorded yet/,
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no pork outlet list carries a withdrawal with days remaining - the single livestock gate has one withdrawal row and no per-outlet days; results stage 6 verifies the shared gate refuses all four outlets with caller price/grade/weight ignored (markets.ts:1641-1707), so only the per-outlet presentation is missing',
    );
    await expect(office.getByText(/pork outlets?/i)).toBeVisible();
    await expect(office.getByText(/day\(s\) left/).first()).toBeVisible();
  });
});
