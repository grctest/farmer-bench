import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Irrigation-winterisation farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Water desk with a Winterisation tab - a
 * system card, a Deadline countdown, a Close-out action card, a Cold snap
 * alert, and a Repair card; the season recap's irrigation panel.
 *
 * Analysis (Partially supported): Partially supported - the Water desk carries
 * a Frost watch & winterisation card with the deadline day, due count, status
 * rows, a burst banner and a checklist, and the engine prices close-out against
 * a burst repair, but there is no Winterisation tab, no countdown or window
 * state, no close-out card that says what the service does not change, no
 * cold-snap exposure, no repair card and no receipt.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/irrigation-winterisation-farmer):
 * stages 1-7 audited; findings 0 critical, 1 high, 4 medium, 3 low - the loop is
 * wired (6,000c close-out vs a 65,000c burst at day 280), but one burst per
 * field-year leaves the field immune after repair (IW-01), the fee posts before
 * the work is done (IW-02) and pivot service costs the same 6,000c without
 * winterising (IW-03).
 */
const prompt = loadPrompt('environmental-prompts/50-irrigation-winterisation-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("The system's presence, winterisation status and deadline are visible on the Water desk.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The frost watch card and its checklist are real today
    // (water-desk.tsx:1156-1211).
    await expect(office.getByText('Frost watch & winterisation')).toBeVisible();
    await expect(office.getByText('Winterisation checklist')).toBeVisible();
    test.fail(
      true,
      'gap: there is no Winterisation tab, no system card with a status chip and no deadline countdown with a window state (open, closing, passed) - only the bare "Winterise by day {n}" sentence when a deadline reaches the client',
    );
    await expect(
      office.getByRole('region', { name: /Deadline countdown/ }),
    ).toBeVisible();
    await expect(office.getByText(/status (chip|:)/i).first()).toBeVisible();
  });

  test('The close-out action states exactly what it changes and what it does not.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Winterisation checklist')).toBeVisible();
    test.fail(
      true,
      'gap: the winterise verb is not a player action (no catalog entry) and there is no Close-out card stating the status it will produce and an explicit "This service does not change winterisation status" line (water-operations.ts:232-280); pivot service costs the same 6,000c as winterisation but only raises uniformity (IW-03)',
    );
    await expect(
      office.getByText(/This service does not change winterisation status/i),
    ).toBeVisible();
  });

  test("A freeze forecast shows uncertainty and the system's exposure is named.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Frost watch & winterisation')).toBeVisible();
    test.fail(
      true,
      'gap: the cold snap is one number and a destructive badge - the forecast band exists elsewhere but is not used here, and no "not winterised: burst risk" exposure sentence exists; the burst trigger is any sub-zero night, not a cold snap (IW-06)',
    );
    await expect(office.getByText(/not winterised.*burst risk/i)).toBeVisible();
    await expect(office.getByText(/uncertaint|band/i).first()).toBeVisible();
  });

  test('A burst pipe is charged with an itemized repair and the recovery state is visible.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Frost watch & winterisation')).toBeVisible();
    // Engine authority (stage 5): the repair tool is real and refuses when no
    // burst is stamped instead of charging for nothing.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const repair = await submitTurn(request, sessionId, [
        { name: 'repair_burst_pipe', args: {} },
      ]);
      expect(repair.ok, 'a repair with no burst is refused').toBe(false);
      expect(
        repair.code,
        'the refusal says no repair is needed',
      ).toBe('NO_IRRIGATION_NEEDED');
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: a burst is a banner plus a cost line - there is no repair card, no itemized ticket and no system state after repair, even though the engine guards against a double charge (water-desk.tsx:606-622,1213-1217; water-rights.ts:1075-1088); after one repair the field is immune for the year (IW-01)',
    );
    await expect(office.getByText(/itemi[sz]ed/i)).toBeVisible();
    await expect(office.getByText(/recovery|out of service|working/i).first()).toBeVisible();
  });

  test('The recap compares close-out timing with repair spend.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Frost watch & winterisation')).toBeVisible();
    test.fail(
      true,
      'gap: the season recap has no winterisation panel, so the $60 close-out is never compared with the $650 burst repair (season-recap.ts:512-524); the paired lens prices soil water/N rather than the winterise-vs-neglect decision (IW-04)',
    );
    await expect(office.getByText(/close-out.*repair|repair.*close-out/i)).toBeVisible();
  });

  test('Any status or risk the engine does not publish shows an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Winterisation checklist')).toBeVisible();
    test.fail(
      true,
      'gap: an unpublished winterisation status or burst risk is rendered as nothing rather than an explicit unavailable state with a reason - the forecast is published with an advisory basis (settlementInput: false), not with an unavailable state',
    );
    await expect(
      office.getByText(/winteri[sz]ation status.*(unavailable|not published)/i),
    ).toBeVisible();
  });

  test('No raw pivot id, tool name or JSON appears; the pivot is a named picker and the date is bounded to the open window with today as its default.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Frost watch & winterisation')).toBeVisible();
    test.fail(
      true,
      'gap: no pivot service dialog exists - checklist rows print the raw record id in mono and the raw field key in title case instead of a named pivot (water-desk.tsx:1250-1251)',
    );
    await plainLanguage(page);
    await expect(office.getByText(/service date/i)).toBeVisible();
    await expect(office.getByText(/today/i).first()).toBeVisible();
  });

  test('The confirm step shows the cost, the exact status change and what it does not change before the player commits.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Winterisation checklist')).toBeVisible();
    test.fail(
      true,
      'gap: there is no service confirm step showing the cost, the status before -> after and what the service will not change; the 6,000c fee posts at order creation, before the work is done (IW-02)',
    );
    await expect(office.getByText(/status before.*after/i)).toBeVisible();
    await expect(office.getByText(/does not change/i).first()).toBeVisible();
  });

  test('The service receipt stays in the dialog with the status before -> after and the deadline after the booking.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Frost watch & winterisation')).toBeVisible();
    test.fail(
      true,
      'gap: no service receipt exists - there is no booking flow that could keep the status before -> after and the post-booking deadline on screen; the fee is not once-keyed, so a retry after a cancelled order posts again (IW-02)',
    );
    await expect(office.getByText(/Back to the desk/i)).toBeVisible();
    await expect(office.getByText(/deadline after/i)).toBeVisible();
  });

  test('The countdown, temperatures and money carry units and read as text, and an unpublished status shows unavailable with a reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Winterisation checklist')).toBeVisible();
    test.fail(
      true,
      'gap: there is no countdown readout as text, and an unpublished status is omitted rather than shown as unavailable with a reason; temperatures and money are flat constants (6,000c / 65,000c) with no field-scale quote (IW-05)',
    );
    await expect(office.getByText(/days? remaining/i)).toBeVisible();
    await expect(office.getByText(/Status unavailable.*reason/i)).toBeVisible();
  });

  test('At 360 px the tab has no horizontal overflow and a test names the deadline warnings at 7 and 2 days.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no Winterisation tab, and the desk never warns at 7 and 2 days before the deadline - the day-280 deadline is enforced only by the burst rule (stage 2)',
    );
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    await noOverflow360(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/deadline.*7 days/i)).toBeVisible();
    await expect(office.getByText(/deadline.*2 days/i)).toBeVisible();
  });
});
