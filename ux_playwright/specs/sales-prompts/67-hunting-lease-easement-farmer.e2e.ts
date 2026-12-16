import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openOffice,
  openTray,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
} from '../../support/probes.ts';

/**
 * Hunting leases and conservation easements - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Land Enterprises entry point on the
 * farmstead; a Field detail "Enroll" action; duty reminders in the inbox;
 * offer comparison cards; an enterprise detail; a duty calendar; enroll and
 * terminate receipts.
 *
 * Analysis (Partially supported): the engine already publishes both bands with
 * per-acre rates and duties, enrolls acres with a prorated payment, books it to
 * the named accounts, tracks the day-90/day-120 duty, claws back on breach or
 * early exit and projects a complete `landEnterprise` desk slice with clawback
 * previews; but the dashboard reduces it to one count chip in the Land tab,
 * one generic enroll form with a bare field picker, and an easement table row
 * that only matches the conservation kind, with no offer comparison, no
 * committed-acre view in the field or crop planner, no duty calendar and no
 * termination flow.
 *
 * Results (prompt_results/agent-sales-readiness-v2/hunting-lease-easement-farmer):
 * fail - not agent-ready; findings 1 high, 1 medium, 2 low - enroll/terminate
 * cycles repeat the prorated annual payment (F67-01), the settled payment is
 * counted again as a NAV receivable (F67-02), `paymentDueDay` is published but
 * never read (F67-03) and a partial enrollment does not commit the field for
 * planting (F67-04); enrollment, duty, breach clawback and acre removal are real.
 */
