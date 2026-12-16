import type { Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Zone-observability farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Farm Map zone board, the zone alert
 * list, the paged field table, the page controls, the cause-chain detail, and
 * the briefing card that repeats zone alerts. A fidelity badge - "Standard" or
 * "Realism" - wherever zone detail is shown.
 *
 * Analysis (Partially supported): the Zone Board renders per-zone rows with
 * quality and strip data, and `get_zone_detail` pages cells with validated
 * cursor and limit, but cause chains never reach the board or briefing, the
 * board has no paging controls, and no fidelity badge distinguishes Standard
 * from Realism at the zone surface.
 *
 * Results (prompt_results/agent-extra-readiness/observability/zone-observability-farmer):
 * PARTIAL - live, but not fully correct; findings 3 high, 7 medium, 9 low,
 * 1 info - the paged readers route and `OBS_PAGE_MAX = 25` is enforced, but
 * `get_zone_detail` labels every field cell as the queried zone (ZO-01),
 * `ZONE_STRESS_ALERT` cannot fire in live gameplay (ZO-20), `WITHDRAWAL_ACTIVE`
 * ignores expiry (ZO-02), `zone.progress` and `zone.lastScouted*` have no
 * production writer (ZO-04/ZO-05) and the published herd default limit is
 * rejected by its own cap (ZO-06).
 */
const prompt = loadPrompt('extra-prompts/observability/08-zone-observability-farmer.md');

/** The Farm office on its Fields desk. */
async function fieldsDesk(page: Page) {
  await openOffice(page, 'Fields');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office).toBeVisible();
  return office;
}

