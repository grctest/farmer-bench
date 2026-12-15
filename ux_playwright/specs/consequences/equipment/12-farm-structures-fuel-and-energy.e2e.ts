import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../../support/probes.ts';

/**
 * Farm structures, fuel and energy - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Homestead desk structure cards, the fuel
 * board, the power panel (generation, load, outage banner, generator reserve),
 * the protected-cultivation climate card, the incident center, and the market
 * desk for stored lots.
 *
 * Analysis (Partially supported): fuel, the power seam, energy export, bin risk
 * and incident response are each genuinely strong, but they live on four
 * different desks with no Homestead structure ledger, no storm-protection
 * comparison before an event, no fuel grade or contamination surface, and no
 * commit path from the fuel board.
 */
const prompt = loadPrompt('consequences/equipment/12-farm-structures-fuel-and-energy.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Storm and flood exposure, with the protection comparison, is shown before the event.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    // Storm damage and flood protection are already readouts on the structure,
    // honest when the engine has no value.
    await expect(
      office.getByText(/Storm damage not published|storm \d+%/).first(),
    ).toBeVisible();
    await expect(
      office
        .getByText(/Flood protection not published|flood protected|not flood protected/)
        .first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: storm and flood are readouts on the structure; no card compares forecast exposure with sandbag cost before the event, and the structure ledger is split across Storage, Security, Equipment and Water',
    );
    await expect(office.getByText(/protection comparison/i).first()).toBeVisible();
  });

  test('Fuel reserve and grade are visible on the fuel board and at each machine.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Fuel', { exact: true }).first()).toBeVisible();
    await expect(office.getByText(/Yard tank/)).toBeVisible();
    // A machine tank keeps its reserve as an unreachable floor, stated.
    await expect(
      office.getByText(/A machine tank keeps its reserve as an unreachable floor/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: reserve is shown, but grade is invisible - the only grade surface is a winter-diesel badge on power assets, with no grade select, contamination state or machine-level grade',
    );
    await expect(office.getByText(/diesel grade/i).first()).toBeVisible();
  });

  test('An outage shows which automation is at risk and whether the generator can cover it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Grid & backup' }),
    ).toBeVisible();
    await expect(office.getByText('Installed power')).toBeVisible();
    await expect(office.getByText('Fuel on hand')).toBeVisible();
    // When a power seam is published the panel names the automation load and
    // the paused automation; otherwise it says so honestly.
    await expect(
      office
        .getByText(/Automation load/)
        .or(office.getByText(/no power seam/))
        .first(),
    ).toBeVisible();
  });

  test("A failed structure's contents are itemised as saved or lost.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const inspect = office
      .getByRole('button', { name: /^Inspect structure / })
      .first();
    await inspect.click();
    // The structure detail does list its lots with quantity and moisture.
    await expect(office.getByText(/Lots in /).first()).toBeVisible();
    test.fail(
      true,
      "gap: the structure detail lists the lots inside, but no failed-structure card itemises them as saved or lost when the bin heats or fails",
    );
    await expect(office.getByText(/saved or lost/i).first()).toBeVisible();
  });

  test('A fence failure reaches livestock escape and predation through the asset state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Infrastructure watch', { exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the fence is one asset row - no escape or predation consequence is carried from its state, because gates live on Security and predation on Animals with no shared state',
    );
    await expect(office.getByText(/escape risk/i).first()).toBeVisible();
  });

  test('Repair, cleanup, fuel and energy entries reconcile once in the ledger.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('NAV breakdown')).toBeVisible();
    await expect(office.getByText('Year boundary')).toBeVisible();
    test.fail(
      true,
      'gap: the NAV breakdown is bucket totals - no repair, cleanup, fuel or energy lines settle once where the player can read them',
    );
    await expect(office.getByText(/fuel/i).first()).toBeVisible();
  });

  test('No raw structure id (`grain_bin_hopper`, `fuel_tank`), tool name or JSON appears on a player surface; the structure is named in words.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    await expect(
      office.getByText(/Grain bin \(hopper\)|No storage structures/).first(),
    ).toBeVisible();
    await plainLanguage(page);
    test.fail(
      true,
      'gap: structures are named in words, but their raw ids also print inline (row, detail and meter labels) outside any disclosure',
    );
    await expect(office.getByText(/only in a disclosure/i).first()).toBeVisible();
  });

  test('Fuel litres, parts and repair cost are bounded, unit-labelled and defaulted; an unpublished value reads "not published", not 0.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Fuel', { exact: true }).first()).toBeVisible();
    // Already honest about missing numbers...
    await expect(
      office.getByText(/Not published - no yard tank capacity\.|Yard tank \d+ L/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the fuel board is read-only - no litres, parts or repair-cost input exists to bound, label or default; only the delivery estimate is computed',
    );
    await expect(office.getByText(/unit-labelled/i).first()).toBeVisible();
  });

  test('The repair and fuel dialogs show the deal (cost, condition gain or exposure reduction, cash before → after) before Confirm and end in a receipt with "Do another".', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Fuel', { exact: true }).first()).toBeVisible();
    // The delivery review already previews litres and cost.
    await expect(office.getByText('Delivery review')).toBeVisible();
    test.fail(
      true,
      'gap: the board previews a delivery but has no Order diesel button - the commit path is the generic Order supplies verb elsewhere - and no fuel receipt with "Do another"',
    );
    await expect(office.getByRole('button', { name: /order diesel/i })).toBeVisible();
  });

  test('The outage dialog is 360 px overflow-free and axe serious/critical clean, and reserve versus load reads without the gauge.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Grid & backup' }),
    ).toBeVisible();
    // The desk as shipped must be clean and fit a phone width.
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: reserve is hours and nights while outage days sit in a separate line - the "reserve 8% vs outage day 2" comparison is never made in one sentence, independent of the gauge',
    );
    await expect(office.getByText(/reserve .*outage|outage .*reserve/i).first()).toBeVisible();
  });
});
