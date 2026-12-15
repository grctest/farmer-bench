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
 * Fuel that actually gates and costs - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Fuel card on the Machinery desk (yard
 * tank, machine tanks, burn forecast, delivered price), the work-order pause
 * card, the ledger strip, and the journal.
 *
 * Analysis (Partially supported): the engine burns diesel from real tanks,
 * enforces the 5 L reserve by pausing dry orders, prices bulk deliveries and
 * posts fuel expense, and the Machinery desk now carries a real Fuel card, but
 * the refuel form is still an unbounded generic schema form with no tier
 * ladder, delivery-day quote or reconciliation, and no burn forecast or
 * automation draw reaches the player.
 */
const prompt = loadPrompt('extra-prompts/interaction/12-fuel-reserve-gating-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A work order does not dispatch on an empty tank; it pauses with a refuel action and resumes after fuel.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Fuel', { exact: true }).first()).toBeVisible();
    // The card already states the pause rule for the reserve floor.
    await expect(
      office.getByText(
        /A machine tank keeps its reserve as an unreachable floor; field work pauses when only the reserve is left\./,
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the pause/refuel row renders only when an order is already held; no seeded dry-tank scenario drives the gate, and no resume-after-fuel receipt exists',
    );
    await expect(office.getByRole('button', { name: 'Refuel' })).toBeVisible();
    await expect(office.getByText(/resumes? after (the )?fuel/i)).toBeVisible();
  });

  test("Each operation's tank draw matches the litres reported, and the machine row shows the tank after.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Fuel', { exact: true }).first()).toBeVisible();
    // Machine rows already show the tank and usable litres.
    await expect(
      office.getByText(/tank \d+.*usable \d+ L|No machine tank readings published/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: machine rows show tank and usable litres, but no per-operation draw or tank-after figure',
    );
    await expect(office.getByText(/drew \d+ L|litres burned/i)).toBeVisible();
  });

  test('A refuel order posts its quoted delivered cost and lands the litres on the stated day and tank.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Fuel', { exact: true }).first()).toBeVisible();
    await expect(office.getByText('Delivery review')).toBeVisible();
    test.fail(
      true,
      'gap: refuel opens the generic action form; there is no in-dialog receipt tying the posted cost to the delivery day and the tank (the receipt stage shows at most four *Cents lines)',
    );
    await expect(office.getByText(/Ordered \d+ L at/)).toBeVisible();
  });

  test("The scheduler's posted fuel cost reconciles with litres burned and the delivered price, or the mismatch is shown.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Fuel', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no reconciliation strip compares litres burned, price used and posted cost; only a pre-delivery estimate is shown',
    );
    await expect(office.getByText(/posted cost/i)).toBeVisible();
  });

  test('The reserve is either enforced by gating or clearly labelled as a recommended floor.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Fuel', { exact: true }).first()).toBeVisible();
    // The card states that the engine enforces the reserve as a floor.
    await expect(
      office.getByText(
        /machine tank keeps its reserve as an unreachable floor/i,
      ),
    ).toBeVisible();
  });

  test("The litres input is bounded by the tank's free capacity, unit-labelled and defaulted; the tier is a radio group and the delivery day is read-only.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Delivery ladder')).toBeVisible();
    test.fail(
      true,
      'gap: the delivery ladder is plain text, not an announced radio group; the refuel litres field has min/step/unit but no max from free capacity, and no delivery day is stated before ordering',
    );
    await expect(office.getByLabel(/litres/i)).toBeVisible();
  });

  test('The review shows litres, price, tier saving, delivery fee, total, cash after and delivery day; the receipt stage appears in-dialog after ordering.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Delivery review')).toBeVisible();
    await expect(
      office.getByText(/the engine settles the delivered price/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the card shows a max litres line, tier ladder and rough cost, but no review block with tier saving or cash after and no in-dialog receipt after ordering',
    );
    await expect(office.getByText(/tier saving/i)).toBeVisible();
  });

  test('At 360 px the dialog stacks without overflow, targets are 44 px, and axe is clean for serious/critical issues with it open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Fuel', { exact: true }).first()).toBeVisible();
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no refuel dialog with a tier radio group and bounded stepper, and 44 px targets are not enforced',
    );
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('radiogroup', { name: /tier/i }),
    ).toBeVisible();
  });

  test('A test names the gate: a dry tank pauses the order instead of dispatching it, and it resumes only after litres land.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Fuel', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: a dry tank cannot be provoked from Guided Farm, so neither the pause nor the resume can be observed',
    );
    await expect(office.getByText(/resumes? only after (the )?litres/i)).toBeVisible();
  });
});
