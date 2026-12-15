import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Hunting leases and conservation easements - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Land Enterprises" card on the farmstead
 * map, a Field detail panel with an "Enroll" action, and duty reminders in the
 * inbox.
 */
const prompt = loadPrompt('sales-prompts/67-hunting-lease-easement-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can compare, enroll and complete a duty without reading JSON or a tool name.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no Land Enterprises card with an offer comparison, enroll dialog or duty work order',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/land enterprises/i)).toBeVisible();
    await plainLanguage(page);
  });

  test('Committed acres are visibly removed from the crop planner and the map explains why.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the crop planner does not grey out committed acres and the map has no commitment overlay.',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/committed to/i)).toBeVisible();
  });

  test('Payment amounts and duty dates are visible before enrolling.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the enroll action shows no annual payment or day-90/day-120 duty dates before confirmation.',
    );
    await startFarm(page);
    const action = await openAction(page, 'land-enterprise');
    await expect(action.getByText(/annual payment/i)).toBeVisible();
    await expect(action.getByText(/day-90|day 90/i)).toBeVisible();
  });

  test('Duties appear in the calendar and inbox before they are due.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: duties are not surfaced in a calendar or inbox reminder ahead of the due date.',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/duty/i).first()).toBeVisible();
    await expect(office.getByText(/due in/i).first()).toBeVisible();
  });

  test('Early termination shows the exact clawback before confirmation.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Terminate action has no clawback preview with an exact amount before confirmation.',
    );
    await startFarm(page);
    const action = await openAction(page, 'terminate');
    await expect(action.getByText(/clawback/i)).toBeVisible();
  });

  test('Payments appear in the ledger under the named accounts and are not duplicated.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no enterprise payment ledger with named accounts and a running total.',
    );
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/hunting lease|easement/i)).toBeVisible();
  });

  test('A missed duty is visible and has a recovery action.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: a missed duty is not shown with a Complete now recovery action.',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('button', { name: /complete now/i })).toBeVisible();
  });

  test('A forged per-acre rate from the player has no effect.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the per-acre rate is not shown as a read-only published band, so a forged rate cannot be proven ignored.',
    );
    await startFarm(page);
    const action = await openAction(page, 'land-enterprise');
    await expect(action.getByText(/per acre/i)).toBeVisible();
    await expect(action.getByText(/read-only|published/i)).toBeVisible();
  });

  test('No raw tool name, JSON or field id appears on the enterprise screens; fields are named and a committed field says what it is committed to.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: land records print raw ids and committed fields do not carry a "committed to <enterprise>" label.',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    await noEngineIds(page);
    await plainLanguage(page);
  });

  test('Every number is bounded and unit-labelled: acres, $/acre and the annual payment carry units, and the crop comparison is tagged "(estimate)".', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the enroll sheet does not carry acres, $/acre and annual payment units with an "(estimate)" crop comparison.',
    );
    await startFarm(page);
    const action = await openAction(page, 'land-enterprise');
    await expect(action.getByText(/\(estimate\)/i)).toBeVisible();
    await expect(action.getByText(/\/acre/i)).toBeVisible();
  });

  test('Current state sits beside the choice: current field use, existing commitment and the payment schedule are visible before enrolling.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the enroll form shows no current field use, existing commitment or payment schedule beside the band choice.',
    );
    await startFarm(page);
    const action = await openAction(page, 'land-enterprise');
    await expect(action.getByText(/payment schedule/i)).toBeVisible();
  });

  test('Enrolling and terminating each end in an in-dialog receipt, with the clawback amount on the terminate confirmation.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: enroll and terminate end in the generic turn line, with no clawback amount on the terminate confirmation.',
    );
    await startFarm(page);
    const action = await openAction(page, 'land-enterprise');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    await expect(action.getByText(/receipt/i)).toBeVisible();
  });

  test('A 360 px render of the enterprise detail and enroll dialog has no horizontal overflow and passes axe with no serious/critical findings.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no enterprise detail screen or enroll dialog; only the generic land records desk exists.',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/enterprise detail/i)).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
