import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Integrated two-enterprise farmer (cross-domain seams) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Loop board on the farmstead map with two
 * enterprise cards and a flow diagram between them, a shared-capacity strip, a
 * loop-health card, dual sale tickets and a combined NAV panel; suggestion
 * cards when one side runs short; journal and inbox lines for both domains.
 *
 * Analysis (Partially supported): both halves are playable and their seams
 * have real surfaces (a herd feed reserve, an apiary pollination readout, a
 * manure mass ledger, a shared work-order queue and sale tickets), but nothing
 * frames the farm as a loop: there is no loop board, flow diagram, loop-health
 * sentence, shared-capacity strip, dual ticket or combined NAV panel.
 *
 * Results (prompt_results/agent-readiness-v6/integrated-two-enterprise-farmer):
 * partially functional; findings 0 high, 1 medium, 2 low - the winter forage
 * budget alert is a static projection with no enabling tool (F19-02, IG-01)
 * and manure application posts no labour or machinery cost (IG-02). Verified:
 * both domains coexist in one canonical tick with one scheduler and one
 * ledger, manure credits one nutrient ledger, and F19-01 is resolved - the
 * flowering-stage advance consumes canonicalPollinationFactor from on-farm
 * plus rented hives and persists qualityHistory.pollinationFactor.
 */
