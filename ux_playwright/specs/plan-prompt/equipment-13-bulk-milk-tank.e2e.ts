import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  openTray,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  batchRollsBack,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Bulk milk tank - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a tank gauge widget on the dairy card; a
 * cooler-failure alert card with countdown; a "Schedule pickup" card when the
 * tank passes a fill threshold; a post-dump loss card.
 *
 * Analysis (Partially supported): the Dairy desk and the herd Milk room already
 * show tank temperature with the engine's own target/safe-max/full-dump marks,
 * the teaching bands, cooler state, dump share, milk holds and the ordered milk
 * sale gate, and cooler service and cool-down are real actions; but there is no
 * volume or headroom, no pickup scheduler, no dump confirmation, no temperature
 * history and no cooler-failure recovery flow.
 *
 * Results (prompt_results/entity-readiness/equipment/bulk-milk-tank):
 * partially functional; stages 1-7 and 9-11 pass, stage 8 is partial (no hard
 * six-night cap, dead lay-up request branch), stage 12 not verifiable; findings
 * 1 medium (BT-F01 fill/headroom absent from the primary observation) and 3 low
 * (BT-F02 cold wear multiplier 4, BT-F03 no annual six-night cap, BT-F04
 * unreachable lay-up request).
 */
const prompt = loadPrompt('plan-prompt/equipment-13-bulk-milk-tank.md');

/**
 * The Dairy desk, where the bulk-tank gauge lives. The opening farm has no
 * milking herd, so the desk renders its empty state and the milk-room totals.
 */
