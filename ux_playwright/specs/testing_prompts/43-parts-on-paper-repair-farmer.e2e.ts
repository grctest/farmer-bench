import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  escapeClosesAndFocusReturns,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Parts-on-paper repair farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Shop desk, the repair job card, the
 * parts order, the machine card, the upkeep list and the NAV breakdown.
 *
 * Analysis (Partially supported): the Equipment desk has a machine card, a
 * repair quote summed from records, a parts table, a booking board and a
 * Guided machine-care wizard, and the shop engine already gates jobs on
 * on-hand parts and prices them against full-condition value; but the wizard
 * never shows the parts shortfall, the quote has no condition factor or
 * book-value-after line, deferred upkeep has no haircut card, and there is no
 * parts-order flow that names the jobs waiting.
 *
 * Results (prompt_results/testing-readiness/parts-on-paper-repair-farmer):
 * partially functional; findings 0 critical, 1 high, 2 medium, 4 low - a
 * low-condition repair compounds NAV because the charge scales with condition
 * while the uplift does not (F-H1), repair_machine books the uplift at job
 * open (F-M1), the upkeep haircut is never applied (F-M2), the due window
 * gates nothing (F-L1), duplicate shop jobs are allowed (F-L2), a part is
 * consumed at condition 100 (F-L3) and the 'ordered' parts status is
 * unreachable (F-L4).
 */
const prompt = loadPrompt('testing_prompts/43-parts-on-paper-repair-farmer.md');

/** The farm office with the Equipment desk open. */
async function equipmentDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Equipment');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the first machine's dossier on the Equipment desk. */
async function machineDossier(page: Page): Promise<Locator> {
  const office = await equipmentDesk(page);
  await office
    .getByRole('button', { name: /Select machine/ })
    .first()
    .click();
  await expect(
    office.getByRole('region', { name: /Dossier for/ }),
  ).toBeVisible();
  return office;
}

