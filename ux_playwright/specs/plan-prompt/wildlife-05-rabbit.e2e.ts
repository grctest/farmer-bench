import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
  turnContext,
  type CallSpec,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Rabbit pressure - gameplay UX prompt
 *
 * Where it appears (Guided Farm): `Wildlife` chip with a rabbit silhouette,
 * Rabbit detail card, suggestion cards ("Rabbit browse on the new rows -
 * protect the field edge"), journal and inbox.
 *
 * Analysis (Partially supported): rabbits appear on the shared Wildlife card
 * with a meaningful spring in-season badge, the repellent row in the catalogue
 * and a threshold sentence, but there is no rabbit pressure, no spring wheel or
 * days-left, no edge model or browse note, no rabbit fence, no damage estimate,
 * and installed repellent cannot show its unusually fast habituation or be
 * replaced.
 *
 * Results (prompt_results/entity-readiness/wildlife/rabbit): overall partially
 * functional; findings 0 critical, 2 high, 3 medium, 6 low - the charged no-op
 * scout (WLD-rabbit-H1), the payback overstatement (WLD-rabbit-H2) and the
 * short-lived multi-target repellent (WLD-rabbit-M3).
 */
const prompt = loadPrompt('plan-prompt/wildlife-05-rabbit.md');

/** Open the Farm office on the Pest desk's wildlife group. */
async function openWildlife(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Pests');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Wildlife controls')).toBeVisible();
  return office;
}

/**
 * Submit one turn through the API and wait for it to settle. The turn
 * endpoint answers before the engine finishes, so the next turn id is the
 * signal that the receipt exists.
 */
