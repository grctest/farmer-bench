import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Diesel - gameplay UX prompt
 *
 * Where it appears (Guided Farm): `Fuel tank` card under `Machines`; `Diesel`
 * in the Shop; a low-fuel alert on machine cards; a market ticker banner during
 * a supply shock.
 *
 * Analysis (Partially supported): the Equipment desk's Fuel card already shows
 * the yard tank with capacity and gauge, the quoted price with the day's market
 * move, the bulk-tier ladder, delivery-fee lines, a headroom-bounded review
 * with an estimated total, per-machine tanks at reserve and paused work orders
 * with a `Refuel` button; but the ladder is static, there is no litres entry, no
 * days-of-work estimate, no reminder, no history, and the active supply shock
 * with its expiry is never carried onto the tank or the delivery review.
 *
 * Results (prompt_results/entity-readiness/input/diesel): partially ready;
 * overall Partially functional, economics Not evidenced; findings 0 critical,
 * 2 high (D-01, D-02), 2 medium (D-03, D-04), 2 low (D-05, D-06).
 */
const prompt = loadPrompt('plan-prompt/input-12-diesel.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can explain why a larger delivery is cheaper per litre and when not to buy one.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Delivery ladder', { exact: true }).first(),
    ).toBeVisible();
    await expect(office.getByText(/% off/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the ladder prices the volume discount but never explains the tank headroom limit, so it does not say when a larger delivery is a bad buy',
    );
    await expect(office.getByText(/headroom/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The price ladder, fee and total are visible before confirming.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Delivery ladder', { exact: true }).first(),
    ).toBeVisible();
    await expect(office.getByText(/Delivery adds .*¢\/L/)).toBeVisible();
    test.fail(
      true,
      'gap: the review shows only an approximate cost at a tier; the engine settles the delivered price and there is no confirm step or settled total',
    );
    await expect(office.getByText(/Total \$/).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Overfilling is refused with the maximum shown, never silently clamped.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Max .* L · tank after/)).toBeVisible();
    test.fail(
      true,
      'gap: D-01/D-03 - the card publishes the maximum headroom, but there is no diesel delivery action on it that could refuse an overfill (a yard-only top-up is unreachable from the guided card); an overfill request is silently truncated, and a full-tank winter swap consumes or charges for litres while the tank stays full',
    );
    await expect(office.getByText(/would overfill/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Machine operations draw from the tank and show their burn.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Yard tank/).first()).toBeVisible();
    await expect(office.getByText(/tank \d+/).first()).toBeVisible();
    test.fail(
      true,
      'gap: D-04 - machine rows show tank levels and a rated L/h, but no actual burn from operations is reported; burn is priced with the delivery fee and bulk tier instead of the shared diesel quote',
    );
    await expect(office.getByText(/burn/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A shock changes the quote while active and stops changing it after its end date.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Yard tank/).first()).toBeVisible();
    await expect(office.getByText(/since the last quote/).first()).toBeVisible();
    test.fail(
      true,
      'gap: D-05 - the card shows a price move but no shock window - it explicitly says the supply-shock split is not published, so nothing says when the quote stops changing; the catalog quote adjustments are dead data the engine hard-codes',
    );
    await expect(office.getByText(/shock ends|expires day/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Litres and cash move exactly once per delivery.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Delivery review', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: D-02 - no delivery receipt reconciles one litre move to one cash posting, and a fractional tank level can make the delivery pricing throw a harness error',
    );
    await expect(office.getByText(/posted once/)).toBeVisible({ timeout: 2_000 });
  });

  test('No raw tool name, JSON or engine id appears on the fuel card, ladder or receipt; the delivery row is opened from history, not typed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Delivery ladder', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: machine ids are printed raw in monospace and there is no delivery history row to open - no delivery action exists',
    );
    await expect(
      office.getByRole('combobox', { name: /Delivery/ }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The litres field is bounded to the tank headroom, unit-labelled (`L`) and steppable, and the review shows tier, fee, total, tank after and cash after before `Confirm`.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/tank after/).first()).toBeVisible();
    // The guided refuel form exists and keeps its Review step before commit.
    const action = await openAction(page, 'refuel');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(action).toBeHidden();
    test.fail(
      true,
      'gap: D-01/D-02 - the review shows tank after and a tier estimate, but there is no litres field, no settled total and no cash after before a Confirm; fractional tank levels can throw in delivery pricing and a full-tank winter swap loses fuel',
    );
    await expect(
      office.getByRole('spinbutton', { name: /litres/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Every delivery ends in an in-dialog receipt with the settled total and `Do another`, and the shock quote is labelled with its expiry day.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Delivery review', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no diesel delivery can be made, so no settled-total receipt with Do another and no expiry-labelled shock quote exist',
    );
    await expect(office.getByText(/settled total/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('At 360 px the gauge, ladder and review do not overflow horizontally, axe reports no serious/critical violations, and a test names "overfill is refused with the maximum offered, never clamped".', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    test.fail(
      true,
      'gap: no diesel delivery dialog exists, so overfill refusal cannot be named by a test; only the Equipment desk shell is measured',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Diesel delivery' }),
    ).toBeVisible({ timeout: 2_000 });
  });
});