const prompt = loadPrompt('scenario-prompts/19-integrated-two-enterprise-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Both domains stay valid through the year and advance in the canonical order.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Both domains already have real desks.
    await expect(office.getByText('Herd board')).toBeVisible();
    await office.getByRole('button', { name: 'Apiary', exact: true }).click();
    await expect(office.getByText('Bloom calendar')).toBeVisible();
    test.fail(
      true,
      'gap: no view shows the two domains advancing in one canonical tick order - each desk is read on its own, so a two-domain year cannot be observed',
    );
    await expect(office.getByText(/canonical order/i)).toBeVisible();
  });

  test('A shared input is consumed by the receiving domain, not merely displayed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await office.getByRole('tab', { name: 'Feed' }).click();
    await expect(
      office.getByRole('region', { name: 'Ration', exact: true }),
    ).toBeVisible();
    await expect(office.getByText(/feed reserve/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the herd page shows the feed reserve and ration readout, but no shared-input flow (forage lot into the herd) proves the input was consumed by the receiving domain rather than merely displayed; results stage 2 verifies feed reads an inventory kg lot, debits the lots, credits the herd reserve and stamps feedLot.components, which the Night consumes by quality - the input is persisted, not a caller label',
    );
    await expect(office.getByText(/consumed by/i)).toBeVisible();
    await expect(office.getByText(/ration components|feed reserve/i).first()).toBeVisible();
  });

  test('Pollination placement persists and is read by crop quality or yield.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Pollination' }).click();
    await expect(office.getByText('Pollination overlap')).toBeVisible();
    test.fail(
      true,
      'gap: the overlap panel reads the apiary side only - no line says what a persisted hive placement changes in the crop, and the field risk chip reports a factor after the fact; results stage 2 re-verifies F19-01 as resolved: canonicalPollinationFactor is called in the flowering-stage stand advance with effectiveHives plus rentedHivesForField, the realized factor is persisted in qualityHistory.pollinationFactor and published in observations with its shortfall and enabling tools',
    );
    await expect(office.getByText(/persisted placement/i)).toBeVisible();
    await expect(office.getByText(/crop quality|yield/i).first()).toBeVisible();
    await expect(office.getByText(/quality history|pollination factor/i).first()).toBeVisible();
  });

  test('Manure returns to one nutrient ledger with no duplicate credit.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Manure desk' }),
    ).toBeVisible();
    // The mass strip and the nitrogen credit are already published.
    await expect(
      office.getByText(/Mass strip|Mass balance|No manure applications recorded yet/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the manure desk shows a mass ledger and lb N credited per application, but not the soil pool change beside it, so a single-credit nutrient-ledger reconciliation is not visible; results stage 4 verifies one animal-unit, incorporation-timed, area-scaled and unit-validated calculation feeds applyNutrients while the herd pool and storage are each drawn exactly once - but IG-02 shows the application posts no labour, machinery or cash cost (its own description says they are not modelled)',
    );
    await expect(office.getByText(/credited once/i)).toBeVisible();
    await expect(office.getByText(/labour|machinery cost/i).first()).toBeVisible();
  });

  test('Competing orders show a winner, a loser and a resume path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    // The shared queue exists and states the capacity it allocates.
    await expect(page.getByText('Work orders').first()).toBeVisible();
    await expect(page.getByText('Capacity').first()).toBeVisible();
    test.fail(
      true,
      'gap: the queue shows fairness by enterprise and paused TTL rows, but no card names a winner, a preempted loser and its resume path for one seam',
    );
    await expect(page.getByText(/preempted/i)).toBeVisible();
  });

  test('Both outputs sell through their own outlets without lot cross-contamination.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // One ticket can be inspected today.
    await expect(office.getByRole('heading', { name: 'Farm office' })).toBeVisible();
    test.fail(
      true,
      'gap: the Settlement desk inspects one ticket at a time - no surface shows two enterprises\' tickets side by side with their shared cost line, so lot isolation cannot be proven',
    );
    await expect(office.getByText(/dual sale/i)).toBeVisible();
  });

  test("Combined NAV counts each enterprise's assets once.", async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('NAV breakdown')).toBeVisible();
    test.fail(
      true,
      'gap: NAV is one total in the desk with generic buckets - there is no per-enterprise combined NAV panel proving each asset is counted once and showing its basis',
    );
    await expect(office.getByText(/no double count|counted once/i)).toBeVisible();
  });

  test('A budget alert is labelled as a budget, and measured consumption shows "unavailable" if the engine cannot publish it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no feed-budget card, so nothing is labelled a budget and no measured-consumption line can say "unavailable"; results F19-02 verifies the winter demand is projected from dailyWinterStoredForageRationKgPerHead on a fixed mid-winter day (range housing, -2 C) times head, not from the herd persisted ration, reserve or pasture intake, and IG-01 verifies forageAlerts carry no enablingTool and no advisory basis marker',
    );
    await expect(office.getByText(/feed budget/i)).toBeVisible();
    await expect(office.getByText(/unavailable/i).first()).toBeVisible();
    await expect(office.getByText(/advisory|enabling tool/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or herd/field/hive id appears on the board; entity pickers show human names with head, acres or hive counts.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: the desk prints raw herd ids and tool names, and no herd, field or hive picker shows a human name with head, acres or hive counts',
    );
    await plainLanguage(page);
    await expect(
      office.getByRole('combobox', { name: /herd|field|hive/i }),
    ).toBeVisible();
  });

  test('Feed, manure, hive and sale quantities are bounded by their source, unit-labelled (kg, tons, hives, lb) and defaulted; every figure is tabular.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no cross-domain seam form, so no feed, manure, hive or sale quantity is bounded by its source, unit-labelled and defaulted',
    );
    await expect(
      office.getByRole('spinbutton', { name: /hives/i }),
    ).toBeVisible();
  });

  test('Each dialog shows current state (lot remaining, storage, window) next to the choice and the effect on both sides before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no cross-domain dialog exists - lot remaining, storage and window are never shown beside a choice with an effect on both sides',
    );
    await expect(office.getByText(/effect on both sides/i)).toBeVisible();
  });

  test('Each action ends in an in-dialog receipt with one journal line per domain, and the Loop board is reachable at 360 px with no horizontal overflow and axe-clean.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    // The Animals desk itself can be measured at 360 px and with axe.

    test.fail(
      true,
      'gap: there is no Loop board and no per-domain receipt - the farm delta tracks cash, inbox, alerts, deadlines, day and phase, never the receiving domain',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(office.getByText(/one journal line per domain/i)).toBeVisible();
  });

  test('A test names the behaviour: manure crediting the one nutrient ledger once, and hive placement persisting so crop quality reads it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Manure desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no nutrient-ledger reconciliation and no persisted hive placement read by crop quality exist to name; the engine half is verified - manure draws one pool once into one nutrient ledger and F19-01 persists the pollination factor that crop quality consumes - while IG-02 leaves the application cost unposted',
    );
    await expect(office.getByText(/nutrient ledger/i)).toBeVisible();
    await expect(office.getByText(/posted once|no second credit/i).first()).toBeVisible();
  });
});
