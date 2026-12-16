import type { Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import {
  advanceSession,
  createSession,
  sessionDetail,
  stopSession,
  type SessionDetailView,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Grid-world-isolation farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the season header's session chip, Records >
 * Open seasons, the Compare view of two seasons, the field card's map checksum
 * and the Season report's Isolation evidence card.
 *
 * Analysis (Partially supported): the engine already isolates worlds - each
 * session gets its own GridWorld with a scoped roll-up cache and identity-keyed
 * memo - but the dashboard has no season chip, no open-seasons list, no
 * two-season checksum compare and no isolation evidence; only a Run-details
 * badge that names the cache scope as "world" and world rows in the Field desk
 * grid card.
 *
 * Results (prompt_results/agent-extra-readiness/spatial/13-grid-world-isolation-farmer):
 * mostly ready with observability leaks; findings 2 medium, 3 low -
 * get_grid_status mixes sessions' tick stats (MEDIUM-1), a zone commit
 * invalidates every live world's cache (MEDIUM-2), cache scopes are
 * process-ordered (LOW-1), disposing a world clears the global stats (LOW-2)
 * and the status payload lists every live cache scope (LOW-3).
 */
const prompt = loadPrompt('extra-prompts/spatial/13-grid-world-isolation-farmer.md');

/** The spatial slice of a session's turn context, as the grid publishes it. */
interface SpatialSlice {
  readonly worldScope?: string;
  readonly cacheVersion?: number;
  readonly cacheBumps?: number;
  readonly liveChecksum?: string;
}

function spatialOf(detail: SessionDetailView): SpatialSlice | undefined {
  return (detail.context as unknown as { spatial?: SpatialSlice }).spatial;
}

/** The session id of the farm open in the page. */
function sessionIdOf(page: Page): string {
  const sessionId = new URL(page.url()).searchParams.get('session');
  expect(sessionId, 'the farm is open in the page').not.toBeNull();
  return sessionId ?? '';
}

/** The HUD's Run details disclosure, opened. */
async function runDetails(page: Page) {
  const details = page.locator('details').filter({ hasText: 'Run details' });
  await details.locator('summary').click();
  return details;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Each open season has its own world and cache, shown in the header.', async ({
    page,
  }) => {
    await startFarm(page);
    const spatial = spatialOf(await sessionDetail(page.request, sessionIdOf(page)));
    expect(spatial?.worldScope, 'the session owns a grid world').toBeDefined();
    const details = await runDetails(page);
    await expect(
      details.getByText(new RegExp(`world ${spatial?.worldScope}`)),
      'the header names the world scope',
    ).toBeVisible();
    await expect(
      details.getByText(/cache v\d+/),
      'the header names the roll-up cache version',
    ).toBeVisible();
    test.fail(
      true,
      'gap: stage 1 and LOW-1 - the header collapses the two into one badge ("world <scope> · cache vN"), the scope is a process-ordered cache name rather than a stable world id, and LOW-3 lists every live cache scope in each session status; a second open season has no header surface at all',
    );
    await expect(page.getByText(/^w-[0-9a-f]{4}$/)).toBeVisible();
  });

  test("Editing one season never changes another season's checksum.", async ({
    page,
  }) => {
    test.slow();
    const request = page.request;
    const first = await createSession(request, { seed: '1' });
    const second = await createSession(request, { seed: '1' });
    try {
      // Warm both worlds one day so their checksums are published.
      await advanceSession(request, first.sessionId, 'day');
      await advanceSession(request, second.sessionId, 'day');
      const firstBefore = spatialOf(await sessionDetail(request, first.sessionId));
      const secondBefore = spatialOf(await sessionDetail(request, second.sessionId));
      expect(secondBefore?.liveChecksum).toBe(firstBefore?.liveChecksum);
      await advanceSession(request, first.sessionId, 'day');
      const firstAfter = spatialOf(await sessionDetail(request, first.sessionId));
      const secondAfter = spatialOf(await sessionDetail(request, second.sessionId));
      expect(firstAfter?.liveChecksum, 'the edited season changed').not.toBe(
        firstBefore?.liveChecksum,
      );
      expect(
        secondAfter?.liveChecksum,
        'the untouched season is byte-identical',
      ).toBe(secondBefore?.liveChecksum);
      expect(
        secondAfter?.worldScope,
        'the untouched season kept its world',
      ).toBe(secondBefore?.worldScope);
    } finally {
      await stopSession(request, first.sessionId);
      await stopSession(request, second.sessionId);
    }
  });

  test('Equal seeds in two seasons do not collide.', async ({ page }) => {
    test.slow();
    const request = page.request;
    const first = await createSession(request, { seed: '1' });
    const second = await createSession(request, { seed: '1' });
    try {
      // Warm both worlds so the spatial slice is published.
      await advanceSession(request, first.sessionId, 'day');
      await advanceSession(request, second.sessionId, 'day');
      const one = spatialOf(await sessionDetail(request, first.sessionId));
      const two = spatialOf(await sessionDetail(request, second.sessionId));
      expect(one?.worldScope, 'the first world is named').toBeDefined();
      expect(
        two?.worldScope,
        'equal seeds still get separate worlds',
      ).not.toBe(one?.worldScope);
      expect(one?.liveChecksum, 'the same seed starts from the same grid').toBe(
        two?.liveChecksum,
      );
    } finally {
      await stopSession(request, first.sessionId);
      await stopSession(request, second.sessionId);
    }
  });

  test('Closing one season leaves the other running.', async ({ page }) => {
    const request = page.request;
    const first = await createSession(request, { seed: '1' });
    const second = await createSession(request, { seed: '1' });
    try {
      const before = spatialOf(await sessionDetail(request, second.sessionId));
      await stopSession(request, first.sessionId);
      const after = await sessionDetail(request, second.sessionId);
      expect(
        after.context?.session.roundsLeft,
        'the other season still answers',
      ).toBeDefined();
      expect(
        spatialOf(after)?.liveChecksum,
        'the other season keeps its grid state',
      ).toBe(before?.liveChecksum);
    } finally {
      await stopSession(request, first.sessionId).catch(() => undefined);
      await stopSession(request, second.sessionId);
    }
  });

  test('A shared cache or cross-season checksum change is visible and reportable.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByRole('region', { name: 'Farmstead' })).toBeVisible();
    test.fail(
      true,
      'gap: MEDIUM-2 and LOW-3 - liveRollupCacheStats() has no consumer, so a shared-cache warning can never fire; zone commits in one season invalidate every live world cache, and no cross-season checksum change is shown - Compare has no checksum column and the journal records no isolation receipt',
    );
    await expect(page.getByText(/shared cache/i).first()).toBeVisible();
  });

  test('The Compare view states what is read-only.', async ({ page }) => {
    await page.goto('/compare');
    await expect(
      page.locator('#main').getByRole('heading', { name: 'Compare' }),
    ).toBeVisible();
    await expect(
      page.getByText('Two runs aligned by simulation day. No combined rank is computed.'),
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Select runs' })).toBeVisible();
    test.fail(
      true,
      'gap: the Compare view says no combined rank is computed but never states that comparing is read-only or which controls are read-only',
    );
    await expect(page.getByText(/read-only/i).first()).toBeVisible();
  });

  test('The session chip and compare columns lead with season names; world ids appear only in the detail disclosure.', async ({
    page,
  }) => {
    await startFarm(page, { name: 'Two Worlds Farm' });
    await expect(page.getByText('Two Worlds Farm').first()).toBeVisible();
    const details = await runDetails(page);
    await expect(details.getByText(/world world-\d+/)).toBeVisible();
    test.fail(
      true,
      'gap: LOW-1 - there is no session chip and no compare column; the world label is a process-ordered cache scope in Run details, nothing leads with the season name, and Compare takes pasted run references instead of season columns',
    );
    await expect(page.getByText(/Compare seasons/i).first()).toBeVisible();
  });

  test('The seed field is prefilled, whole-number validated, and the field is a picker rather than free text.', async ({
    page,
  }) => {
    await page.goto('/game');
    await expect(
      page.getByRole('heading', { name: 'Run a farm for a year.' }),
    ).toBeVisible();
    await page.getByText('Starting conditions').click();
    const seed = page.getByRole('textbox', { name: 'Seed', exact: true });
    await expect(seed, 'the seed is a free-text box, not a picker').toBeEditable();
    await expect(seed, 'the seed is empty by default').toHaveValue('');
    test.fail(
      true,
      'gap: the seed is an optional free-text input, empty by default, with no whole-number validation; the field is not a picker',
    );
    await expect(page.getByRole('combobox', { name: /field/i })).toBeVisible();
  });

  test('Opening a second season ends with an in-place receipt naming both checksums and the new world.', async ({
    page,
  }) => {
    await page.goto('/game');
    await expect(page.getByText('Continue a farm')).toBeVisible();
    test.fail(
      true,
      'gap: there is no "open a second season" flow - sessions are listed only before a farm opens, the Office has no seasons tab, and no receipt names both checksums and the new world',
    );
    await expect(page.getByText(/Season B opened/)).toBeVisible();
  });

  test('At 360 px the compare view has no horizontal overflow, and axe reports no serious or critical violations with the session menu open.', async ({
    page,
  }) => {
    await page.goto('/compare');
    await expect(
      page.locator('#main').getByRole('heading', { name: 'Compare' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no session menu on the Compare view to open; only the bare select-runs page can be checked',
    );
    await noOverflow360(page);
    await axeClean(page);
    await expect(page.getByRole('button', { name: /session menu/i })).toBeVisible();
  });

  test("A test names the behaviour: edit season A and assert season B's checksum is byte-identical.", async ({
    page,
  }) => {
    test.slow();
    const request = page.request;
    const a = await createSession(request, { seed: '1' });
    const b = await createSession(request, { seed: '1' });
    try {
      await advanceSession(request, a.sessionId, 'day');
      await advanceSession(request, b.sessionId, 'day');
      const bBefore = spatialOf(await sessionDetail(request, b.sessionId))
        ?.liveChecksum;
      const aBefore = spatialOf(await sessionDetail(request, a.sessionId))
        ?.liveChecksum;
      expect(bBefore, 'the warm grid publishes a checksum').toBeDefined();
      expect(bBefore, 'equal seeds start equal').toBe(aBefore);
      await advanceSession(request, a.sessionId, 'day');
      const aAfter = spatialOf(await sessionDetail(request, a.sessionId))
        ?.liveChecksum;
      const bAfter = spatialOf(await sessionDetail(request, b.sessionId))
        ?.liveChecksum;
      expect(aAfter, 'season A was edited and its checksum moved').not.toBe(
        aBefore,
      );
      expect(bAfter, "season B's checksum is byte-identical").toBe(bBefore);
    } finally {
      await stopSession(request, a.sessionId);
      await stopSession(request, b.sessionId);
    }
  });
});
