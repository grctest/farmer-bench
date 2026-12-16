import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openOffice,
  sessionDetail,
  stopSession,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  escapeClosesAndFocusReturns,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Realism_v1 deep-detail farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Land desk's Zone view (field map with a
 * zone overlay), the Fields card's grid status chip, the Animals desk's
 * individual view, and the Run setup card that chooses standard or realism.
 *
 * Analysis (Needs core work): the zone board and grid telemetry already expose
 * real per-zone values and unit-labelled scales, but the core has a single
 * `realism_v1` ruleset with no standard mode to compare against, individual
 * livestock detail is never projected to the UI, and the zone order form is
 * still a comma-separated list.
 *
 * Results (prompt_results/testing-readiness/realism-v1-deep-detail-farmer):
 * largely functional with reachability gaps; findings 0 high, 2 medium
 * (RVF-01 livestockDetail ignored, RVF-03 unpruned per-head table), 3 low
 * (RVF-02 stale configuration surface, RVF-04 cap bypass on read, RVF-05 stale
 * comment) and 2 info (RVF-06 snapshot duplication, RVF-07 zoneFactor guard).
 */
const prompt = loadPrompt('testing_prompts/06-realism-v1-deep-detail-farmer.md');

/** The farm office with the Fields desk open. */
async function fieldDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Fields');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** The farm office with the Animals desk open on the first herd's page. */
async function herdPage(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await office
    .getByRole('button', { name: /Open herd page for/ })
    .first()
    .click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('An invalid ruleset is rejected with the valid choices named.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByText('Run details').click();
    // The run header states the one shipped ruleset.
    await expect(page.getByText('realism_v1').first()).toBeVisible();
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const detail = await sessionDetail(page.request, sessionId);
      const session = detail.context?.session as
        | { rulesetId?: string }
        | undefined;
      expect(
        session?.rulesetId,
        'the session publishes its ruleset',
      ).toBe('realism_v1');
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: there is no ruleset choice to validate - RunConfigSelection has no ruleset field, resolveRunConfig returns realism_v1 unconditionally (run-config.ts:210-304,241) and the UI only prints the id (farm-summary.tsx:277-283); an unknown id is never rejected with the valid choices named',
    );
    await expect(
      page.getByText(/choose standard or realism_v1/i),
    ).toBeVisible();
    await expect(
      page.getByRole('radio', { name: /standard/i }),
    ).toBeVisible();
  });

  test('A standard run with realism code present hashes identically to one without.', async ({
    page,
  }) => {
    await startFarm(page);
    // Determinism of the shipped mode: two sessions on the same seed open on
    // the same cash and NAV.
    const left = await createSession(page.request, { seed: '1' });
    const right = await createSession(page.request, { seed: '1' });
    try {
      const a = await sessionDetail(page.request, left.sessionId);
      const b = await sessionDetail(page.request, right.sessionId);
      expect(
        a.context?.finance?.cashCents,
        'the same seed opens on the same cash',
      ).toBe(b.context?.finance?.cashCents);
      const nav = (view: typeof a): number | undefined =>
        (view.context?.finance as { navCents?: number } | undefined)?.navCents;
      expect(nav(a), 'the same seed opens on the same NAV').toBe(nav(b));
    } finally {
      await stopSession(page.request, left.sessionId);
      await stopSession(page.request, right.sessionId);
    }
    test.fail(
      true,
      'gap: RVF-02 (Low) - the prompt-named parseRulesetId / STANDARD_SPATIAL / REALISM_SPATIAL exports and the --ruleset/--cellM/--livestock-detail switches no longer exist; there is one mode, so the standard-versus-realism hash comparison cannot be expressed at all',
    );
    await expect(page.getByText(/standard run/i).first()).toBeVisible();
    await expect(page.getByText(/identical hash|hash match/i)).toBeVisible();
  });

  test('Zone coverage is exact or explicitly labeled as a fallback.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    // The Zone board publishes per-zone rows with their acres and weight.
    await expect(office.getByText('Zone board')).toBeVisible();
    await expect(
      office.getByText(/\d+ zones? across \d+ fields?/),
    ).toBeVisible();
    await expect(
      office.getByText(/field quality is weighted by acres/),
    ).toBeVisible();
    await expect(
      office.getByRole('table').first().getByRole('columnheader', {
        name: 'Acres',
      }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the work-order result does not label which coverage path it took - registry-work-order-zones.ts resolves exact zone scope or falls back to legacy acres, and beyond WORK_ORDER_MASK_RUN_CAP the legacy permille bands are used with only a server-side log (stage-zones-grid-commits.md); no receipt says "coverage was approximated"',
    );
    const order = await openAction(page, 'irrigate');
    await expect(order.getByText(/fallback|approximated/i)).toBeVisible();
  });

  test('The per-zone effect and the whole-field effect are shown together and agree.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    // Per-zone weight shares are already shown beside the field-level note.
    await expect(
      office.getByRole('table').first().getByText(/\d+(\.\d+)?%/).first(),
    ).toBeVisible();
    await expect(
      office.getByText(/field quality is weighted by acres/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no reconciliation receipt - the work order records committed zones (field-desk.tsx:586-590) and per-zone quality exists (grid-telemetry.tsx:498-525), but the dialog never shows per-zone factors beside the field total with a check chip; the engine composition itself is exact (stage-zones-grid-commits.md: prod factor^(a_i/A) = factor)',
    );
    const order = await openAction(page, 'irrigate');
    await expect(order.getByText(/per-zone/i).first()).toBeVisible();
    await expect(order.getByText(/reconcil/i).first()).toBeVisible();
  });

  test('A herd page always states its cap and total.', async ({ page }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(
      office.getByRole('region', { name: 'Species header' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: RVF-01/RVF-04 - the herd page renders herd-level sections only (animals-desk.tsx:1780-1900), with no individual list, so it never states ANIMAL_PAGE_LIMIT (50), FULL_INDIVIDUAL_TABLE_CAP (2,500) or "showing 50 of N - capped"; the published cap is not enforced on read either (ensureIndividuals early-returns the persisted table)',
    );
    await expect(office.getByText(/showing \d+ of \d+/)).toBeVisible();
    await expect(office.getByText(/capped/i).first()).toBeVisible();
  });

  test('A system-set divergence stops the run with the names, never changes physics silently.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The Integrity desk already keeps a divergence log.
    await expect(
      office.getByText('Divergence log', { exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a tick divergence is a thrown TypeError (tick.ts:143-163), not a player-facing card - assertSameSystemSet compares names exactly but the refusal never reaches the UI with the system names and a report action',
    );
    await expect(
      office.getByText(
        'The tick ran with a different set of systems than the canonical order. The run stopped instead of changing the physics.',
      ),
    ).toBeVisible();
    await expect(
      office.getByRole('button', { name: /report/i }).first(),
    ).toBeVisible();
  });

  test('A comparison across rulesets is refused with a reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'History');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Each run's ruleset is published in the history desk.
    await expect(office.getByText('Ruleset').first()).toBeVisible();
    test.fail(
      true,
      'gap: the comparison warns but does not refuse - CompareScreen.tsx:130-149 prints "mixed rulesets ... descriptive only" while the chart still draws both runs, and there is no "not ranked" chip',
    );
    await expect(page.getByText(/not ranked/i).first()).toBeVisible();
    await expect(
      page.getByText(/different rulesets|not comparable/i).first(),
    ).toBeVisible();
  });

  test('No zone id, animal id, grid key or raw tool name appears on a player surface; zones are picked by label and area, animals by tag.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    await expect(office.getByText('Zone board')).toBeVisible();
    // The board currently identifies the field and zone by raw engine ids.
    await expect(office.getByText('F-001').first()).toBeVisible();
    await plainLanguage(page);
    test.fail(
      true,
      'gap: the Zone board prints the raw field id and zone id in monospace (field-desk.tsx table), and the irrigate zone input renders as a free list with the placeholder "Comma-separated values" because entityOptions has no zones entry (action-catalog.ts:2246-2273); no picker offers "Zone B - 6.2 ac - sandy loam" or an animal tag',
    );
    await expect(office.getByText('F-001')).toHaveCount(0);
    const order = await openAction(page, 'irrigate');
    await expect(
      order.getByRole('listbox', { name: /zones/i }),
    ).toBeVisible();
  });

  test('Every number carries its unit (m, ha, %) and every list is bounded: the herd footer states cap and total, and the zone selection states how many of how many zones are chosen.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    // Weight shares already carry their percent sign.
    await expect(
      office.getByRole('table').first().getByText(/\d+(\.\d+)?%/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Acres and GDD columns print bare numbers with the unit only in the header, the zone order input has no "N of M zones" count and no unit chips, and the herd page has no capped footer (RVF-04)',
    );
    await expect(
      office.getByText(/\d+(\.\d+)? ac\b/).first(),
    ).toBeVisible();
    await expect(
      office.getByText(/\d+ of \d+ zones/),
    ).toBeVisible();
  });

  test('The per-zone factors and the whole-field total are shown together before the confirm and again on the receipt with a reconciliation check.', async ({
    page,
  }) => {
    await startFarm(page);
    const order = await openAction(page, 'irrigate');
    // The order dialog still has its review step before confirmation.
    await expect(
      order.getByRole('button', { name: 'Review' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the zone order is the generic tool form - no per-zone factors, no field total and no reconciliation check before the confirm or on the receipt',
    );
    await order.getByRole('button', { name: 'Review' }).click();
    await expect(order.getByText(/per-zone/i).first()).toBeVisible();
    await expect(order.getByText(/field total/i).first()).toBeVisible();
    await expect(order.getByText(/reconcil/i).first()).toBeVisible();
  });

  test('A missing value under realism reads "not available under this ruleset", and a standard run\'s figures are never shown beside realism\'s as if comparable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    // The board is honest about unpublished values, in its own wording.
    await expect(
      office.getByText(/not published|not settled/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: missing values read "not published" / "not settled", not the ruleset-aware "not available under this ruleset", and with one ruleset there is no guard that keeps standard and realism figures apart',
    );
    await expect(
      office.getByText(/not available under this ruleset/i).first(),
    ).toBeVisible();
  });

  test('The zone order dialog and herd page are keyboard-complete, 360 px overflow-free, and axe-clean.', async ({
    page,
  }) => {
    await startFarm(page);
    await escapeClosesAndFocusReturns(page);
    const office = await herdPage(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the herd page has no individual pager to page with the keyboard (RVF-01), the zone order dialog is a comma-separated list rather than a multiselect, and the herd surface carries serious axe violations (color-contrast)',
    );
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('navigation', { name: /individuals/i }),
    ).toBeVisible();
  });
});