async function dairy(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Dairy');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Milk room', { exact: true })).toBeVisible();
  await expect(office.getByText(/No milking herd yet/)).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can keep milk saleable for a season without reading JSON or a tool name.', async ({
    page,
  }) => {
    const office = await dairy(page);
    await plainLanguage(page);
    // Cooler care is a curated player action on the desk.
    await expect(office.getByText('Dairy actions')).toBeVisible();
    test.fail(
      true,
      'gap: no tank surface keeps milk saleable end to end - there is no volume, headroom, pickup or dump decision, only a per-herd temperature readout',
    );
    await expect(
      office.getByRole('region', { name: 'Tank gauge card' }),
    ).toBeVisible();
  });

  test('The 3/4/9 °C thresholds and their meanings are explained in the UI.', async ({
    page,
  }) => {
    const office = await dairy(page);
    test.fail(
      true,
      'gap: the band labels and teaching text live only inside a herd milk room, which never renders without a milking herd, and the desk itself explains no threshold',
    );
    await expect(
      office.getByText(/3 °C target.*4 °C safe.*9 °C.*dump/i),
    ).toBeVisible();
  });

  test('A cooler failure produces a visible countdown and at least two valid recovery actions.', async ({
    page,
  }) => {
    const office = await dairy(page);
    // The cooler state is a real per-herd badge, counted here as zero.
    await expect(
      office.getByText('Cooler down 0', { exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the cooler state is a badge only - no countdown, projected dump time or Repair / Find pickup / Dump actions exist',
    );
    await expect(
      office.getByRole('region', { name: 'Cooler failure alert' }),
    ).toBeVisible();
    await expect(
      office.getByRole('button', { name: 'Repair' }),
    ).toBeVisible();
  });

  test('A dump always previews the lost volume and money and requires confirmation (unless a player-set policy explicitly auto-dumps).', async ({
    page,
  }) => {
    const office = await dairy(page);
    await expect(office.getByText('Dumping 0', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no player dump verb exists - the engine grades and auto-dumps, and the desk shows only a dump share with no litres, money or acknowledgement',
    );
    await expect(
      office.getByRole('region', { name: 'Dump confirmation card' }),
    ).toBeVisible();
  });

  test('A full tank blocks milking and offers pickup/dump.', async ({
    page,
  }) => {
    const office = await dairy(page);
    test.fail(
      true,
      'gap: capacity is not projected (ParlourCrewView carries only tankTempC; BT-F01 keeps fill/headroom out of bulkTankObservation), so milking is silently clamped and no block offers pickup or dump',
    );
    await expect(
      office.getByText(/Schedule pickup or dump/i),
    ).toBeVisible();
  });

  test('Every pickup, dump and repair appears in the journal and records.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await expect(
      page.getByRole('region', { name: /Journal turns/ }),
    ).toBeVisible();
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: no pickup, dump or repair can be run with its own receipt, so no tank event can be inspected in records',
    );
    await expect(
      office.getByRole('region', { name: 'Milk room records' }),
    ).toBeVisible();
  });

  test('Retrying a failed pickup/repair does not double-post money.', async ({
    page,
  }) => {
    await startFarm(page);
    // Engine authority (stage 1): the 2,000 L tank is a real specialist asset
    // (2,200,000 c new, 14-day lead) and one order posts its cash exactly once.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const bought = await submitTurn(request, sessionId, [
        { name: 'buy_machine', args: { equipmentId: 'bulk_tank' } },
      ]);
      expect(
        bought.ok,
        `the 2,000 L bulk tank should be orderable: ${bought.code}`,
      ).toBe(true);
      const details = bought.results[0]?.details ?? {};
      expect(details['equipmentId']).toBe('bulk_tank');
      expect(details['purchasePriceCents']).toBe(2_200_000);
      expect(details['leadTimeDays']).toBe(14);
      expect(details['delivered'], 'a new order waits out its lead').toBe(false);
      expect(details['milkCapacityL']).toBe(2000);
      const afterFirst = await sessionDetail(request, sessionId);
      expect(
        cashBefore - (afterFirst.context?.finance?.cashCents ?? 0),
        'one order debits the catalog price once',
      ).toBe(2_200_000);
      const again = await submitTurn(request, sessionId, [
        { name: 'buy_machine', args: { equipmentId: 'bulk_tank' } },
      ]);
      const afterSecond = await sessionDetail(request, sessionId);
      expect(
        afterSecond.context?.finance?.cashCents,
        'a repeated order re-posts nothing',
      ).toBe(afterFirst.context?.finance?.cashCents);
      expect(
        again.ok === false ||
          again.results[0]?.details?.['idempotentReplay'] === true,
        'a repeated order is refused or replayed, never re-posted',
      ).toBe(true);
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: the pickup/repair batch has no player-facing rollback receipt - no receipt carries the rolledBack flag, so a retry cannot be shown to avoid a double post',
    );
    await batchRollsBack(page);
  });

  test('Tank condition is shown to affect cooling in the preview, not only in a hidden formula.', async ({
    page,
  }) => {
    const office = await dairy(page);
    test.fail(
      true,
      'gap: thermostat lapse and cooler condition are engine factors with no cooling preview - the tank asset is a generic machine dossier',
    );
    await expect(
      office.getByRole('region', { name: 'Cooling preview' }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or buyer id appears on the tank card; the pickup buyer is a named picker.', async ({
    page,
  }) => {
    const office = await dairy(page);
    await plainLanguage(page);
    test.fail(
      true,
      'gap: there is no tank card and no pickup buyer picker to inspect - a pickup is only a side effect of a generic product sale',
    );
    await expect(
      office.getByRole('region', { name: 'Pickup scheduler' }),
    ).toBeVisible();
  });

  test('Pickup volume is bounded by tank contents and defaulted to them; the date comes from the availability calendar, not free text.', async ({
    page,
  }) => {
    const office = await dairy(page);
    test.fail(
      true,
      'gap: no pickup form exists, so volume is neither bounded nor defaulted and there is no truck-availability calendar',
    );
    await expect(
      office.getByRole('region', { name: 'Pickup form' }),
    ).toBeVisible();
  });

  test('The pickup deal - volume, grade band, payment estimate, date - is visible before booking, with the grade labelled a forecast.', async ({
    page,
  }) => {
    const office = await dairy(page);
    test.fail(
      true,
      'gap: no pickup preview shows volume, grade band, payment estimate and date, and the grade is never labelled a forecast',
    );
    await expect(
      office.getByRole('region', { name: 'Pickup preview' }),
    ).toBeVisible();
  });

  test('A stale temperature reading is shown as unknown, never as a cool value, and a test names that behaviour.', async ({
    page,
  }) => {
    const office = await dairy(page);
    test.fail(
      true,
      'gap: a reading carries no age - the desk can only say "No bulk-tank temperature reported", and an old reading would still render as a cool number',
    );
    await expect(
      office.getByRole('region', { name: 'Temperature history' }),
    ).toBeVisible();
  });

  test('Dump previews volume and money lost, shows the next possible pickup, and requires an acknowledgement.', async ({
    page,
  }) => {
    const office = await dairy(page);
    test.fail(
      true,
      'gap: no dump preview shows volume, money lost, the next pickup, or an acknowledgement',
    );
    await expect(
      office.getByRole('region', { name: 'Dump preview' }),
    ).toBeVisible();
    await expect(
      office.getByRole('checkbox', { name: /acknowledge/i }),
    ).toBeVisible();
  });

  test('At 360 px the gauge, chart and alert actions have no horizontal overflow and axe is clean with the alert open.', async ({
    page,
  }) => {
    const office = await dairy(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the volume gauge, temperature chart and alert actions do not exist, so only the empty Dairy desk can be measured',
    );
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: 'Cooler failure alert' }),
    ).toBeVisible();
  });
});
