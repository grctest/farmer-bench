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
import {
  axeClean,
  noEngineIds,
  noOverflow360,
} from '../../support/probes.ts';

/**
 * Custom hire services - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Custom hire" card under Services with
 * local demand; an offer publisher; a job board; a job calendar; a settlement
 * ticket; a standing card.
 *
 * Analysis (Partially supported): a custom-hire offer board, a side-income
 * card, quote and accept actions and a real engine settlement with phase caps
 * and late liability exist, but the board shows only an id, rate and units,
 * there is no job detail, no phase-cap meter, no standing card and no margin
 * shown before accepting.
 *
 * Results (prompt_results/agent-sales-readiness-v2/57-custom-hire-farmer):
 * works with findings; findings 0 high, 4 medium, 2 low - phase and season caps
 * are tracked in two independent ledgers (F1), late liability and standing are
 * caller-attested (F2), the same posted offer can settle through both tools
 * (F3) and one late path applies the neighbour standing penalty twice (F4);
 * the raw client id misses the standing authority (F5) and the Night phase cap
 * is unreachable (F6).
 */
const prompt = loadPrompt('sales-prompts/57-custom-hire-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can publish an offer, book a job and settle income without JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The board and its verbs are real.
    await expect(office.getByRole('heading', { name: 'Custom hire' })).toBeVisible();
    await expect(office.getByRole('button', { name: 'Post an offer' })).toBeVisible();
    await expect(
      office.getByRole('button', { name: 'Record the job' }).first(),
    ).toBeVisible();
    const quote = await openAction(page, 'quote-job');
    await expect(quote.locator('input, select').first()).toBeVisible();
    // But the offer row is an id, a rate and a unit count - no job detail.
    await expect(office.getByText(/Hansen|neighbour/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the offer view keeps only offerId, rateCents, units and a licence flag - service, neighbour name and deadline are dropped, so there is no job detail to read before booking',
    );
    await expect(office.getByText(/Hansen|neighbour/i).first()).toBeVisible();
  });

  test('Settlement is tied to a published offer; the player cannot type an arbitrary amount.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'record-side-income');
    // The settlement form carries the offer and no amount field.
    await expect(action.getByLabel(/offer/i)).toBeVisible();
    await expect(
      action.getByRole('spinbutton', { name: /amount|price|revenue/i }),
    ).toHaveCount(0);
  });

  test('The margin breakdown is visible before accepting a job.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'accept-job');
    // No margin, fuel, labour or wear lines exist before accepting.
    await expect(action.getByText(/margin/i)).toHaveCount(0);
    await expect(action.getByText(/fuel|labour|wear/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: nothing previews gross, capped and net - the margin table (rate x units, fuel, labour, wear, total) does not exist, so the cap truncation and liability are invisible before acceptance',
    );
    await expect(action.getByText(/margin/i)).toBeVisible();
  });

  test('Phase caps are enforced and explained at the moment they bind.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Only the season cap is published, unlabelled as such.
    await expect(office.getByText(/cap /i).first()).toBeVisible();
    await expect(office.getByText(/this phase:/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: F1 (Medium) - the per-phase caps are applied at settlement but never published, and the two settlement tools keep separate cap ledgers; the board shows one ambiguous capCents (the season cap) with no phase meter and no reset day',
    );
    await expect(office.getByText(/this phase:/i)).toBeVisible();
  });

  test('A late job debits cash or standing and explains both effects.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'accept-job');
    // No deadline, no late liability, no standing hit is shown.
    await expect(action.getByText(/deadline|late liability/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: F2 (Medium) - late liability and the standing hit are computed only in settlement, from caller-attested daysLate/completed rather than the published offer deadline, and the deadline is dropped from the view',
    );
    await expect(action.getByText(/late liability/i)).toBeVisible();
  });

  test('Standing changes are visible with their causes.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The score is one number in the header - no band, trend or reasons.
    await expect(office.getByText(/standing \d+/)).toBeVisible();
    await expect(office.getByText(/completed on time|late by/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: F4 (Medium) - standing is one number with no band, trend, reason or per-delivery history, even though the engine posts standing with reasons and applies the neighbour penalty twice on one late path',
    );
    await expect(office.getByText(/completed on time|late by/i).first()).toBeVisible();
  });

  test('Cancelling shows the penalty before confirmation.', async ({ page }) => {
    await startFarm(page);
    // No cancel verb is offered for a booked custom job.
    await expect(
      page.getByRole('button', { name: /cancel (the )?job/i }),
    ).toHaveCount(0);
    test.fail(
      true,
      'gap: no cancel action exists, so there is no penalty preview before confirmation - the engine late/incomplete treatment is never shown first',
    );
    await expect(
      page.getByRole('button', { name: /cancel (the )?job/i }),
    ).toBeVisible();
  });

  test('A rejected settlement leaves cash unchanged and names the reason.', async ({
    page,
  }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const result = await submitTurn(request, sessionId, [
        { name: 'accept_custom_job', args: { offerId: 'ux-no-such-offer' } },
      ]);
      expect(result.ok, 'an unknown offer is refused').toBe(false);
      expect(result.code, 'the refusal names the reason').toBe('NO_OFFER');
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a rejected settlement leaves cash unchanged',
      ).toBe(cashBefore);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('No machine id, job id or tool name appears on the board or job detail; machines and crews are picked from named lists.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    // Offer rows lead with the raw offerId in mono.
    test.fail(
      true,
      'gap: custom-hire offer rows lead with the raw offerId in mono, and offers and machines are typed rather than picked from named lists',
    );
    await noEngineIds(page);
  });

  test('The rate is bounded and dollar-labelled, the margin estimate is labelled as such, and Settle offers no editable amount.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The rate is money, but it is neither bounded by a band nor paired with
    // an estimate label.
    await expect(office.getByText(/^\$\d/).first()).toBeVisible();
    await expect(office.getByText(/estimate/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the rate has no neighbour-band bounds or band source, and no margin estimate is shown at all, labelled or otherwise',
    );
    await expect(office.getByText(/estimate/i).first()).toBeVisible();
  });

  test('The booking Review shows rate, margin estimate, capacity, phase cap remaining and late liability before acceptance.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'accept-job');
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(action.getByText(/phase cap/i)).toHaveCount(0);
    await expect(action.getByText(/late liability/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the Review is a generic dry-run - rate, margin, owner hours versus budget, phase cap remaining and late liability are not shown before acceptance',
    );
    await expect(action.getByText(/phase cap/i)).toBeVisible();
  });

  test('Settlement ends in an in-dialog receipt that reconciles to the phase cap meter and standing card.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'record-side-income');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    // The receipt is generic; there is no cap meter or standing card to
    // reconcile to.
    await expect(action.getByText(/Receipt|That is done|That did not go through/)).toBeVisible();
    test.fail(
      true,
      'gap: the receipt keeps four cents lines and reconciles to no phase cap meter or standing card, because neither surface exists',
    );
    await expect(action.getByText(/phase cap/i)).toBeVisible();
    await expect(action.getByText(/standing/i)).toBeVisible();
  });

  test('The booking and settlement flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'accept-job');
    await expect(action).toBeVisible();
    test.fail(
      true,
      'gap: the booking flow is a generic form with no margin table, cap meter or standing card to keyboard through',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
