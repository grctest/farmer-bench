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
 * Vole pressure - gameplay UX prompt
 *
 * Where it appears (Guided Farm): `Wildlife` chip with a vole silhouette
 * during damp or cold spells, a Vole detail card, suggestion cards ("Vole runs
 * found near the root cellar field - inspect before winter"), journal and
 * inbox.
 *
 * Analysis (Partially supported): voles share the same general Wildlife card,
 * which shows the year-round window as a sentence, the rodent-control
 * catalogue and an installed list, but there is no vole pressure, no
 * storage-edge location or storage damage, no habitat note, no season wheel
 * with the early peak, no per-field cap, and no way to remove or replace a
 * habituated control.
 *
 * Results (prompt_results/entity-readiness/wildlife/vole): overall partially
 * functional; findings 0 critical, 2 high, 1 medium, 7 low - the charged no-op
 * scout (WLD-vole-H1) and the payback overstatement (WLD-vole-H2), with hidden
 * pressure in status/install (WLD-vole-M1).
 */
const prompt = loadPrompt('plan-prompt/wildlife-04-vole.md');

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
  test('A student can scout and act on voles without reading JSON or a tool name.', async ({
    page,
  }) => {
    const office = await openWildlife(page);
    await expect(office.getByText(/Break-even pressure/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the species card publishes the break-even line and an Install button, but there is no scout control on the card and the install field is hard-bound to the first scouted chip; results: WLD-vole-H1 - a scout on an all-zero draw still posts the fee and reports seamActive true while nothing is recorded',
    );
    await expect(
      office.getByRole('button', { name: /Scout voles/i }),
    ).toBeVisible();
  });

  test('The year-round season and early peak are visible.', async ({
    page,
  }) => {
    const office = await openWildlife(page);
    // The season is a sentence today: peak, spread and vulnerable days.
    await expect(
      office.getByText(/Peak day \d+, spread \d+ days; vulnerable day \d+-\d+/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the peak and the year-round window are only numbers in the summary sentence - no season wheel draws the early peak inside the year-round band, and the always-true In season badge says nothing about the day-30 peak; results: the profile is peak day 30, spread 120, vulnerable 0-365, and the pressure band is positive only on days 1-149 (WLD-vole-L6)',
    );
    await expect(office.getByText(/year-round band/i)).toBeVisible();
    await expect(office.getByText(/prepare controls before the peak/i)).toBeVisible();
  });

  test('Damage applies to the crop or storage, not just a note.', async ({
    page,
  }) => {
    const office = await openWildlife(page);
    await expect(office.getByText(/Damage capped at/).first()).toBeVisible();
    test.fail(
      true,
      'gap: damage is one hidden whole-field yield multiplier - there is no root-crop or storage damage card, no estimate in money and no stored-crop name, though the Storage desk has its own lot pest flags; results: the season quality bound is 1.12% on soybean (1,120¢/acre) against a 1,400¢/acre control, while the guard prices 11,160¢/acre (WLD-vole-H2)',
    );
    await expect(office.getByText(/Storage damage/i)).toBeVisible();
    await expect(office.getByText(/Root cellar.*estimate/i)).toBeVisible();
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
      'gap: the card explains break-even and the engine refuses below it, but the Install button carries no verdict and advisoryOnly is not exposed on the curated action - no labelled override is offered; results: the rodent-control threshold is 0.1254, priced from an 18% loss the damage path cannot deliver (WLD-vole-H2)',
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
      'gap: the badge counts a species across every field while the engine caps per field; the cap reason is only a title tooltip and the stale gate only fires when every scouted field is stale',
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

  test('Field and storage-edge scouting are separate labelled locations, and storage damage is an estimate that names the stored crop.', async ({
    page,
  }) => {
    const office = await openWildlife(page);
    await expect(office.getByText('Voles', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: the field picker lists fields only - no storage-edge target exists in the tool or projection - and no storage damage estimate names the stored crop',
    );
    await expect(
      office.getByRole('button', { name: /Root cellar edge/i }),
    ).toBeVisible();
    await expect(office.getByText(/Root cellar.*estimate/i)).toBeVisible();
  });

  test('An unsampled location reads `Not scouted`, never 0 pressure, and a stale count disables install with `Scout again` beside it.', async ({
    page,
  }) => {
    const office = await openWildlife(page);
    await expect(
      office.getByText(/No wildlife observation on any field/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: an unscouted field is simply absent, so the meter never reads Not scouted; the stale flag is a badge and the install reason a title tooltip, with no Scout again beside the button; results: a stale sighting still drives status and install from hidden un-noised pressure and status publishes the exact hidden damage factor (WLD-vole-M1)',
    );
    await expect(office.getByText('Not scouted')).toBeVisible();
    await expect(office.getByRole('button', { name: /Scout again/i })).toBeVisible();
  });

  test('The control count (`2 of 4`) is visible on the card and in the install dialog before purchase.', async ({
    page,
  }) => {
    const office = await openWildlife(page);
    await expect(office.getByText(/\d+ of 4 controls/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the count is a per-species badge on the species card, and the install flow is the generic action form with no control count and no cap reason in it; results: the engine cap is 4 active controls per field across all species (stage-5)',
    );
    await expect(office.getByText(/2 of 4/)).toBeVisible();
  });

  test('Card, wheel and install dialog are axe clean, keyboard-safe with Escape and focus return, and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    await openWildlife(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no season wheel and no install dialog, and the species card has no keyboard path or focus return of its own',
    );
    await axeClean(page, { dialog: true });
    await expect(page.getByRole('dialog', { name: /Install/i })).toBeVisible();
  });

  test('A test names the behaviour: both locations are offered, the early peak is drawn inside the year-round band, and a refused install spends nothing.', async ({
    page,
  }) => {
    await startFarm(page);
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const outcome = await submitAndSettle(page, sessionId, [
        {
          name: 'install_wildlife_control',
          args: { field_id: 'F-999', species: 'vole', control_id: 'raptor_perch' },
        },
      ]);
      expect(
        outcome.ok,
        'installing on a field that does not exist is refused',
      ).toBe(false);
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a refused install spends nothing',
      ).toBe(cashBefore);
    } finally {
      await stopSession(request, sessionId);
    }
    const office = await openWildlife(page);
    await expect(office.getByText(/\d+ of 4 controls/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the scout form never offers both locations and the wheel never draws the early peak inside the year-round band',
    );
    await expect(office.getByText(/early peak.*year-round/i)).toBeVisible();
  });
});
