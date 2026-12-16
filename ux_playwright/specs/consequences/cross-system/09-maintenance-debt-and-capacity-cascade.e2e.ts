import type { Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Maintenance debt and capacity cascade - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Equipment desk fleet list, the machine
 * care wizard, the parts and shop card, the work-order queue, the capacity
 * panel and the Finance desk upkeep marker.
 *
 * Analysis (Partially supported): the Equipment desk already has a fleet list
 * with condition gauges, a machine dossier with hours, service, fuel and
 * resale, repair quotes, parts, a booking calendar, calibration stamps,
 * auction impact and a guided machine-care wizard, and Work Orders shows
 * paused orders with a TTL; but there is no upkeep-debt card, no parts
 * back-order panel, no capacity panel that names the starved enterprise and no
 * repair-or-replace comparison showing the condition after.
 *
 * Results (prompt_results/consequences/cross-system/09-maintenance-debt-and-capacity-cascade):
 * gates 8/10 pass (7 and 8 fail on F09-01/F09-02); findings 1 high (F09-01),
 * 1 medium (F09-02), 1 low (F09-03).
 */
const prompt = loadPrompt('consequences/cross-system/09-maintenance-debt-and-capacity-cascade.md');

/** The Equipment desk with its fleet summary visible. */
async function fleet(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('region', { name: 'Equipment fleet summary' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every machine shows condition, hours, service state, calibration and fuel.', async ({
    page,
  }) => {
    const office = await fleet(page);
    await office.getByRole('button', { name: /^Select machine/ }).first().click();
    await expect(
      office.getByRole('region', { name: /^Dossier for/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the fleet row shows condition and down/repair badges only - hours, service state, calibration and fuel appear after selecting a machine, and there is no hazard band',
    );
    await expect(office.getByText(/fuel reserve/i)).toBeVisible();
    await expect(office.getByText(/hazard/i).first()).toBeVisible();
  });

  test('A breakdown pauses the affected order and gates both units with no phantom slot.', async ({
    page,
  }) => {
    const office = await fleet(page);
    test.fail(
      true,
      'gap: the work-order queue never names the gating machine pair or shows the slot reconciled as gone - the paused rail has no link to the machine that blocks it; source confirms both pair halves gate the order and capacity derives from serviceable machines only',
    );
    await expect(office.getByText(/paused order/i)).toBeVisible();
    await expect(office.getByText(/implement/i).first()).toBeVisible();
  });

  test('Repair is once-only and shows its residual condition loss.', async ({
    page,
  }) => {
    const office = await fleet(page);
    test.fail(
      true,
      'gap: F09-01 - repairQuote sums linked quote records with no completion key, so a second completion has no stated effect and no residual condition is shown; the direct repair also prices from the pre-repair resale basis, collapsing toward 1 cent at low condition',
    );
    await expect(office.getByText(/residual condition/i)).toBeVisible();
    await expect(office.getByText(/already settled|once/i).first()).toBeVisible();
  });

  test('Deferred-upkeep debt respects its cap and carries across the year boundary.', async ({
    page,
  }) => {
    const office = await fleet(page);
    test.fail(
      true,
      'gap: there is no upkeep-debt card: nothing shows weeks accrued, the posted amount, the yearly cap, the carryover marker or the weekly postings - the engine caps accrual at 53 weeks a year and keeps the postings in the ledger',
    );
    await expect(office.getByText(/deferred upkeep/i)).toBeVisible();
    await expect(office.getByText(/53 weeks|yearly cap/i).first()).toBeVisible();
  });

  test('Repair, resale and collateral all read the same condition and history.', async ({
    page,
  }) => {
    const office = await fleet(page);
    test.fail(
      true,
      'gap: the repair quote, auction preview and collateral view are not shown against one condition figure with a residual-at-resale line - F09-02 also lets Night service restore condition to 100 for a flat fee',
    );
    await expect(office.getByText(/condition at resale/i)).toBeVisible();
  });

  test('The capacity panel names which enterprise is starved by a missing slot.', async ({
    page,
  }) => {
    const office = await fleet(page);
    test.fail(
      true,
      'gap: the capacity board counts slots only - the fairness chips read queued orders, not the enterprise starved by a missing machine, crew or truck slot',
    );
    await expect(office.getByText(/starved/i)).toBeVisible();
  });

  test('Machine and part fields are pickers over the fleet and the open job; no machine or part id is typed.', async ({
    page,
  }) => {
    const office = await fleet(page);
    test.fail(
      true,
      'gap: the parts card lists linked part records with no picker bounded to the open job and no back-order days',
    );
    await expect(
      office.getByRole('combobox', { name: /part/i }),
    ).toBeVisible();
  });

  test('The repair quote shows condition before and after, parts, labour, downtime and net NAV effect for shop and dealer on one card.', async ({
    page,
  }) => {
    const office = await fleet(page);
    test.fail(
      true,
      'gap: the shop-compare table is vendor, total and days only - no condition before/after, residual resale, net NAV effect or downtime difference',
    );
    await expect(office.getByText(/net NAV effect/i)).toBeVisible();
    await expect(office.getByText(/downtime/i).first()).toBeVisible();
  });

  test("The receipt reconciles to the quote or shows the delta with its record id, and the order's resumed or paused state is on it.", async ({
    page,
  }) => {
    const office = await fleet(page);
    test.fail(
      true,
      'gap: no repair receipt reconciles against its frozen quote or reports whether the order resumed',
    );
    await expect(office.getByText(/reconciles to the quote/i)).toBeVisible();
    await expect(office.getByText(/resumed|paused/i).first()).toBeVisible();
  });

  test('The upkeep amount is bounded by the yearly cap and the card states what carries into next year.', async ({
    page,
  }) => {
    const office = await fleet(page);
    test.fail(
      true,
      'gap: no upkeep card states its yearly cap or the amount that carries - the only Upkeep text is a generic plan field from a record',
    );
    await expect(office.getByText(/yearly cap/i)).toBeVisible();
    await expect(office.getByText(/carries/i).first()).toBeVisible();
  });

  test('The fleet list and quote card fit 360 px without horizontal overflow; axe reports no serious or critical violations.', async ({
    page,
  }) => {
    await fleet(page);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
