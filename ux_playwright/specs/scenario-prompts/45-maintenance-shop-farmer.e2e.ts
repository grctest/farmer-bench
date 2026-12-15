import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Maintenance-shop farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an Equipment desk on the farmstead map; a
 * machine card with condition, hours and service countdown; a shop bench with
 * bays; a parts shelf with ETAs; a service planner; a repair job card with
 * quote, downtime and paused orders; a breakdown banner; a fleet value panel;
 * a season maintenance summary; suggestion cards and journal/inbox lines.
 *
 * Analysis (Partially supported): the Equipment desk already carries a deep
 * machine dossier (condition, fuel, service marker, calibration board, repair
 * quote, resume plan, parts and attachments, booking calendar, shop quote
 * comparison and an auction dependency check), a Workshop action group and a
 * two-step Machine care wizard; but there is no parts shelf with stock and
 * ETA, no evening service planner, no bay-based shop bench, no breakdown
 * banner, no fleet value panel with resale and NAV, no preventive-versus-
 * reactive season summary, and no repair receipt that reconciles the quote to
 * the posting.
 */
const prompt = loadPrompt('scenario-prompts/45-maintenance-shop-farmer.md');

/** The Equipment desk with the first machine's dossier open. */
async function machineDossier(page: import('@playwright/test').Page) {
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('region', { name: 'Equipment fleet summary' }),
  ).toBeVisible();
  await office.getByRole('button', { name: /^Select machine / }).first().click();
  await expect(office.getByRole('region', { name: /^Dossier for/ })).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every machine card shows condition, engine hours, service countdown and grounded state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Equipment fleet summary' }),
    ).toBeVisible();
    // The machine rows really do show the condition gauge...
    await expect(
      office.getByRole('progressbar', { name: /^Condition / }).first(),
    ).toBeVisible();
    // ...but hours, the service countdown and the grounded state are not on
    // the card: hours and service live in the dossier after selecting a
    // machine, and "grounded" is a Down badge shown only when already down.
    test.fail(
      true,
      'gap: a machine row shows only the condition gauge - engine hours and the service countdown appear only in the selected machine dossier, and a healthy machine has no grounded/not-grounded state at all',
    );
    await expect(
      office.getByRole('button', { name: /grounded|service due/i }),
    ).toBeVisible();
  });

  test('Parts show on-hand stock, incoming quantity and ETA before an order is placed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await machineDossier(page);
    const parts = office.getByRole('region', { name: 'Parts and attachments' });
    await expect(parts).toBeVisible();
    test.fail(
      true,
      'gap: the parts panel is a static asset table (asset, kind, condition, value); on-hand stock, incoming quantity and ETA are never shown, and there is no parts-order dialog',
    );
    await expect(
      parts.getByRole('columnheader', { name: /on hand|incoming|ETA/i }),
    ).toBeVisible();
  });

  test('A repair preview lists the work orders that will pause and the downtime in days.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await machineDossier(page);
    const repair = office.getByRole('region', { name: 'Repair and resume' });
    await expect(repair).toBeVisible();
    test.fail(
      true,
      'gap: there is no repair preview dialog - the panel shows a downtime quote only when a repair record exists, and it lists no work orders that will pause',
    );
    await expect(
      repair.getByRole('heading', { name: /paused orders/i }),
    ).toBeVisible();
    await expect(repair.getByText(/downtime/i).first()).toBeVisible();
  });

  test('The job ticket reconciles the quote against the posted cash line by line.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Equipment fleet summary' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no job ticket exists - a repair shows parts/labour/total as a static quote with no posted-cash lines to reconcile against',
    );
    const ticket = office.getByRole('region', { name: 'Job ticket' });
    await expect(ticket).toBeVisible();
    await expect(ticket.getByText(/parts/i).first()).toBeVisible();
    await expect(ticket.getByText(/labour/i).first()).toBeVisible();
    await expect(ticket.getByText(/posted/i).first()).toBeVisible();
  });

  test('The fleet value panel shows resale and NAV from engine values with their basis.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await machineDossier(page);
    // The dossier publishes the engine resale quote when one exists...
    const resale = office.getByText('Resale value');
    if (await resale.isVisible().catch(() => false)) {
      await expect(resale).toBeVisible();
    }
    // ...but there is no fleet value panel, and no NAV line with its basis.
    test.fail(
      true,
      'gap: resale is one dossier row per machine; there is no fleet value panel and no NAV contribution line with its valuation basis',
    );
    await expect(office.getByRole('region', { name: 'Fleet value' })).toBeVisible();
  });

  test('A sale preview names every order that depends on the machine.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await machineDossier(page);
    const auction = office.getByRole('region', { name: 'Auction check' });
    await expect(auction).toBeVisible();
    // It does report dependent orders and fields as counts and ids...
    await expect(auction.getByText('Dependent orders')).toBeVisible();
    test.fail(
      true,
      'gap: the auction check reports a count and field ids, not each dependent order, and there is no sale preview dialog that names them before confirm',
    );
    await expect(
      auction.getByRole('list', { name: /dependent orders/i }),
    ).toBeVisible();
  });

  test('Any value the engine does not publish - a future quote, a resale after damage - shows an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await machineDossier(page);
    await expect(office.getByRole('region', { name: /^Dossier for/ })).toBeVisible();
    test.fail(
      true,
      'gap: unpublished machine values (a resale after damage, a future repair quote) are silently omitted from the dossier instead of being named as unavailable',
    );
    await expect(office.getByText(/resale after damage|future quote/i)).toBeVisible();
  });

  test('Every machine and part is a picker with a human label and its context (condition, hours, on hand, ETA); no raw id or tool name appears in the order, service or repair dialog.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const first = office.getByRole('button', { name: /^Select machine / }).first();
    await expect(first).toBeVisible();
    // The fleet rows are labelled "Select machine <raw machine id>", and the
    // parts table names parts by raw id.
    await expect(first).toHaveAccessibleName(/utility_tractor_75|machine/);
    test.fail(
      true,
      'gap: machine and part pickers are labelled with raw engine ids ("Select machine utility_tractor_75"), with no condition, hours, on-hand or ETA context',
    );
    await expect(
      office.getByRole('button', { name: /^Select machine [^_]+ - / }),
    ).toBeVisible();
  });

  test('Parts quantity is a bounded whole number defaulted to the shortfall, and the dialog shows unit cost, total and cash after before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Equipment fleet summary' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no parts-order dialog, so no bounded quantity, no shortfall default and no unit cost/total/cash-after block',
    );
    const quantity = office.getByRole('spinbutton', { name: /quantity/i });
    await expect(quantity).toBeVisible();
    await expect(quantity).toHaveAttribute('max');
    await expect(office.getByText(/cash after/i).first()).toBeVisible();
  });

  test('The repair preview lists the paused work orders and downtime next to the quote, and the receipt reconciles each quote line with the posted cash.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await machineDossier(page);
    const repair = office.getByRole('region', { name: 'Repair and resume' });
    await expect(repair).toBeVisible();
    test.fail(
      true,
      'gap: no repair preview or in-dialog receipt exists; the panel has neither a paused-order list nor posted-cash lines beside the quote',
    );
    const receipt = office.getByRole('region', { name: /Repair receipt/ });
    await expect(receipt).toBeVisible();
    await expect(receipt.getByText(/quote/i).first()).toBeVisible();
    await expect(receipt.getByText(/posted/i).first()).toBeVisible();
  });

  test('A grounded machine says why in words, and the resume path is one action from the banner.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Equipment fleet summary' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no breakdown banner - a down machine shows only a "Down" badge, no plain-language cause, and no resume action from the badge',
    );
    const banner = office.getByRole('region', { name: 'Breakdown' });
    await expect(banner).toBeVisible();
    await expect(banner.getByText(/because|cause/i).first()).toBeVisible();
    await expect(banner.getByRole('button', { name: /resume|repair/i }).first()).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names the quote-versus-posting reconciliation.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    test.fail(
      true,
      'gap: no receipt reconciles the repair quote against the posted cash, so no test can name that reconciliation',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByText(/quote.*post|posted.*quote/i),
    ).toBeVisible();
  });
});