/** The first zone id the served field context publishes, if any. */
async function firstZoneId(page: Page): Promise<string | undefined> {
  const sessionId = new URL(page.url()).searchParams.get('session') ?? '';
  const detail = await sessionDetail(page.request, sessionId);
  const fields =
    (detail.context as unknown as {
      fields?: readonly Record<string, unknown>[];
    })?.fields ?? [];
  return fields
    .flatMap((field) => (Array.isArray(field['zones']) ? field['zones'] : []))
    .map((zone) => (zone as Record<string, unknown>)['id'])
    .find((id): id is string => typeof id === 'string');
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every zone alert shows a cause chain and a severity in Realism, and the briefing preserves both.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Grid telemetry' }),
    ).toBeVisible();
    await expect(office.getByRole('heading', { name: 'Zone board' })).toBeVisible();
    await expect(office.getByText('Z-01').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Zone board reports per-zone acres, weight share, rows, status and quality but no cause chain or severity for a zone alert, and the briefing repeats alerts as flat message text - zone-observation.ts folds the chain into "[type] message Cause: a <- b" and downgrades critical to high (results ZO-10: structured cause-chain, zoneId and fieldId are dropped even though AlertObservation has a data slot)',
    );
    await expect(office.getByText(/Cause chain/).first()).toBeVisible();
  });

  test('Page size is clamped to the published maximum and an invalid limit or cursor is refused with a plain reason.', async ({
    page,
  }) => {
    const { sessionId } = await createSession(page.request, {
      seed: 'ux-zones-page',
    });
    try {
      const tooBig = await submitTurn(page.request, sessionId, [
        { name: 'get_management_zones', args: { limit: 100 } },
      ]);
      expect(tooBig.ok, 'a limit above the cap is refused').toBe(false);
      expect(tooBig.results[0]?.code).toBe('BATCH_TOO_LARGE');
      expect(JSON.stringify(tooBig)).toMatch(/zones page at 25/);
      const invalid = await submitTurn(page.request, sessionId, [
        { name: 'get_management_zones', args: { cursor: -1 } },
      ]);
      expect(invalid.ok, 'an invalid cursor is refused').toBe(false);
      expect(invalid.results[0]?.code).toBe('VALIDATION_ERROR');
      expect(JSON.stringify(invalid)).toMatch(
        /cursor\/limit must be non-negative safe integers/,
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('Page size is clamped to the published maximum and an invalid limit or cursor is refused with a plain reason. - herd default limit', async ({
    page,
  }) => {
    const { sessionId } = await createSession(page.request, {
      seed: 'ux-zones-herd',
    });
    try {
      const overCap = await submitTurn(page.request, sessionId, [
        { name: 'get_herd_status', args: { detail: 'individual', limit: 26 } },
      ]);
      expect(overCap.ok, 'a limit above the 25 cap is refused').toBe(false);
      expect(overCap.results[0]?.code).toBe('BATCH_TOO_LARGE');
      test.fail(
        true,
        'gap: ZO-06 (Medium) - get_herd_status defaults detail reads to ANIMAL_PAGE_LIMIT = 50, which its own guard rejects with BATCH_TOO_LARGE even though the published schema says default 25, maximum 25; ZO-11 (Low) - the herd cursor is never validated and the movement ledger defaults to 50 and clamps to 200, bypassing OBS_PAGE_MAX',
      );
      const defaulted = await submitTurn(page.request, sessionId, [
        { name: 'get_herd_status', args: { detail: 'individual' } },
      ]);
      expect(
        defaulted.ok,
        'the published default limit is accepted',
      ).toBe(true);
      const badCursor = await submitTurn(page.request, sessionId, [
        {
          name: 'get_herd_status',
          args: { detail: 'individual', cursor: -1, limit: 25 },
        },
      ]);
      expect(badCursor.ok, 'an invalid cursor is refused').toBe(false);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('Walking every page of a large zone shows each cell exactly once in a stable order.', async ({
    page,
  }) => {
    const { sessionId } = await createSession(page.request, {
      seed: 'ux-zones-paging',
    });
    try {
      const zoneId = await firstZoneId(page);
      expect(zoneId, 'the served context publishes a zone to page').toBeDefined();
      // The page screens carry only the range fields, not the cell ids, so
      // the audit is the engine's own range arithmetic: every page starts
      // exactly where the previous one ended (nextCursor = cursor + rows),
      // the total is stable, and the last page covers the remainder.
      const starts: number[] = [];
      let cursor: number | null = 0;
      let total: number | undefined;
      while (cursor !== null && starts.length < 60) {
        expect(
          starts.includes(cursor),
          'a page start is never revisited',
        ).toBe(false);
        starts.push(cursor);
        const result = await submitTurn(page.request, sessionId, [
          {
            name: 'get_zone_detail',
            args: { zone_id: zoneId, cursor, limit: 25 },
          },
        ]);
        expect(result.ok, 'every page reads').toBe(true);
        const details = result.results[0]?.details ?? {};
        const cellsTotal = details['cellsTotal'];
        expect(typeof cellsTotal, 'the engine publishes the cell total').toBe(
          'number',
        );
        total ??= cellsTotal as number;
        expect(cellsTotal, 'the total is stable across pages').toBe(total);
        const next = details['nextCursor'];
        cursor = typeof next === 'number' ? next : null;
        if (cursor !== null) {
          expect(cursor, 'a page never runs past the total').toBeLessThan(
            total ?? 0,
          );
        }
      }
      expect(cursor, 'the last page reports no next cursor').toBeNull();
      const lastStart = starts[starts.length - 1] ?? 0;
      expect(
        (total ?? 0) - lastStart,
        'the last page covers the remainder: nothing dropped, nothing repeated',
      ).toBeGreaterThan(0);
      expect(
        (total ?? 0) - lastStart,
        'the last page is no longer than the page cap',
      ).toBeLessThanOrEqual(25);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('Standard observations are unchanged whether or not the Realism module is present.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByText('Run details').click();
    await expect(
      page.getByText(/realism_v1/),
      'the HUD reports the session ruleset',
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no fidelity switch or Standard-versus-Realism comparison surface in Guided Farm; the session ruleset is fixed at creation and the field desk never says which mode it renders (results ZO-19: there is a single realism mode - the "legacy standard shape" test contradicts the unconditional opening zones)',
    );
    await expect(
      page.getByRole('button', { name: /Switch to Standard/ }),
    ).toBeVisible();
  });

  test('A zone alert names the tool that can act on it.', async ({ page }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    await expect(office.getByRole('heading', { name: 'Zone board' })).toBeVisible();
    await expect(
      office.getByText(/Zone quality is the Night-close mean|not settled yet/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a zone alert in the briefing is plain message text; the enabling tool is printed only on generic alert rows, and the zone board offers no per-alert action (results ZO-20/ZO-02: the stress and withdrawal alert types cannot be settled by any action - stress pressure has no producer or reducer and withdrawal never expires)',
    );
    await expect(
      office.getByText(/enabling action/i).first(),
    ).toBeVisible();
  });

  test('The fidelity badge states which mode produced the zone detail.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Grid telemetry' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Fields desk carries no Standard/Realism badge; the only fidelity badge in the app is the observability level inside Run details ("fidelity: full"), which is a different concept (results ZO-19: there is a single realism mode, so Standard is only a legacy data shape)',
    );
    await expect(
      office.getByText(/^Fidelity: (Standard|Realism)$/),
    ).toBeVisible();
  });

  test('The page-size input is bounded 1..published cap, defaults to 50, and echoes the applied value after clamping.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    await expect(
      office.getByText(/LOD ladder 1 → 5 → 10 m/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no page-size input exists in the UI, and the engine zone read caps at 25 with a 25 default (get_management_zones), not the prompt\'s 50, so no applied value is echoed (results ZO-06: get_herd_status defaults to 50 while its own guard rejects anything above 25; results ZO-11: paginate coerces invalid input and the movement ledger caps at 200)',
    );
    await expect(
      office.getByRole('spinbutton', { name: /page size|limit/i }),
    ).toBeVisible();
  });

  test('Zone, grid and herd are pickers from the served context; no free-text id is required to page or act.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    await expect(office.getByRole('heading', { name: 'Zone board' })).toBeVisible();
    test.fail(
      true,
      'gap: the Fields desk has no zone, grid or herd picker and no paging controls; zone ids are printed as raw table cells',
    );
    await expect(office.getByRole('combobox', { name: /zone/i })).toBeVisible();
  });

  test('At 360 px the zone board and paged table have no page-level horizontal overflow, and page controls keep 44 px targets.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there are no page controls, and the office buttons are 24-32 px tall, below the 44 px target',
    );
    const short = await office.locator('button:visible').evaluateAll((all) =>
      all
        .map((button) => Math.round(button.getBoundingClientRect().height))
        .filter((height) => height > 0 && height < 44),
    );
    expect(short, 'every visible control is at least 44 px').toEqual([]);
  });

  test("Axe reports no serious or critical violations with the cause-chain detail open, and the fidelity badge's name matches its visible text.", async ({
    page,
  }) => {
    await startFarm(page);
    await fieldsDesk(page);
    test.fail(
      true,
      'gap: there is no cause-chain detail to open and no fidelity badge whose accessible name could match its label',
    );
    await expect(page.getByText(/Fidelity: Realism/)).toBeVisible();
    await axeClean(page, { dialog: true });
  });

  test('After a zone action the receipt names cells affected, cost and the severity change, and the table resets visibly to page 1.', async ({
    page,
  }) => {
    await startFarm(page);
    await fieldsDesk(page);
    test.fail(
      true,
      'gap: a zone action has no receipt with cells affected, cost and severity before/after, and the zone table has no pages to reset (results ZO-20/ZO-02: a stress or withdrawal alert cannot be cleared by any tool, so its severity change is unobservable)',
    );
    await expect(page.getByText(/cells affected/i)).toBeVisible();
  });
});