const prompt = loadPrompt('sales-prompts/67-hunting-lease-easement-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can compare, enroll and complete a duty without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'land-enterprise');
    // The enroll form is real and offers both bands by name...
    await expect(action.getByText('Conservation easement')).toBeVisible();
    await expect(action.getByText('Hunting lease')).toBeVisible();
    await expect(action.getByLabel('Field')).toBeVisible();
    // ...but carries no per-acre rate, duty date or cropping restriction.
    await expect(action.getByText(/per acre/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the bands are two bare option labels - no rate, duty date or cropping restriction is shown, so there is nothing to compare before enrolling',
    );
    await expect(action.getByText(/per acre/i)).toBeVisible();
  });

  test('Committed acres are visibly removed from the crop planner and the map explains why.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The Land desk shows no committed-acre state at all.
    await expect(office.getByText(/committed/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the field record never reaches enrolledAcres or enterpriseUse - the crop desk shows no exclusion and the farmstead board has no overlay',
    );
    await expect(office.getByText(/committed/i).first()).toBeVisible();
  });

  test('Payment amounts and duty dates are visible before enrolling.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'land-enterprise');
    // The form previews neither payment nor duty.
    await expect(action.getByText(/payment|duty/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the prorated payment is posted on the spot with no preview and the duty date is not shown - the player cannot predict the number on the receipt',
    );
    await expect(action.getByText(/payment/i).first()).toBeVisible();
    await expect(action.getByText(/duty/i).first()).toBeVisible();
  });

  test('Duties appear in the calendar and inbox before they are due.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    // The journal has an alerts tab where duties can surface...
    await page.getByRole('button', { name: /^alerts/ }).click();
    await expect(page.getByRole('region', { name: /Journal alerts/ })).toBeVisible();
    test.fail(
      true,
      'gap: the duty is not a named deadline (no calendar entry, no plan-tray task) and its honour tool takes a free-text duty code a student cannot retype',
    );
    await expect(page.getByText(/duty/i).first()).toBeVisible();
  });

  test('Early termination shows the exact clawback before confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // terminate_land_enterprise is not in the guided catalog.
    await expect(office.getByRole('button', { name: /terminate/i })).toHaveCount(0);
    test.fail(
      true,
      'gap: the clawback previews are projected but read by no component, and terminate_land_enterprise has no catalog entry - there is no confirmation dialog with the exact amount',
    );
    await expect(office.getByRole('button', { name: /terminate/i })).toBeVisible();
  });

  test('Payments appear in the ledger under the named accounts and are not duplicated.', async ({
    page,
  }) => {
    await startFarm(page);
    // Engine authority (results stage 4): enroll -> terminate -> enroll on one
    // field keeps 80% of the payment each cycle today.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const detail = await sessionDetail(request, sessionId);
      const fieldId =
        (
          detail.context as unknown as { fields?: readonly { id: string }[] }
        )?.fields?.[0]?.id ?? '';
      const cashBefore = detail.context?.finance?.cashCents ?? 0;
      const first = await submitTurn(request, sessionId, [
        {
          name: 'enroll_land_enterprise',
          args: { fieldId, kind: 'hunting_lease', acres: 1 },
        },
      ]);
      expect(first.ok, `the enrollment succeeds: ${first.code}`).toBe(true);
      const afterFirst =
        (await sessionDetail(request, sessionId)).context?.finance
          ?.cashCents ?? 0;
      const payment = afterFirst - cashBefore;
      expect(payment, 'the prorated annual payment is posted').toBeGreaterThan(0);
      const enrolled = await sessionDetail(request, sessionId);
      const enrollmentId =
        (
          enrolled.context as unknown as {
            desks?: {
              landEnterprise?: {
                enrollments?: readonly { id: string; fieldId: string }[];
              };
            };
          }
        )?.desks?.landEnterprise?.enrollments?.find(
          (entry) => entry.fieldId === fieldId,
        )?.id ?? '';
      expect(enrollmentId, 'the enrollment is published').not.toBe('');
      const terminated = await submitTurn(request, sessionId, [
        {
          name: 'terminate_land_enterprise',
          args: { enrollmentId },
        },
      ]);
      expect(terminated.ok, `the termination succeeds: ${terminated.code}`).toBe(
        true,
      );
      const afterTerminate =
        (await sessionDetail(request, sessionId)).context?.finance
          ?.cashCents ?? 0;
      expect(
        afterTerminate,
        'the 20% clawback is repaid, keeping 80%',
      ).toBe(afterFirst - Math.round(payment * 0.2));
      const second = await submitTurn(request, sessionId, [
        {
          name: 'enroll_land_enterprise',
          args: { fieldId, kind: 'hunting_lease', acres: 1 },
        },
      ]);
      expect(second.ok, 'the same field enrolls again today').toBe(true);
      expect(
        (await sessionDetail(request, sessionId)).context?.finance
          ?.cashCents ?? 0,
        'the second enrollment pays the annual amount again',
      ).toBeGreaterThan(afterTerminate);
      test.fail(
        true,
        'gap: F67-01 (High) - enroll/terminate cycles repeat the prorated annual payment: the once key uses the per-enrollment id and termination deletes the row, so a second enrollment in the same year should be refused',
      );
      expect(second.code, 'one payment per field-year').toBe(
        'PRECONDITION_FAILED',
      );
    } finally {
      await stopSession(request, sessionId);
    }
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The NAV breakdown is real and reconciles.
    await expect(office.getByRole('heading', { name: 'NAV breakdown' })).toBeVisible();
    await expect(office.getByText('NAV total')).toBeVisible();
    test.fail(
      true,
      'gap: enrollment posts to gov_payments/other_income but the ledger has no per-enterprise view, so the single posting cannot be inspected or checked for duplication',
    );
    await expect(office.getByText(/land enterprise/i).first()).toBeVisible();
  });

  test('A missed duty is visible and has a recovery action.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // No duty state (honoured, breached, clawback posted) is rendered.
    await expect(office.getByText(/breached|clawback/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: there is no duty checklist or breach card - the recovery path (Honour now, or the posted clawback) does not exist in the dashboard',
    );
    await expect(office.getByText(/breached|clawback/i).first()).toBeVisible();
  });

  test('A forged per-acre rate from the player has no effect.', async ({ page }) => {
    await startFarm(page);
    const action = await openAction(page, 'land-enterprise');
    // The form has no rate input at all: the engine owns the per-acre band.
    await expect(
      action.getByRole('spinbutton', { name: /rate/i }),
    ).toHaveCount(0);
    await expect(action.getByText(/rate is set by the programme|ignored/i)).toHaveCount(0);
  });

  test('No raw tool name, JSON or field id appears on the enterprise screens; fields are named and a committed field says what it is committed to.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    // Parcel rows and the field picker lead with raw ids in mono.
    await noEngineIds(page);
  });

  test('Every number is bounded and unit-labelled: acres, $/acre and the annual payment carry units, and the crop comparison is tagged "(estimate)".', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'land-enterprise');
    // Acres is a bare number with min 1 and no maximum or default.
    const acres = action.getByRole('spinbutton', { name: /acres/i });
    await expect(acres).toHaveAttribute('min', '1');
    expect(await acres.getAttribute('max'), 'no field bound').toBeNull();
    test.fail(
      true,
      'gap: acres has min 1 and no maximum or default, the per-acre rate and annual payment are never shown, and no crop comparison exists to tag as an estimate',
    );
    await expect(action.getByText(/estimate/i).first()).toBeVisible();
  });

  test('Current state sits beside the choice: current field use, existing commitment and the payment schedule are visible before enrolling.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'land-enterprise');
    // The field picker lists ids only, with no acres, crop or commitment.
    await expect(action.getByLabel('Field')).toBeVisible();
    await expect(action.getByText(/acres|current use|already in/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the field picker carries no acres, current crop, existing commitment or best-corn-ground signal, and a committed field is not disabled with a reason',
    );
    await expect(action.getByText(/acres|already in/i).first()).toBeVisible();
  });

  test('Enrolling and terminating each end in an in-dialog receipt, with the clawback amount on the terminate confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'land-enterprise');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    // An enroll receipt comes back as the generic outcome.
    await expect(action.getByText(/Receipt|That did not go through/)).toBeVisible();
    test.fail(
      true,
      'gap: the enroll receipt prints at most four cents keys with no schedule, duty date or acres-removed lines, and no terminate flow exists at all',
    );
    await expect(action.getByText(/clawback/i)).toBeVisible();
  });

  test('A 360 px render of the enterprise detail and enroll dialog has no horizontal overflow and passes axe with no serious/critical findings.', async ({
    page,
  }) => {
    await startFarm(page);
    await openAction(page, 'land-enterprise');
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