async function submitAndSettle(
  page: Page,
  sessionId: string,
  calls: readonly CallSpec[],
): Promise<{ readonly ok?: boolean; readonly code?: string }> {
  const before = await turnContext(page.request, sessionId);
  await submitTurn(page.request, sessionId, calls);
  await expect
    .poll(async () => (await turnContext(page.request, sessionId)).turnId, {
      timeout: 30_000,
    })
    .not.toBe(before.turnId);
  const detail = await sessionDetail(page.request, sessionId);
  const inbox = (detail.inbox ?? []) as readonly {
    readonly ok?: boolean;
    readonly code?: string;
  }[];
  return inbox[inbox.length - 1] ?? {};
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can scout and control rabbits without reading JSON or a tool name.', async ({
    page,
  }) => {
    const office = await openWildlife(page);
    await expect(office.getByText(/Break-even pressure/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the species card publishes the break-even line and an Install button, but there is no scout control on the card and the install field is hard-bound to the first scouted chip; results: WLD-rabbit-H1 - a scout on an all-zero draw posts the fee and reports seamActive true while nothing is recorded',
    );
    await expect(
      office.getByRole('button', { name: /Scout rabbits/i }),
    ).toBeVisible();
  });

  test('The spring season and peak are visible.', async ({ page }) => {
    const office = await openWildlife(page);
    // The season is a sentence today, with an honest in-season badge.
    await expect(office.getByText(/Peak day \d+/).first()).toBeVisible();
    await expect(office.getByText(/vulnerable day \d+-\d+/).first()).toBeVisible();
    await expect(office.getByText('In season').first()).toBeVisible();
  });

  test('Damage is a crop or lot effect, not only a note.', async ({
    page,
  }) => {
    const office = await openWildlife(page);
    await expect(office.getByText(/Damage capped at/).first()).toBeVisible();
    test.fail(
      true,
      'gap: damage is one hidden whole-field yield factor plus a cap badge - there is no per-field estimate in money, no edge share, no crop name and no lot-quality read; results: the season quality bound is 0.78% on soybean (780¢/acre) against a 900¢/acre repellent, while the guard prices 6,840¢/acre (WLD-rabbit-H2)',
    );
    await expect(office.getByText(/Estimated loss/i)).toBeVisible();
  });

  test('Controls show cost, efficacy, duration and habituation.', async ({
    page,
  }) => {
    const office = await openWildlife(page);
    for (const column of ['Cost', 'Efficacy', 'Lasts']) {
      await expect(
        office.getByRole('columnheader', { name: column }).first(),
      ).toBeVisible();
    }
    test.fail(
      true,
      'gap: the catalogue lists cost, efficacy and duration but no habituation before purchase; installed rows print "not reported" for efficacy, days left and habituation even though repellent habituates fastest (0.009/day); results: repellent is 900¢/acre, 0.38 efficacy, 30-day persistence and reaches ~0.11 efficacy at expiry, so covering the 90-day window needs three purchases (WLD-rabbit-M3)',
    );
    await expect(
      office.getByRole('columnheader', { name: /Habituation/i }),
    ).toBeVisible();
  });

  test('Below-threshold purchases are discouraged.', async ({ page }) => {
    const office = await openWildlife(page);
    await expect(office.getByText(/Break-even pressure/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the card explains break-even and the engine refuses below it, but the Install button carries no verdict and advisoryOnly is not exposed on the curated action - no labelled override is offered',
    );
    await expect(
      office.getByText(/Below break-even - controls cost more than they save/i),
    ).toBeVisible();
  });

  test('The cap and stale observations are enforced.', async ({ page }) => {
    const office = await openWildlife(page);
    await expect(office.getByText(/\d+ of \d+ controls/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the badge counts a species across every field while the engine caps per field; the cap reason is only a title tooltip and the stale gate only fires when every scouted field is stale; results: a stale sighting still drives install and status from hidden un-noised pressure (WLD-rabbit-M1)',
    );
    await expect(office.getByText(/Control cap reached/i)).toBeVisible();
  });

  test('The result appears in the journal/inbox and a refusal changes nothing.', async ({
    page,
  }) => {
    await startFarm(page);
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const outcome = await submitAndSettle(page, sessionId, [
        { name: 'scout_wildlife', args: { field_id: 'F-999' } },
      ]);
      expect(
        outcome.ok,
        'scouting a field that does not exist is refused',
      ).toBe(false);
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a refused scouting visit spends nothing',
      ).toBe(cashBefore);
      expect(
        outcome.code,
        'the refusal carries a specific code',
      ).toBeTruthy();
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('The spring window and days left are visible before fencing, and a fence set after it opens is labelled late rather than hidden.', async ({
    page,
  }) => {
    const office = await openWildlife(page);
    await expect(office.getByText('In season').first()).toBeVisible();
    test.fail(
      true,
      'gap: the badge says the window is open, but no days-left countdown is drawn (no wheel) and a fence bought now is never labelled late; rabbit fencing does not exist in the catalogue at all; results: the band is positive days 0-169 while the vulnerable window ends at day 90, 79 days of pressure with no possible damage (WLD-rabbit-M2)',
    );
    await expect(office.getByText(/Late for this window/i)).toBeVisible();
    await expect(office.getByText(/\d+ days? left/i).first()).toBeVisible();
  });

  test('Browse damage is an estimate that names the crop, the edge share and the 40% cap, never a settled loss.', async ({
    page,
  }) => {
    const office = await openWildlife(page);
    await expect(
      office.getByText(/Damage capped at \d+% of crop value/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the cap is stated, but no browse estimate is drawn or labelled - neither the crop nor the edge share is named, and the engine caps at 18%, not the 40% the prompt names; results: the pressure model has no hedgerow or edge term, so an edge share cannot be truthful yet (stage-2), and the payback guard overstates the loss (WLD-rabbit-H2)',
    );
    await expect(office.getByText(/edge share/i)).toBeVisible();
  });

  test('`Install` is never disabled without a written reason (cap, cash gap, stale count) and a next action.', async ({
    page,
  }) => {
    const office = await openWildlife(page);
    await expect(
      office.getByRole('button', { name: 'Install' }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the disabled Install reason lives only in its title tooltip; no reason text and next action is printed beside the button',
    );
    await expect(office.getByText(/Control cap reached/i)).toBeVisible();
  });

  test('Card and install dialog pass axe, keyboard (Escape, focus return) and 360 px overflow checks.', async ({
    page,
  }) => {
    await openWildlife(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no install dialog, the species card has no keyboard path or focus return of its own, and its controls are size="sm" buttons below 44 px',
    );
    await axeClean(page, { dialog: true });
    await expect(page.getByRole('dialog', { name: /Install/i })).toBeVisible();
  });

  test('A test names the behaviour: the observation names where the sightings were, habituation lowers efficacy visibly, and a refusal changes nothing.', async ({
    page,
  }) => {
    await startFarm(page);
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const outcome = await submitAndSettle(page, sessionId, [
        { name: 'scout_wildlife', args: { field_id: 'F-999' } },
      ]);
      expect(
        outcome.ok,
        'scouting a field that does not exist is refused',
      ).toBe(false);
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a refusal changes no cash',
      ).toBe(cashBefore);
    } finally {
      await stopSession(request, sessionId);
    }
    const office = await openWildlife(page);
    await expect(office.getByText(/\d+ of \d+ controls/).first()).toBeVisible();
    test.fail(
      true,
      'gap: observations store a pressure map only, so the observation line never names where sightings were, and habituation is only a recorded label - it never lowers an efficacy number on screen; results: repellent efficacy really does fall by 0.009/day (0.38 -> 0.11 over its 30 days) but no surface reads it (WLD-rabbit-M3)',
    );
    await expect(office.getByText(/Sightings at/)).toBeVisible();
    await expect(office.getByText(/efficacy \d+% → \d+%/)).toBeVisible();
  });
});
