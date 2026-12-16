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
 * Crow pressure - gameplay UX prompt
 *
 * Where it appears (Guided Farm): `Wildlife` chip with a crow silhouette after
 * planting, a Crow detail card, suggestion cards ("Crows are working the new
 * corn - protect the stand"), journal and inbox.
 *
 * Analysis (Partially supported): crows exist as one of five species on a
 * shared Wildlife card with the netting catalogue, a break-even sentence and
 * one honest sunflower bird-exposure read, but the card has no crow pressure of
 * its own, no season wheel or vulnerable-stage banner, no scare device or
 * habituation story, no stand or lot damage estimate for corn and soybean, and
 * the cap is counted farm-wide.
 *
 * Results (prompt_results/entity-readiness/wildlife/crow): overall partially
 * functional; findings 0 critical, 2 high, 3 medium, 5 low - the charged no-op
 * scout (WLD-crow-H1) and the payback overstatement (WLD-crow-H2), while the
 * sunflower harvest bird path is decoupled from crow pressure (WLD-crow-M3).
 */
const prompt = loadPrompt('plan-prompt/wildlife-03-crow.md');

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
  test('A student can scout and protect a stand without reading JSON or a tool name.', async ({
    page,
  }) => {
    const office = await openWildlife(page);
    await expect(office.getByText(/Break-even pressure/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the species card publishes the break-even line and an Install button, but there is no scout control on the card and the install field is hard-bound to the first scouted chip; results: WLD-crow-H1 - scouting can charge its fee and report seamActive true while the engine records nothing, and WLD-crow-M2 gives 39 days of pressure past the damage window',
    );
    await expect(
      office.getByRole('button', { name: /Scout crows/i }),
    ).toBeVisible();
  });

  test('The vulnerable crop stage and the crow season are visible.', async ({
    page,
  }) => {
    const office = await openWildlife(page);
    // The season is a sentence today: peak, spread and vulnerable days.
    await expect(office.getByText(/vulnerable day \d+-\d+/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no vulnerable-stage banner - vulnerability is only a run-day window plus a planted stand, so a seedling and a mature stand read the same and no days of risk can be shown; results: the profile is peak day 200, spread 100, vulnerable days 40-260, with the pressure band positive on days 101-299 (WLD-crow-M2)',
    );
    await expect(
      office.getByText(/Seedlings - crows can pull the stand/i),
    ).toBeVisible();
    await expect(office.getByText(/\d+ days? of risk left/i)).toBeVisible();
  });

  test('A peak/active-window mismatch is shown, not hidden.', async ({
    page,
  }) => {
    const office = await openWildlife(page);
    await expect(
      office.getByText(/Peak day \d+, spread \d+ days; vulnerable day \d+-\d+/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: both numbers appear only inside one summary sentence - there is no season wheel and no note explaining a peak that falls outside the active window; results: peak 200 sits inside 40-260 today (nothing should be invented), but the band/window mismatch is real on days 261-299 (WLD-crow-M2)',
    );
    await expect(
      office.getByText(/peak day falls outside its active window/i),
    ).toBeVisible();
  });

  test('Damage is a stand or lot effect, not only a note.', async ({
    page,
  }) => {
    const office = await openWildlife(page);
    await expect(office.getByText(/Damage capped at/).first()).toBeVisible();
    test.fail(
      true,
      'gap: corn and soybean crow damage only moves a hidden yield factor - no stand count, lot-quality path or per-species damage estimate reaches the UI, and the only crow-adjacent number is sunflower bird exposure tied to netting; results: WLD-crow-M3 - harvest bird loss reads only crop, days past maturity and netting, never seeded crow pressure, and WLD-crow-H2 prices 12,600¢/acre preventable against a ~505¢/acre quality-path maximum',
    );
    await expect(office.getByText(/stand loss/i)).toBeVisible();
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
      'gap: the catalogue lists cost, efficacy and duration but no habituation before purchase; installed rows print "not reported" for efficacy, days left and habituation',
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

  test('The cap and stale observations are enforced with reasons.', async ({
    page,
  }) => {
    const office = await openWildlife(page);
    await expect(office.getByText(/\d+ of \d+ controls/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the badge counts a species across every field while the engine caps per field; the cap reason is only a title tooltip, the refusal is the generic RECORD_CAP_EXCEEDED, and the stale gate only fires when every scouted field is stale; results: a stale sighting still drives status and install from hidden un-noised pressure (WLD-crow-M1)',
    );
    await expect(office.getByText(/Control cap reached/i)).toBeVisible();
    await expect(office.getByRole('button', { name: /Scout again/i })).toBeVisible();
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

  test('The pressure meter reads `Not scouted` (never 0) before the first observation, and every ¢ figure carries its unit and the 40% cap.', async ({
    page,
  }) => {
    const office = await openWildlife(page);
    await expect(
      office.getByText(/Damage capped at \d+% of crop value/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: an unscouted field is simply absent from the wildlife list, so the meter never says Not scouted; the cap shown is the engine\'s 18%, not the prompt\'s 40%; results: crow is peak day 200, spread 100, vulnerable 40-260, 0.025 damage per animal-day (stage-1)',
    );
    await expect(office.getByText('Not scouted')).toBeVisible();
  });

  test('The install dialog shows cost, cash before → after, efficacy, duration and break-even before confirm, and ends in a receipt with `Do another`.', async ({
    page,
  }) => {
    const office = await openWildlife(page);
    await expect(
      office.getByRole('columnheader', { name: 'Efficacy' }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: Install opens the generic action form; it shows no cash before → after line, no break-even verdict and no receipt with Do another',
    );
    await expect(
      office.getByRole('button', { name: /Do another/i }),
    ).toBeVisible();
  });

  test('`Install` is never disabled without its reason and next action on the face (cap, cash gap, stale scouting).', async ({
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

  test('The card and install dialog are axe serious/critical clean, keyboard-complete with Escape and focus return, and have no horizontal overflow at 360 px.', async ({
    page,
  }) => {
    await openWildlife(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no install dialog, and the species card has no keyboard path or focus return of its own',
    );
    await axeClean(page, { dialog: true });
    await expect(
      page.getByRole('dialog', { name: /Install/i }),
    ).toBeVisible();
  });

  test('A test names the behaviour: a stale observation blocks install, a peak/window mismatch is shown, and a refusal changes no cash and no control count.', async ({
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
      'gap: no stale observation can block install yet (the gate is farm-wide and the engine falls back to hidden pressure), and the peak/window mismatch has no dedicated note - only the raw numbers in the summary sentence',
    );
    await expect(
      office.getByText(/peak day falls outside its active window/i),
    ).toBeVisible();
  });
});
