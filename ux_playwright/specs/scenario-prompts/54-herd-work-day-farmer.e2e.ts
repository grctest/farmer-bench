import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Herd-work-day farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Cattle card and a Muster Yard screen with
 * Sessions, Weigh, Drench, Fridge, Condition and History tabs; a session queue
 * card; suggestion cards ("FEC is high in Mob 3 - drench day suggested");
 * journal lines and inbox results.
 *
 * Analysis (Partially supported): the herd board already shows the vaccine
 * fridge temperature, excursion count and efficacy, the open herd-work sessions
 * with their day, cost and herd, and drench resistance per herd, and Manual
 * offers schedule, weigh, trim and drench actions that the engine runs from a
 * qualified operator with seeded weigh readings and a derived FEC; but there is
 * no Muster Yard, no weigh readout with sample size, no FEC decision card with
 * a skip choice, no product gate row, no resistance before/after, no condition
 * series and no session history.
 *
 * Results (prompt_results/agent-readiness-v6/herd-work-day-farmer): partially
 * functional; findings 1 high, 4 medium - the vaccine cold chain is a one-way
 * ratchet with no restock or recovery (F-HW-01), persisted drench resistance is
 * never consumed by efficacy (F-HW-03), a booking posts cash with no work
 * order, cancel or refund (F-HW-02), and an unweighed herd is stamped with the
 * mature species cull weight (F-HW-04).
 */
const prompt = loadPrompt('scenario-prompts/54-herd-work-day-farmer.md');

