import type { Locator, Page } from '@playwright/test';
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
 * Consequence audit: dairy cow and milk - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Animals desk dairy page (lactation, SCC,
 * tank), the milking card, the bulk tank card, the component card, the health
 * board, the dry-off and rebreeding card, and the milk sale gate.
 *
 * Analysis (Partially supported): the Dairy desk already gives each herd a
 * tank gauge with engine marks, a dump-share readout, a milk sale gate,
 * parlour session counts and a withdrawal line, but the permanent cost of a
 * missed milking, SCC bands and grade discounts, the dry-off card, a
 * deliberate dump, and commingled-tank spread are missing.
 */
const prompt = loadPrompt('consequences/animals/03-dairy-cow-and-milk.md');

/** The farm office with the Dairy desk open. */
async function dairyDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Dairy');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open one Dairy action and return its dialog. */
async function dairyAction(page: Page, name: string): Promise<Locator> {
  const dairy = await dairyDesk(page);
  await dairy.getByRole('button', { name, exact: true }).first().click();
  return page.getByRole('dialog').last();
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The milking card shows the permanent yield loss from a missed session, and a double session does not restore it.', async ({
    page,
  }) => {
    await startFarm(page);
    const dairy = await dairyDesk(page);
    await expect(dairy.getByText('Milk room').first()).toBeVisible();
    // The desk is honest about an unreported tank rather than showing 0.
    await expect(dairy.getByText('Milk not reported')).toBeVisible();
    test.fail(
      true,
      'gap: the parlour row shows done/due and missed, but the permanent loss from missedMilkingFactor and the "a double session cannot repay it" rule never reach the player',
    );
    await expect(dairy.getByText(/permanent (yield )?loss/i)).toBeVisible();
    await expect(dairy.getByText(/double session/i)).toBeVisible();
  });

  test('Tank temperature comes from the engine\'s head-weighted reading and a caller-supplied reading cannot clear it.', async ({
    page,
  }) => {
    await startFarm(page);
    const dairy = await dairyDesk(page);
    // No control anywhere lets the player type the tank temperature.
    await expect(
      dairy.getByRole('textbox', { name: /tank temperature/i }),
    ).toHaveCount(0);
    await expect(dairy.getByText(/bulk tank/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: with no tank bound the head-weighted temperature is not shown at all; the cooler capacity the observation carries is never displayed either',
    );
    await expect(
      dairy.getByRole('img', { name: /Bulk tank .*°C/ }),
    ).toBeVisible();
    await expect(dairy.getByText(/safe band/i)).toBeVisible();
  });

  test('A mastitis case raises SCC, starts a withdrawal and discounts the commingled load.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await dairyAction(page, 'Treat mastitis');
    // The verb exists and targets the herd without a typed id.
    await expect(action.getByRole('heading', { name: 'Treat mastitis' })).toBeVisible();
    await expect(action.getByLabel('Target')).toContainText('H-001');
    test.fail(
      true,
      'gap: SCC is a bare number with no band, no mastitis threshold and no link to the mastitis count; the grade and its discount factors are not published on the desk',
    );
    await expect(action.getByText(/SCC/i)).toBeVisible();
    await expect(action.getByText(/grade discount|discount/i)).toBeVisible();
  });

  test('The dump notice appears before the full-dump threshold and names the enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    const dairy = await dairyDesk(page);
    // The desk keeps a dump-share chip even before a tank exists.
    await expect(dairy.getByText(/Dumping/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no dump notice and no dump verb - tankDumpNotice exists in the engine but the catalog offers no deliberate dump, so the loss cannot be acted on',
    );
    await expect(dairy.getByText(/dump notice/i)).toBeVisible();
    await expect(dairy.getByRole('button', { name: /dump/i })).toBeVisible();
  });

  test('A held or warm load is refused or discounted at every milk outlet.', async ({
    page,
  }) => {
    await startFarm(page);
    const dairy = await dairyDesk(page);
    await expect(dairy.getByText(/Withdrawal/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no milk sale gate or outlet list is rendered without a milking herd, and the hold/temperature discount factors never reach the player',
    );
    await expect(
      dairy.getByRole('region', { name: /milk (sale )?gate|outlets/i }),
    ).toBeVisible();
    await expect(dairy.getByText(/held|warm/i).first()).toBeVisible();
  });

  test('Dry-off and rebreeding read persisted clocks and cannot be skipped for free.', async ({
    page,
  }) => {
    await startFarm(page);
    const dairy = await dairyDesk(page);
    // The dry-off verb exists in the action list.
    await expect(dairy.getByText('Dry off a cow', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: dry-off has no clock, no days-in-milk row and no rebreeding window on the desk, so neither cost can be read before it is skipped',
    );
    await expect(dairy.getByText(/days in milk/i)).toBeVisible();
    await expect(dairy.getByText(/rebreed/i)).toBeVisible();
  });

  test('A replacement cow inherits no phantom premium from the culled cow.', async ({
    page,
  }) => {
    await startFarm(page);
    const dairy = await dairyDesk(page);
    await expect(dairy.getByText('Milk room').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no cull/replace surface, so no premium attribution is shown or cleared',
    );
    await expect(dairy.getByText(/replacement/i).first()).toBeVisible();
    await expect(dairy.getByText(/inherits no premium/i)).toBeVisible();
  });

  test('The treatment dialog shows the product, the withdrawal days and the milk to be discarded before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await dairyAction(page, 'Treat mastitis');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the treatment dialog is a generic tool form - no product picker, no withdrawal days and no milk to be discarded before confirm',
    );
    await expect(action.getByLabel(/product/i)).toBeVisible();
    await expect(action.getByText(/withdrawal/i)).toBeVisible();
    await expect(action.getByText(/discard/i)).toBeVisible();
  });

  test('The milk ticket receipt shows litres, grade, discount and cash, and a refusal keeps the temperature and the release action on screen.', async ({
    page,
  }) => {
    await startFarm(page);
    const dairy = await dairyDesk(page);
    await expect(dairy.getByText('Milk not reported')).toBeVisible();
    test.fail(
      true,
      'gap: no milk ticket or receipt is reachable, so litres, grade, discount and cash never appear together, and a refusal cannot keep the temperature and release action',
    );
    await expect(dairy.getByText(/litres/i)).toBeVisible();
    await expect(dairy.getByText(/^grade/i)).toBeVisible();
    await expect(dairy.getByText(/cash/i)).toBeVisible();
  });

  test('Tank temperature is a read-only engine value with its unit and band; no control lets the player type it.', async ({
    page,
  }) => {
    await startFarm(page);
    const dairy = await dairyDesk(page);
    // The read-only half is true today: there is no tank-temperature control.
    await expect(
      dairy.getByRole('textbox', { name: /tank temperature/i }),
    ).toHaveCount(0);
    await expect(
      dairy.getByRole('spinbutton', { name: /tank temperature/i }),
    ).toHaveCount(0);
    test.fail(
      true,
      'gap: the engine value itself is not shown with its unit and band when no tank is bound, so only the absence of a control can be verified',
    );
    await expect(
      dairy.getByRole('img', { name: /Bulk tank .*°C/ }),
    ).toBeVisible();
    await expect(dairy.getByText(/safe band/i)).toBeVisible();
  });

  test('The dairy page at 360 px has no horizontal overflow and 44 px action targets.', async ({
    page,
  }) => {
    await startFarm(page);
    const dairy = await dairyDesk(page);
    await noOverflow360(page, { dialog: true });
    const short = await dairy.locator('button:visible').evaluateAll((all) =>
      all
        .map((button) => Math.round(button.getBoundingClientRect().height))
        .filter((height) => height > 0 && height < 44),
    );
    test.fail(
      true,
      'gap: the dairy action buttons are size="sm" at 28 px, below the 44 px touch target',
    );
    expect(short, 'every visible action target is at least 44 px').toEqual([]);
  });

  test('Axe reports no serious/critical violations with the treatment and dump dialogs open.', async ({
    page,
  }) => {
    await startFarm(page);
    await dairyAction(page, 'Treat mastitis');
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no dump dialog to open; no dump verb exists',
    );
    await expect(page.getByRole('button', { name: /dump/i })).toBeVisible();
  });
});
