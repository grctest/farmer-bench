import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openAction, openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Combines and headers - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Equipment desk combine/header pairing
 * card, the machine settings panel (concave, fan, rotor, sieve), the harvest
 * dashboard (field, tank, truck, bin), the unload action, the storage and
 * drying desk, the repair shop and the grain lot card.
 *
 * Analysis (Partially supported): the harvest order accepts a machine,
 * operator, header and combine settings with an engine dry run, and the desk
 * already shows header/loss rows, tank and fuel readings, field conditions, a
 * booking board and repair with order resume, but there is no harvest dashboard
 * tying field, tank, truck and bin together, no curated unload action, no
 * per-setting loss/dockage preview and no wet-holding clock on the lot card.
 */
const prompt = loadPrompt('consequences/equipment/04-combines-and-headers.md');

/** Select the first machine of a kind and return the office dialog. */
async function selectMachine(page: import('@playwright/test').Page, kind: RegExp) {
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await office
    .getByRole('button', { name: new RegExp(`^Select machine .*${kind.source}`, "i") })
    .first()
    .click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A header mismatch is refused before dispatch with the crop scope named.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await selectMachine(page, /Combine/);
    // The pairing surfaces exist: header/loss rows and the configure verbs.
    await expect(office.getByRole('region', { name: 'Header and loss' })).toBeVisible();
    await expect(
      office.getByText(
        /No header width, loss or combine settings reported\.|Header width|Header loss/,
      ).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the header is a generic select in the harvest form with no crop-scope filter; scope is validated only when the configure tool runs, and no pairing card names the crop before dispatch',
    );
    await expect(office.getByText(/crop scope/i).first()).toBeVisible();
  });

  test('Combine settings show expected loss and dockage before harvest.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await selectMachine(page, /Combine/);
    await expect(office.getByRole('region', { name: 'Header and loss' })).toBeVisible();
    test.fail(
      true,
      'gap: headerLoss lists whatever setting keys the machine reports after the fact; there is no per-setting expected loss or dockage estimate before harvest',
    );
    await expect(office.getByText(/dockage/i).first()).toBeVisible();
  });

  test('The dashboard shows tank, truck and bin capacity together, and a pause names the blocking cause.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await selectMachine(page, /Combine/);
    // The tank fields are published on the machine card; the booking board is
    // there too - but on separate cards, not one dashboard.
    await expect(office.getByText(/grainTank/i).first()).toBeVisible();
    await expect(
      office.getByRole('region', { name: 'Booking board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: field acres left, tank level, truck positions and bin free space never appear together, and no pause banner beside harvest names the blocking cause and the next action',
    );
    await expect(office.getByText(/blocking cause/i).first()).toBeVisible();
  });

  test('Moisture and wet holding are per lot and reach drying cost and buyer grade.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    await expect(office.getByText('Lot passport')).toBeVisible();
    test.fail(
      true,
      'gap: wet hours appear only on storage lot rows and the lot passport; no single lot card ties moisture and wet holding to a drying cost and the buyer grade',
    );
    await expect(office.getByText(/drying cost/i).first()).toBeVisible();
  });

  test('Rock ingestion posts damage, downtime and repair once.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await selectMachine(page, /Combine/);
    const repair = office.getByRole('region', { name: 'Repair and resume' });
    await expect(repair).toBeVisible();
    await expect(
      repair.getByText(/Downtime|No repair quote reported/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a rock strike appears only as a journal alert; no receipt posts damage, downtime and repair once, and the repair quote carries parts, labour, total and days only',
    );
    await expect(repair.getByText(/rock/i).first()).toBeVisible();
  });

  test('Lot creation and sale reconcile once in the ledger.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('NAV breakdown')).toBeVisible();
    await expect(office.getByText('Year boundary')).toBeVisible();
    test.fail(
      true,
      'gap: the NAV breakdown shows bucket totals, not grain-lot creation and sale lines that can be read as settling once',
    );
    await expect(office.getByText(/grain lot/i).first()).toBeVisible();
  });

  test('Combine and header are pickers, and a header outside the crop scope is disabled with the crop named.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided machine care' }).click();
    await expect(office.getByText('Pick the machine or implement.')).toBeVisible();
    await expect(
      office.getByRole('button', { name: /combine|header/i }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the fleet picker lists machines, but the header picker in the harvest form is a generic field with no crop-scope filter and no disabled row carrying the crop name',
    );
    await expect(
      office.getByText(/not compatible|out of scope|wrong crop/i).first(),
    ).toBeVisible();
  });

  test('Every setting is bounded, has a preset default, and shows its expected loss and dockage as labelled estimates before harvest.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await selectMachine(page, /Combine/);
    await expect(office.getByRole('region', { name: 'Header and loss' })).toBeVisible();
    test.fail(
      true,
      'gap: the settings are raw bounded numbers in the form with no preset default, and headerLoss reads them only after the fact - no expected loss or dockage is labelled as an estimate before harvest',
    );
    await expect(office.getByText(/balanced|aggressive|gentle/i).first()).toBeVisible();
  });

  test('The harvest dialog shows tank and destination capacity before dispatch, and the receipt shows the lot\'s quantity, moisture and grade.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await selectMachine(page, /Combine/);
    await expect(office.getByText(/grainTank/i).first()).toBeVisible();
    test.fail(
      true,
      "gap: the harvest action dialog carries no tank or destination capacity, and its shared receipt shows money lines only - not the lot's quantity, moisture and grade",
    );
    await expect(office.getByText(/destination capacity/i).first()).toBeVisible();
  });

  test('The harvest dashboard fits 360 px without horizontal overflow; axe reports no serious or critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await selectMachine(page, /Combine/);
    await expect(office).toBeVisible();
    // The combine dossier must be clean and fit a phone width today.
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no harvest dashboard to lay out; field, tank, truck and bin are separate cards on separate desks',
    );
    await expect(office.getByText(/harvest dashboard/i).first()).toBeVisible();
  });

  test('Moisture and wet holding are per lot on the receipt and reach the drying cost.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'harvest');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the harvest receipt is the shared money-line ticket - it shows no per-lot moisture or wet holding and no drying cost',
    );
    await expect(action.getByText(/wet holding/i).first()).toBeVisible();
    await expect(action.getByText(/drying cost/i).first()).toBeVisible();
  });
});
