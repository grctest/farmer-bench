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
 * Goose pressure - gameplay UX prompt
 *
 * Where it appears (Guided Farm): `Wildlife` chip with a goose silhouette and
 * pressure band, a Goose detail card, suggestion cards ("Geese are in season
 * near the pond - protect the seedling field"), journal and inbox.
 *
 * Analysis (Partially supported): the goose species card exists with its
 * season window, break-even line and a control catalogue, and stale
 * observations already disable install, but there is no flock badge, no season
 * wheel, no pressure meter against the threshold, no damage estimate in money,
 * no out-of-season flag on the install button, and no way to remove or inspect
 * an installed deterrent.
 *
 * Results (prompt_results/entity-readiness/wildlife/goose): overall partially
 * functional; findings 0 critical, 2 high, 2 medium, 5 low - the charged no-op
 * scout (WLD-goose-H1) and the payback guard priced at an 18% loss the quality
 * path cannot deliver (WLD-goose-H2).
 */
const prompt = loadPrompt('plan-prompt/wildlife-02-goose.md');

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
  test('A student can scout and decide on a control without reading JSON or a tool name.', async ({
    page,
  }) => {
    const office = await openWildlife(page);
    await expect(office.getByText(/Break-even pressure/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the species card publishes the break-even line and an Install button, but there is no scout control on the card and the install button is enabled by any fresh field observation, prefilling the first scouted field',
    );
    await expect(
      office.getByRole('button', { name: /Scout geese/i }),
    ).toBeVisible();
  });

  test('The goose season and pressure are visible before the window.', async ({
    page,
  }) => {
    const office = await openWildlife(page);
    // The season is a sentence today: peak, spread and vulnerable days.
    await expect(office.getByText(/Peak day \d+/).first()).toBeVisible();
    await expect(
      office.getByText(/vulnerable day \d+-\d+/).first(),
    ).toBeVisible();
    await expect(office.getByText('In season').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no flock badge, no season wheel and no days-left clock - the short window is only a badge and a sentence, and pressure has no meter or threshold marker; results: the profile is peak day 120, spread 90, vulnerable days 0-150, and the pressure band runs 59 days past the damage window (WLD-goose-M2)',
    );
    await expect(office.getByText(/flock/i).first()).toBeVisible();
    await expect(office.getByText(/days left in the flock window/i)).toBeVisible();
    await expect(office.getByText(/Pressure [0-9.]+/).first()).toBeVisible();
  });

  test('Damage is a crop effect, not only a note.', async ({ page }) => {
    const office = await openWildlife(page);
    await expect(office.getByText(/Damage capped at/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the cap is a badge and any damage figure is a settled-looking per-control line from a record - fieldDamageFactor from the status tool is never read, so nothing ties damage to the stand or yield; results: goose damage is at most 0.03 per animal-day, a ~0.67% season yield bound, while the guard prices 18% (WLD-goose-H2)',
    );
    await expect(office.getByText(/Estimated loss/i)).toBeVisible();
    await expect(office.getByText(/of crop value/i).first()).toBeVisible();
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
      'gap: the catalogue lists cost, efficacy and duration but no habituation before purchase; installed rows print a two-state habituation (fresh or ignored) with efficacy and days left "not reported"',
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
      'gap: the card explains break-even and the engine refuses below it, but the Install button carries no verdict and advisoryOnly is not exposed on the curated action - no labelled override is offered; results: the published thresholds are 0.132 (repellent) and 0.270 (bird netting), both priced from the unattainable 18% loss (WLD-goose-H2)',
    );
    await expect(
      office.getByText(/Below break-even - controls cost more than they save/i),
    ).toBeVisible();
  });

  test('The cap and stale-observation rules are enforced with reasons.', async ({
    page,
  }) => {
    const office = await openWildlife(page);
    await expect(office.getByText(/\d+ of \d+ controls/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the badge counts one species while the engine cap is per field, so it can understate the count; the cap reason is only a title tooltip and the refusal is the generic RECORD_CAP_EXCEEDED, while staleness is judged farm-wide; results: a stale sighting still feeds install and status from hidden un-noised pressure (WLD-goose-M1)',
    );
    await expect(office.getByText(/Control cap reached/i)).toBeVisible();
  });

  test('The result appears in the journal/inbox and a rejection changes nothing.', async ({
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
    await expect(office.getByText('Geese', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: species and controls are named in the catalogue, but installed rows and record lists print raw ids in mono text and there is no per-species card region',
    );
    await expect(office.getByRole('region', { name: 'Geese' })).toBeVisible();
  });

  test('The install ends on a receipt with cost, efficacy and days; the deal line and break-even verdict sit on the button before commitment.', async ({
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

  test("An out-of-season install is flagged in words before the press, not only by the wheel's colour; a test names the flag.", async ({
    page,
  }) => {
    const office = await openWildlife(page);
    await expect(office.getByText('Geese', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: the season state is only an In season/Off season badge on the card - no line above the Install button says in words whether geese are active, and the engine does not refuse an out-of-season install; results: pressure is host-gated and seasonal but the vulnerable window ends at day 150 while the band runs to 209 (WLD-goose-M2)',
    );
    await expect(office.getByText(/geese are not active/i)).toBeVisible();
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
      'gap: the cap is stated, but no damage estimate is drawn or labelled as an estimate - only a settled-looking damage figure per installed control; results: the engine caps at 18%, and the goose quality path can remove at most ~0.67% (WLD-goose-H2)',
    );
    await expect(office.getByText(/Estimated .*damage/i)).toBeVisible();
  });

  test('At 360 px the goose card has no horizontal overflow, 44 px targets and axe is clean.', async ({
    page,
  }) => {
    await openWildlife(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the goose content is a species card inside the Pests desk, not its own card surface, and its Install and Remove buttons are size="sm" (28 px), below the 44 px target',
    );
    await axeClean(page, { dialog: true });
    await expect(
      page.getByRole('region', { name: /Goose card/i }),
    ).toBeVisible();
  });
});