/** The farm office with the Animals desk open. */
async function animalsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the first herd's page and switch it to one tab. */
async function herdPage(page: Page, tab?: string): Promise<Locator> {
  const office = await animalsDesk(page);
  await office
    .getByRole('button', { name: /Open herd page for/ })
    .first()
    .click();
  await expect(office.getByText('Herd page').first()).toBeVisible();
  if (tab !== undefined) {
    await office.getByRole('tab', { name: tab, exact: true }).click();
  }
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A session shows its kind, price, day and queue status before and after booking.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    // The Herd work card publishes the fridge and efficacy aggregates and
    // says when no session is open...
    await expect(office.getByText('Herd work').first()).toBeVisible();
    await expect(office.getByText(/Fridge -?\d/)).toBeVisible();
    await expect(office.getByText(/Vaccine efficacy \d+%/)).toBeVisible();
    await expect(office.getByText('No open herd-work sessions.')).toBeVisible();
    // ...but a session has no status, and a booking shows no price first. The
    // report: "price is shown only after booking in the session list; no
    // work-order versus muster statement."
    test.fail(
      true,
      'gap: no session queue card - a session shows no booked/active/done status, the price appears only after booking, and nothing says whether it queues a work order; F-HW-02 (Medium): booking debits labor and credits cash immediately but creates no work order and has no cancel or refund',
    );
    await expect(
      office.getByRole('region', { name: 'Sessions' }),
    ).toBeVisible();
  });

  test('Weighing updates the average from the engine and labels the sample size.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page, 'Home');
    await expect(
      office.getByRole('region', { name: 'Condition gauge' }),
    ).toBeVisible();
    // No weigh session readout exists. The report: "no surface shows the
    // engine average, sample size, previous average or the change."
    test.fail(
      true,
      'gap: no weigh session readout - the engine average, the sample size, the previous average and the change are never shown; F-HW-04 (Medium): an unweighed herd is stamped with DEFAULT_CULL_WEIGHT_KG (600 kg dairy/beef, 80 sheep, 2 broiler) instead of the age-structured weight the Night tick itself uses',
    );
    await expect(office.getByText(/sample size/i)).toBeVisible();
  });

  test('A drench shows the FEC evidence, the product gate, the withdrawal and the resistance change.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page, 'Health');
    // Withdrawal clocks really are on the Health tab...
    await expect(
      office.getByRole('region', { name: 'Withdrawal clocks' }),
    ).toBeVisible();
    // ...but no drench decision card shows FEC, product gate or resistance.
    // The report: "the UI shows no FEC, no skip, no approval row, no
    // withdrawal, no resistance delta."
    test.fail(
      true,
      'gap: the Health tab has withdrawal clocks only - no drench card with the FEC evidence, product approval gate, withdrawal or resistance before/after; F-HW-03 (Medium): resistance is persisted and displayed but never passed into drenchEfficacy, which decides 0.95/0.6/0.45 from FEC targeting, rotation and refugia alone',
    );
    await expect(office.getByRole('region', { name: 'Drench' })).toBeVisible();
  });

  test('A drench without FEC is labeled as a blind decision.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page, 'Health');
    await expect(
      office.getByRole('region', { name: 'Withdrawal clocks' }),
    ).toBeVisible();
    // No drench decision surface exists, so a missing FEC is never labelled.
    // The report: the engine "refuses without one" but the UI never says the
    // drench would be blind.
    test.fail(
      true,
      'gap: no drench decision surface exists, so a missing FEC is never labelled as a blind decision with a sample-first action',
    );
    // Engine authority (stage 4): without a FEC on record the drench is
    // refused as a precondition naming run_herd_diagnostic, and a booked
    // drench session posts exactly its 2,000c price.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const bought = await submitTurn(page.request, sessionId, [
        { name: 'buy_livestock', args: { species: 'feedlot', head: 1 } },
      ]);
      expect(bought.ok, `the purchase should succeed: ${bought.code}`).toBe(
        true,
      );
      const herdId = String(bought.results[0]?.details?.['herdId'] ?? 'H-001');
      const cashBefore = (
        await sessionDetail(page.request, sessionId)
      ).context?.finance?.cashCents ?? 0;
      const booked = await submitTurn(page.request, sessionId, [
        {
          name: 'manage_herd_work',
          args: { action: 'schedule', herdId, kind: 'drench' },
        },
      ]);
      expect(booked.ok, `the booking should post: ${booked.code}`).toBe(true);
      const cashAfter = (
        await sessionDetail(page.request, sessionId)
      ).context?.finance?.cashCents ?? 0;
      expect(cashAfter, 'a drench session costs 2,000c').toBe(cashBefore - 2_000);
      const blind = await submitTurn(page.request, sessionId, [
        {
          name: 'manage_herd_work',
          args: {
            action: 'drench',
            sessionId: String(booked.results[0]?.details?.['id'] ?? ''),
            product: 'ivermectin',
          },
        },
      ]);
      expect(blind.ok, 'a drench without FEC is refused').toBe(false);
      expect(blind.code).toBe('PRECONDITION_FAILED');
      expect(
        String(blind.results[0]?.details?.['enablingTool']),
        'the refusal names the diagnostic that would supply the FEC',
      ).toBe('run_herd_diagnostic');
    } finally {
      await stopSession(page.request, sessionId);
    }
    await expect(office.getByText(/blind/i)).toBeVisible();
  });

  test('The fridge shows temperature, excursion time, efficacy and the power action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    // The card shows the fridge temperature, excursion count and efficacy...
    await expect(office.getByText(/Fridge -?\d/)).toBeVisible();
    await expect(office.getByText(/Excursions \d+/)).toBeVisible();
    await expect(office.getByText(/Vaccine efficacy \d+%/)).toBeVisible();
    // ...but no excursion minutes, no log and no power action. The report:
    // "Three aggregate badges; no log, no source label, no service action."
    test.fail(
      true,
      'gap: the fridge is three aggregate badges - no excursion minutes, no reading source, no cold-chain log and no power/service action; F-HW-01 (High): efficacy is max(0, 1 - excursions*0.1) with no restock or reset anywhere, so a reachable outage permanently kills vaccination',
    );
    await expect(office.getByRole('region', { name: 'Fridge' })).toBeVisible();
  });

  test('A charge without a queued session is surfaced, not hidden.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd work').first()).toBeVisible();
    // The session list only shows sessions that exist. The report: "No
    // charge id or 'no session booked' state in the UI."
    test.fail(
      true,
      'gap: no session card reconciles a charge against the queue - the list shows only sessions that exist, so a charged-but-unqueued session is never surfaced',
    );
    await expect(office.getByText(/charged, not queued/i)).toBeVisible();
  });

  test('Withdrawal propagates to every sale outlet.', async ({ page }) => {
    await startFarm(page);
    const office = await herdPage(page, 'Health');
    // The withdrawal clocks and the sale gate's withdrawal check exist...
    await expect(
      office.getByRole('region', { name: 'Withdrawal clocks' }),
    ).toBeVisible();
    await expect(
      office
        .getByRole('region', { name: 'Sale gate' })
        .first()
        .getByText('Treatment withdrawal'),
    ).toBeVisible();
    // ...but no outlet is shown as blocked by it. The report: "no withdrawal
    // chip on the session or the muster header, so a drench's sale consequence
    // is not visible at the yard."
    test.fail(
      true,
      'gap: withdrawal is a clock inside the Health tab and one gate row - no sale, cull, processing, auction or delivery outlet is listed as blocked by it',
    );
    await expect(office.getByText(/every outlet|all outlets/i)).toBeVisible();
  });

  test('Herds, session kinds and products are pickers; no raw id or tool name appears on the Muster Yard.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd work').first()).toBeVisible();
    // There is no Muster Yard with herd, session-kind or product pickers.
    // The report: "Herd work is one card on the Animals desk."
    test.fail(
      true,
      'gap: there is no Muster Yard with herd, session-kind or product pickers, and herd records are addressed by raw engine id',
    );
    await expect(
      office.getByRole('combobox', { name: /^Product$/ }),
    ).toBeVisible();
  });

  test('Session day is bounded and the price is shown before booking, and the card states whether it queues a work order.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd work').first()).toBeVisible();
    // The report: "price is shown only after booking in the session list;
    // no work-order versus muster statement."
    test.fail(
      true,
      'gap: no booking form shows a bounded session day or the price before booking, and nothing states whether the session queues a work order or records a muster only',
    );
    await expect(
      office.getByRole('spinbutton', { name: /session day/i }),
    ).toBeVisible();
  });

  test('The weigh average is engine-provided and read-only, labelled with the sample size - no weight input.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page, 'Home');
    await expect(office.getByText('Herd page').first()).toBeVisible();
    // The report: the engine seeds the reading but "no surface shows the
    // engine average, sample size, previous average or the change".
    test.fail(
      true,
      'gap: no weigh card - the engine average is not shown, the sample size is not labelled, and there is no "settled for this session" state',
    );
    await expect(office.getByText(/settled for this session/i)).toBeVisible();
  });

  test('A drench shows FEC evidence (or "blind"), withdrawal and resistance before/after, and a charge without a queued session is surfaced.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page, 'Health');
    await expect(
      office.getByRole('region', { name: 'Withdrawal clocks' }),
    ).toBeVisible();
    // No drench receipt combines the evidence, withdrawal, resistance and
    // queue state.
    test.fail(
      true,
      'gap: no drench receipt combines the FEC evidence (or blind), withdrawal, resistance before/after and the charge-versus-queue state',
    );
    await expect(
      office.getByRole('region', { name: 'Drench receipt' }),
    ).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names the charge-without-queue surface.', async ({
    page,
  }) => {
    await startFarm(page);
    await animalsDesk(page);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    // The desk fits and scans clean, but nothing distinguishes a charge from
    // a queued session.
    test.fail(
      true,
      'gap: nothing distinguishes a charge from a queued session, so there is no charge-without-queue surface to name',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByText(/charged, not queued/i),
    ).toBeVisible();
  });
});
