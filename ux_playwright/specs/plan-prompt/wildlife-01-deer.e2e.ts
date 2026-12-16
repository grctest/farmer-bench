import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  openTray,
  sessionDetail,
  stopSession,
  submitTurn,
  turnContext,
  type CallSpec,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Deer pressure - gameplay UX prompt
 *
 * Where it appears (Guided Farm): `Wildlife` chip on field cards with a
 * silhouette and pressure band, a Deer detail card in a `Wildlife` group,
 * suggestion cards ("Deer pressure is above break-even in Field 3 - consider a
 * fence"), journal and inbox.
 *
 * Analysis (Partially supported): a deer species card with break-even text, a
 * control catalogue with costs, a stale-aware wildlife chip and an
 * economic-refusal gate already exist, but there is no pressure meter or
 * threshold marker, no season wheel, no damage estimate in money, no
 * below-break-even override, and installed controls never show efficacy, days
 * or habituation.
 *
 * Results (prompt_results/entity-readiness/wildlife/deer): overall partially
 * functional; findings 0 critical, 2 high, 1 medium, 2 low - scouting charges
 * and claims activation while recording nothing (DR-01) and the payback guard
 * multiplies daily damage by exposure days (DR-04).
 */
const prompt = loadPrompt('plan-prompt/wildlife-01-deer.md');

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
  test('A student can scout, read the threshold and install a control without reading JSON or a tool name.', async ({
    page,
  }) => {
    const office = await openWildlife(page);
    await expect(office.getByText(/Break-even pressure/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the species card publishes the break-even line and an Install button, but there is no scout control on the card and the install button is enabled whenever any field has a fresh observation, prefilling the first chip rather than the species card being read; results: DR-01 - scouting can post its fee and report seamActive true while recording nothing, and DR-02 - an install alone silently activates the damage seam and reads hidden pressure',
    );
    await expect(
      office.getByRole('button', { name: /Scout deer/i }),
    ).toBeVisible();
  });

  test('The deer pressure and its season are visible.', async ({ page }) => {
    const office = await openWildlife(page);
    // The season is a sentence today: peak, spread and vulnerable days.
    await expect(office.getByText(/Peak day \d+/).first()).toBeVisible();
    await expect(office.getByText(/vulnerable day \d+-\d+/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the season is a sentence only - there is no season wheel or ring, and no pressure meter with a threshold marker (the break-even value is prose)',
    );
    await expect(office.getByText(/Pressure [0-9.]+/).first()).toBeVisible();
    await expect(office.getByRole('img', { name: /season/i }).first()).toBeVisible();
  });

  test('Damage is shown as a crop effect, not only a note.', async ({
    page,
  }) => {
    const office = await openWildlife(page);
    await expect(office.getByText(/Damage capped at/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the cap is a badge and any damage figure is a settled-looking per-control line from a record - there is no estimated loss in money or as a share of crop value tied to the stand or yield; results: deer damage is at most 0.045 per animal-day (4.5% at full pressure), but the guard prices an 18% loss and the threshold floor makes damage a step (DR-03, DR-04)',
    );
    await expect(office.getByText(/Estimated loss/i)).toBeVisible();
    await expect(office.getByText(/of crop value/i).first()).toBeVisible();
  });

  test('Controls show cost, efficacy, duration and habituation before purchase.', async ({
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
      'gap: the catalogue lists cost, efficacy and duration but no habituation before purchase; installed rows only print a two-state habituation (fresh or ignored) with efficacy and days left "not reported"',
    );
    await expect(
      office.getByRole('columnheader', { name: /Habituation/i }),
    ).toBeVisible();
  });

  test('Below-threshold purchases are discouraged and require an explicit override.', async ({
    page,
  }) => {
    const office = await openWildlife(page);
    await expect(office.getByText(/Break-even pressure/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the card explains break-even and the engine refuses below it, but the Install button carries no verdict and advisoryOnly is not exposed on the curated action - no labelled override is offered; results: the published thresholds are 0.132 (repellent) and 0.370 (fence), but DR-04 prices them from an 18% loss the deer band cannot deliver, so the fence should never be recommended from deer alone',
    );
    await expect(
      office.getByRole('checkbox', { name: /override/i }),
    ).toBeVisible();
    await expect(office.getByText(/0\.13/).first()).toBeVisible();
  });

  test('The four-control cap is enforced with a clear reason.', async ({
    page,
  }) => {
    const office = await openWildlife(page);
    await expect(office.getByText(/\d+ of \d+ controls/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the badge counts one species against the field cap while the engine counts every control on the field, so it can read "0 of 4" while install is refused; the cap reason lives only in the Install title and the refusal is the generic RECORD_CAP_EXCEEDED; results: the cap is 4 active controls per field, a duplicate is DUPLICATE_CONTROL and a fifth is RECORD_CAP_EXCEEDED (stage-5)',
    );
    await expect(office.getByText(/Control cap reached/i)).toBeVisible();
  });

  test('Stale observations are labelled and cannot be silently used.', async ({
    page,
  }) => {
    const office = await openWildlife(page);
    await expect(
      office.getByText(/No wildlife observation on any field/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the stale flag is a badge and the install reason a title tooltip, and staleness is judged farm-wide rather than per field - nothing is scouted yet, so no stale observation exists to label; results: a stale sighting still drives install and status from un-noised hidden pressure (DR-02), and no alert fires when a control expires or an observation goes stale (DR-05)',
    );
    await expect(office.getByText(/Scout again/)).toBeVisible();
  });

  test('The result appears in the journal/inbox and a rejected action changes nothing.', async ({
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
    await openTray(page, 'Journal');
    await expect(
      page.getByRole('region', { name: /Journal turns/ }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or control id appears on a player surface; species, field and control are labelled by name.', async ({
    page,
  }) => {
    const office = await openWildlife(page);
    await expect(office.getByText('Deer', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: species and controls are named in the catalogue, but installed rows and record lists print raw ids in mono text and there is no per-species card region',
    );
    await expect(office.getByRole('region', { name: 'Deer' })).toBeVisible();
  });

  test('The install ends on a receipt with cost, efficacy and days; the deal line and the break-even verdict sit on the button before commitment.', async ({
    page,
  }) => {
    const office = await openWildlife(page);
    await expect(
      office.getByRole('columnheader', { name: 'Efficacy' }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: Install opens the generic action form; its button states no deal line (control, cost, efficacy, days) and no break-even verdict',
    );
    await expect(
      office.getByRole('button', { name: /efficacy.*\d+ days/i }),
    ).toBeVisible();
  });

  test('A stale observation disables Install with a visible reason and `Scout again`; a test names the stale case.', async ({
    page,
  }) => {
    const office = await openWildlife(page);
    test.fail(
      true,
      'gap: the stale handling is a badge plus an Install title tooltip, with no visible reason text on the face and no Scout again beside the button',
    );
    await expect(office.getByText(/Scout again/)).toBeVisible();
  });

  test('The damage estimate is labelled an estimate with its cap, never a settled loss; a test names the label.', async ({
    page,
  }) => {
    const office = await openWildlife(page);
    await expect(
      office.getByText(/Damage capped at \d+% of crop value/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the cap is stated, but no damage estimate is drawn or labelled as an estimate - only a settled-looking damage figure per installed control; results: the engine caps wildlife damage at 18% (not the prompt\'s 40%), and the deer band itself tops out at 4.5% (DR-04)',
    );
    await expect(office.getByText(/Estimated .*damage/i)).toBeVisible();
  });

  test('At 360 px the deer card has no horizontal overflow, 44 px targets and axe is clean.', async ({
    page,
  }) => {
    await openWildlife(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the deer content is a species card inside the Pests desk, not its own card surface, and its Install and Remove buttons are size="sm" (28 px), below the 44 px target',
    );
    await axeClean(page, { dialog: true });
    await expect(page.getByRole('region', { name: /Deer card/i })).toBeVisible();
  });
});
