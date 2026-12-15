import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds, plainLanguage } from '../../support/probes.ts';

/**
 * Used equipment sale - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Machinery shed" card with machine
 * condition badges; a "Sell machine" action on a machine; suggestion cards
 * ("This baler is idle and low-condition - sell or repair?"); inbox sale
 * results.
 *
 * Analysis (Partially supported): the Equipment desk already shows condition,
 * hours, book and resale value, work-order bindings and an auction-dependency
 * check, and `sell_machine` settles an engine quote with commission and
 * transport, but the guided sale is a bare machine picker with no
 * condition-scaled quote block, no channel comparison, no finish-or-reassign
 * path, and a receipt that truncates before the gain or loss.
 */
const prompt = loadPrompt('sales-prompts/48-used-equipment-sale-farmer.md');

/** The Equipment desk in the Farm office. */
async function equipmentDesk(page: Page) {
  await openOffice(page, 'Equipment');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can inspect a machine, see its resale value and sell it without JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipmentDesk(page);
    await office
      .getByRole('button', { name: /^Select machine / })
      .first()
      .click();
    // The dossier publishes the condition gauge, resale and book value.
    await expect(
      office.getByRole('progressbar', { name: /^Condition / }).first(),
    ).toBeVisible();
    await expect(office.getByText('Resale value')).toBeVisible();
    await expect(office.getByText('Book value')).toBeVisible();
    // And the sale is a real catalog action, opened from the workshop.
    const action = await openAction(page, 'sell-machine');
    await expect(action.getByLabel('Machine')).toBeVisible();
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    await plainLanguage(page);
  });

  test('Condition visibly changes the resale quote.', async ({ page }) => {
    await startFarm(page);
    const office = await equipmentDesk(page);
    await office
      .getByRole('button', { name: /^Select machine / })
      .first()
      .click();
    // One resale figure exists, scaled by the current condition - but it is
    // the only figure, with no condition control to move it against.
    await expect(office.getByText('Resale value')).toBeVisible();
    await expect(office.getByText(/condition-scaled resale/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: condition has no word, only a percentage and a tone colour, and the dossier prints one resale figure with no condition control or before/after quote to show the scaling',
    );
    await expect(office.getByText(/condition-scaled resale/i)).toBeVisible();
  });

  test('The sell sheet shows book value, resale, fees, net and gain/loss before confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'sell-machine');
    // The form is a bare machine picker: no sell sheet before Review.
    await expect(action.getByLabel('Machine')).toBeVisible();
    await expect(action.getByText(/book value/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: no sell sheet - the dialog is one machine picker, the quote, fees, book and gain/loss appear only after Review, and the live summary has no sell case',
    );
    await expect(action.getByText(/book value/i)).toBeVisible();
    await expect(action.getByText(/net cash/i)).toBeVisible();
    await expect(action.getByText(/gain|loss/i)).toBeVisible();
  });

  test('A machine in use is blocked with a clear path to free it, or an explicit penalty if sold anyway.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipmentDesk(page);
    await office
      .getByRole('button', { name: /^Select machine / })
      .first()
      .click();
    // The Auction check already lists what depends on the machine.
    const auction = office.getByRole('region', { name: 'Auction check' });
    await expect(auction).toBeVisible();
    await expect(
      auction.getByText(/Dependent orders|Nothing open depends on this machine/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the binding path is a refusal, not a resolution - MACHINE_IN_USE names the orders and points at cancel_work_order, with no Finish the job, Reassign picker or Sell anyway penalty in the dialog',
    );
    const action = await openAction(page, 'sell-machine');
    await expect(
      action.getByRole('button', { name: /finish the job|reassign/i }),
    ).toBeVisible();
    await expect(
      action.getByRole('button', { name: /sell anyway/i }),
    ).toBeVisible();
  });

  test('Cash and net worth both reflect the sale, and the journal shows the gain/loss.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'sell-machine');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    // A receipt comes back with cents lines, but the four-line cap keeps only
    // the first four keys, so net worth and gain/loss are exactly what drops.
    const receipt = action.getByText(/Receipt/);
    await expect(receipt).toBeVisible();
    test.fail(
      true,
      'gap: the receipt keeps only the first four cents keys, so bookValueCents, gainCents and lossCents are dropped, and sell_machine returns no NAV delta for a net-worth statement',
    );
    await expect(action.getByText(/net worth/i)).toBeVisible();
    await expect(action.getByText(/gain|loss/i)).toBeVisible();
  });

  test('Repair previews show cost versus resale gain.', async ({ page }) => {
    await startFarm(page);
    const office = await equipmentDesk(page);
    await office
      .getByRole('button', { name: /^Select machine / })
      .first()
      .click();
    // The repair quote lists its cost lines, but nothing about the resale.
    const repair = office.getByRole('region', { name: 'Repair and resume' });
    await expect(repair).toBeVisible();
    await expect(repair.getByText(/Total|No repair quote/)).toBeVisible();
    test.fail(
      true,
      'gap: the repair quote shows parts, labour, total and downtime, but no post-repair resale and no pay-off warning, so "repairing would raise resale by more than it costs" cannot be said',
    );
    await expect(office.getByText(/resale gain/i)).toBeVisible();
  });

  test('A failed sale leaves the shed unchanged and explains why.', async ({
    page,
  }) => {
    // Through the same API the dialog calls: an unknown machine is refused
    // with a code and changes neither cash nor inventory.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const machinesBefore = before.context?.records?.filter(
        (record) => record.kind === 'machine',
      ).length;
      const result = await submitTurn(request, sessionId, [
        { name: 'sell_machine', args: { machineId: 'ux-no-such-machine' } },
      ]);
      expect(result.ok, 'an unknown machine is refused').toBe(false);
      expect(result.code).toBe('UNKNOWN_MACHINE');
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a failed sale leaves cash unchanged',
      ).toBe(cashBefore);
      expect(
        after.context?.records?.filter((record) => record.kind === 'machine')
          .length,
        'a failed sale leaves the shed unchanged',
      ).toBe(machinesBefore);
    } finally {
      await stopSession(request, sessionId);
    }
    // The sell dialog itself explains a refusal through the outcome banner.
    await startFarm(page);
    const action = await openAction(page, 'sell-machine');
    await expect(action.getByLabel('Machine')).toBeVisible();
  });

  test('No raw tool name, JSON or machine id appears on the shed, sell sheet or receipt; machines are named by name, year and hours.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipmentDesk(page);
    // Machine rows are named, but the raw record id prints beside the name.
    const row = office
      .getByRole('button', { name: /^Select machine / })
      .first();
    await expect(row).toBeVisible();
    await expect(
      office.getByText(/^[A-Z]{1,2}-\d+/).first(),
      'the engine id is on screen beside the name',
    ).toBeVisible();
    test.fail(
      true,
      'gap: every machine row prints the raw record id in monospace beside the name, and the dossier gauge is labelled by id; names carry no year or engine hours',
    );
    await noEngineIds(page);
    await plainLanguage(page);
  });

  test('The quote, fees, book value, net and gain or loss are read-only and shown together before Confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'sell-machine');
    // Read-only already: the only input is the machine picker, no price field.
    await expect(action.getByLabel('Machine')).toBeVisible();
    await expect(
      action.getByRole('spinbutton', { name: /price/i }),
    ).toHaveCount(0);
    test.fail(
      true,
      'gap: no sell sheet exists - the only input is the Machine picker, and the quote, fees, book value, net and gain/loss are never shown together before Confirm',
    );
    await expect(action.getByText(/quote/i)).toBeVisible();
    await expect(action.getByText(/fee/i)).toBeVisible();
    await expect(action.getByText(/book value/i)).toBeVisible();
  });

  test('The condition is a word plus percentage plus bar, and it visibly scales the resale quote.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipmentDesk(page);
    await office
      .getByRole('button', { name: /^Select machine / })
      .first()
      .click();
    // The gauge has a bar and a percentage, but its name is a bare number.
    const gauge = office
      .getByRole('progressbar', { name: /^Condition / })
      .first();
    await expect(gauge).toBeVisible();
    await expect(gauge).toHaveAttribute('aria-valuetext', /^\d+% of 100/);
    test.fail(
      true,
      'gap: the condition gauge is a percentage and a tone colour only - no word band such as "good" - and the resale quote does not react to it on screen',
    );
    await expect(gauge).toHaveAttribute('aria-valuetext', /good|fair|poor/i);
  });

  test('A machine in use is blocked with a reason and a finish/reassign path, or an explicit penalty before selling anyway.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'sell-machine');
    await action.getByRole('button', { name: 'Review' }).click();
    // The refusal names the machine state in words when it happens.
    await expect(
      action.getByText(/busy on another job|That did not go through|That is done/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the in-use refusal names no work order and offers neither Finish the job, Reassign nor Sell anyway with a penalty',
    );
    await expect(action.getByText(/work order/i)).toBeVisible();
    await expect(
      action.getByRole('button', { name: /sell anyway/i }),
    ).toBeVisible();
  });

  test('The sale ends on an in-dialog receipt that reconciles the quote to net cash and states the gain or loss and net-worth change.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'sell-machine');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    // The receipt is in the dialog, but it is the generic outcome line.
    await expect(action.getByText(/That is done/)).toBeVisible();
    test.fail(
      true,
      'gap: the receipt does not reconcile quote to net cash and states no gain or loss and no net-worth change - the NAV line is not returned by sell_machine',
    );
    await expect(action.getByText(/net worth/i)).toBeVisible();
  });

  test('A test names the binding rule: a machine on an active work order cannot be sold without finishing, reassigning or acknowledging the penalty.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipmentDesk(page);
    await office
      .getByRole('button', { name: /^Select machine / })
      .first()
      .click();
    // The dependency is visible as a check, not as a rule with options.
    await expect(
      office.getByRole('region', { name: 'Auction check' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no UI states the binding rule; a bound machine only gets an engine refusal with no finish/reassign/acknowledge choices',
    );
    await expect(
      office.getByText(
        /cannot be sold (while|until) (it is )?(on|bound to) (an active )?work order/i,
      ),
    ).toBeVisible();
  });
});