/** Open Guided machine care from the Equipment desk. */
async function machineCare(page: Page): Promise<Locator> {
  const office = await equipmentDesk(page);
  await office.getByRole('button', { name: 'Guided machine care' }).click();
  await expect(
    office.getByRole('heading', { name: 'Machine care' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A repair cannot complete until on-hand parts cover the job.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await machineDossier(page);
    // The parts table and the repair section are already published.
    await expect(
      office.getByRole('region', { name: 'Parts and attachments' }),
    ).toBeVisible();
    await expect(
      office.getByRole('region', { name: 'Repair and resume' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F-L3/F-L4 - there is no job card and no Complete control anywhere on the desk: the parts table lists linked parts with condition and value but not required versus on-hand, so the engine gate (INSUFFICIENT_INVENTORY) is invisible, a condition-100 machine still consumes a part and the "ordered" parts status is unreachable',
    );
    await expect(office.getByText(/on hand \/ \d+ required/i)).toBeVisible();
    const complete = office.getByRole('button', { name: /Complete/ });
    await expect(complete).toBeDisabled();
    await expect(complete).toHaveAccessibleName(/needs \d+ more/i);
    await expect(
      office.getByText(/Parts are ordered but not on hand/i),
    ).toBeVisible();
  });

  test('The quote is anchored to full-condition value.', async ({ page }) => {
    await startFarm(page);
    const office = await machineDossier(page);
    // The quote is read from records, with its honest empty state.
    const quote = office.getByRole('region', { name: 'Repair and resume' });
    await expect(
      quote.getByText(/No repair quote reported|Parts/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F-H1 - repairQuote aggregates any quote record and prints parts, labour, total and downtime, but it never reads the machine condition or the full-condition basis; the shop path prices against fullConditionValueCents while repair_machine charges the current resale basis, so at condition c the charge full*c*g/10000 is below the appraisal-basis uplift H*full*g/100 whenever c < 100*H and the desk shows no anchor to notice it',
    );
    await expect(office.getByText(/full-condition value/i)).toBeVisible();
    await expect(office.getByText(/condition factor/i)).toBeVisible();
    await expect(office.getByText(/net NAV/i)).toBeVisible();
  });

  test('Parts, labour and the condition change post once per job.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await machineDossier(page);
    await expect(
      office.getByRole('region', { name: 'Repair and resume' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F-M1 - the receipt is the generic turn receipt: no job receipt shows parts, labour and the condition change as one posting line, and repair_machine writes the condition/NAV uplift at job open (outOfService, future readyTick) instead of at the ready tick, so posting twice per job looks identical to posting once',
    );
    await expect(office.getByText(/posting line/i)).toBeVisible();
    await expect(office.getByText(/posted once/i)).toBeVisible();
    await expect(office.getByText(/settlement key|once-key/i)).toBeVisible();
  });

  test('Deferred upkeep applies a visible haircut.', async ({ page }) => {
    await startFarm(page);
    const office = await machineDossier(page);
    // Condition is published, so the machine card is honest about wear.
    await expect(office.getByText(/Condition/).first()).toBeVisible();
    test.fail(
      true,
      'gap: F-M2 - upkeep is one header number: there is no deferred list, no due window, no haircut and no NAV debt line, and assetDebtHaircutPct (0.1% per debt point, capped at 30%) is never applied, so deferring looks free',
    );
    await expect(office.getByText(/haircut/i)).toBeVisible();
    await expect(office.getByText(/-\$[\d,]+ value/i)).toBeVisible();
    await expect(office.getByText(/capped at 30%|30%/i)).toBeVisible();
  });

  test('Preventive work is gated by its due window.', async ({ page }) => {
    await startFarm(page);
    const office = await machineDossier(page);
    // Service hours and calibration stamps are already reported.
    await expect(
      office.getByRole('region', { name: 'Service marker' }),
    ).toBeVisible();
    await expect(
      office.getByRole('region', { name: 'Calibration' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F-L1 - the desk reports engine hours, next service hours and calibration due days, but dueWindowOpen has no live caller: the chore path accepts any upkeep id, there is no due-window gate card and no DUE_WINDOW_CLOSED refusal before the window opens',
    );
    await expect(office.getByText(/window opens on day/i)).toBeVisible();
    await expect(office.getByText(/not due yet/i)).toBeVisible();
  });

  test('A paper repair or a compounded NAV is flagged as a finding.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await machineDossier(page);
    await expect(
      office.getByRole('region', { name: /Dossier for/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F-H1/F-M1 - nothing holds a machinery row: repair_machine can raise NAV above its charge at low condition and books the uplift at open, while machinery value is condition-scaled, and neither a paper repair nor a compounded NAV is flagged',
    );
    await expect(office.getByText(/finding/i).first()).toBeVisible();
    await expect(
      office.getByRole('region', { name: /held|finding/i }).first(),
    ).toBeVisible();
    await expect(office.getByText(/net NAV/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or machine/job id appears as a primary label; the machine is named with its condition band.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('button', { name: /Select machine/ }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the machine card is keyed by id - the condition gauge is labelled "Condition <machine id>" with no band word - and no job surface is rendered',
    );
    await expect(
      office.getByText(/Condition .* (worn|fair|good|excellent)/i),
    ).toBeVisible();
    await expect(
      office.getByRole('button', {
        name: /Select machine .* (worn|fair|good|excellent)/i,
      }),
    ).toBeVisible();
  });

  test('The parts quantity is whole-number, defaulted to the shortfall, bounded by the job and the supplier, and unit-labelled; a missing delivery date reads "Date unavailable", not today.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await machineDossier(page);
    // The linked parts table is already published.
    await expect(
      office.getByRole('heading', { name: /Parts & attachments/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F-L4 - there is no parts-order wizard: orderParts is engine-only and the shop dialog sells catalog products, the "ordered" parts status is unreachable, so no quantity defaults to the shortfall, no supplier bound is shown and no delivery date can read "Date unavailable"',
    );
    const quantity = office.getByRole('spinbutton', { name: /quantity/i });
    await expect(quantity).toBeVisible();
    await expect(quantity).toHaveAttribute('step', '1');
    await expect(office.getByText(/unit price/i)).toBeVisible();
    await expect(office.getByText(/Date unavailable/i)).toBeVisible();
    await expect(office.getByText(/shortfall/i).first()).toBeVisible();
  });

  test('The quote shows parts, labour, the condition change and the book value after, anchored to full-condition value, before the repair is committed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await machineDossier(page);
    await expect(
      office.getByRole('region', { name: 'Repair and resume' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Repair & resume metrics carry no parts gap, no condition after and no book value after, and there is no repair commit dialog to show them before posting; the repair response does publish publishedQuoteCents, chargedQuoteCents, valueGainCents and netNavCents, so the divergence F-H1 describes is engine-visible but never surfaced',
    );
    await expect(office.getByText(/book value after/i)).toBeVisible();
    await expect(office.getByText(/condition \d+% → \d+%/i)).toBeVisible();
    await expect(office.getByText(/charged quote/i)).toBeVisible();
    await expect(office.getByText(/value gain/i)).toBeVisible();
  });

  test('The repair and parts-order dialogs end in an in-dialog receipt with the posting line and the waiting jobs.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await machineCare(page);
    // The wizard is the guided path into the machine form.
    await expect(office.getByText('1. Machine')).toBeVisible();
    await expect(office.getByText('2. Operation')).toBeVisible();
    await office.getByRole('button', { name: 'Review' }).click();
    await expect(office.getByText('Pick the workshop or sale operation.')).toBeVisible();
    test.fail(
      true,
      'gap: the wizard ends by opening the generic action form; there is no in-dialog receipt with a posting line, the waiting jobs or a "Machine card" return, and the parts consumed are not restated',
    );
    await expect(office.getByText(/posting line/i)).toBeVisible();
    await expect(office.getByText(/waiting job/i)).toBeVisible();
    await expect(
      office.getByRole('button', { name: /Machine card/i }),
    ).toBeVisible();
  });

  test('Both dialogs share one shell; a disabled option keeps its reason in text, Escape closes with focus return, and the mechanic picker groups availability.', async ({
    page,
  }) => {
    await startFarm(page);
    // The generic action shell already traps focus, closes on Escape and
    // restores the opener.
    await escapeClosesAndFocusReturns(page);
    const office = await machineCare(page);
    test.fail(
      true,
      'gap: the machine-care wizard picks machine and operation only - unavailable repairs are filtered out instead of kept with their reason, there is no mechanic picker grouped by availability (the repair schema takes a free workerId), and no repair dialog shell exists',
    );
    await expect(office.getByText(/mechanic/i).first()).toBeVisible();
    await expect(office.getByText(/Available|Busy|Off-shift/).first()).toBeVisible();
    await expect(office.getByText(/back day \d+/i).first()).toBeVisible();
  });

  test('At 360 px the parts list and quote breakdown do not overflow horizontally, and an axe scan of the job card dialog reports no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await machineDossier(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no job card dialog with a parts list or quote breakdown to measure; only the Equipment desk dossier can be checked',
    );
    await expect(office.getByText(/quote breakdown/i)).toBeVisible();
  });

  test('A test names the behaviour: with 2 of 4 parts on hand, Complete is disabled, the footer names the shortfall, and it enables when the order arrives.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await machineCare(page);
    // The machine list already publishes each machine and its condition.
    await expect(office.getByText(/Pick the machine or implement/)).toBeVisible();
    await expect(office.getByText(/%$/).first()).toBeVisible();
    test.fail(
      true,
      'gap: F-L4 - no job with a partial parts count can be opened: the wizard has no parts list, no Complete control and no order flow, so the shortfall footer and the enable-on-delivery cannot be observed',
    );
    await expect(office.getByText(/2 of 4|on hand \/ \d+ required/)).toBeVisible();
    const complete = office.getByRole('button', { name: /Complete/ });
    await expect(complete).toBeDisabled();
    await expect(complete).toHaveAccessibleName(/needs \d+ more/i);
    await expect(office.getByRole('button', { name: /Order parts/ })).toBeVisible();
  });
});
