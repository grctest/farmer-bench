import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { advanceSession, openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Rollup-cache-coherence farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): zone quality cards with an "updated day"
 * chip, the field quality gauge, the NAV line, the Stale badge and the Season
 * report's Rollup cache evidence card.
 *
 * Analysis (Partially supported): the cache is real, world-scoped and
 * version-keyed, a raster-changing tick bumps it, and the dashboard shows its
 * scope, version, entries, bumps and last invalidation in the grid card plus a
 * Field desk footnote; but no zone card carries a version chip or updated-day
 * label, no stale badge exists, hits and misses are not projected, and field
 * quality is never shown beside NAV with deltas.
 *
 * Results (prompt_results/agent-extra-readiness/spatial/16-rollup-cache-coherence-farmer):
 * partially ready; findings 1 high, 3 medium, 2 low - field quality never
 * reaches NAV on the zoned path (HIGH-1), Night quality writes do not
 * invalidate the cache (MEDIUM-1), zone commits broadcast invalidation
 * (MEDIUM-2), the cache is telemetry-only (MEDIUM-3), get_field_status exposes
 * no cache stats (LOW-1) and cache scopes are process-ordered (LOW-2).
 */
const prompt = loadPrompt('extra-prompts/spatial/16-rollup-cache-coherence-farmer.md');

/** Open the Field desk where the zone board and roll-up cache readouts live. */
async function fieldDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  return fieldDeskOpened(page);
}

/** Open the office on the Field desk without starting a farm. */
async function fieldDeskOpened(page: Page): Promise<Locator> {
  await openOffice(page, 'Fields');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(page.getByRole('heading', { name: 'Field desk' })).toBeVisible();
  return office;
}

/** Advance exactly one day through the API the UI calls, then reload. */
async function nextDay(page: Page): Promise<void> {
  const sessionId = new URL(page.url()).searchParams.get('session');
  expect(sessionId).not.toBeNull();
  await advanceSession(page.request, sessionId ?? '', 'day');
  await page.reload();
  await expect(page.getByRole('region', { name: 'Farmstead' })).toBeVisible();
}

/** The published cache version and bump count from the zone board footer. */
async function cacheState(
  office: Locator,
): Promise<{ version: number; bumps: number }> {
  const text = await office
    .getByText(/Roll-up cache v\d+ after \d+ invalidation/)
    .first()
    .innerText();
  const match = text.match(/v(\d+) after (\d+)/);
  return { version: Number(match?.[1]), bumps: Number(match?.[2]) };
}

/** The live grid checksum, as the layers note prints it. */
async function liveChecksum(office: Locator): Promise<string> {
  const text = await office
    .getByText(/Live checksum [0-9a-f]+/)
    .first()
    .innerText();
  return text.match(/Live checksum ([0-9a-f]+)/)?.[1] ?? '';
}

test.describe(prompt.title, () => {
  // A day advance runs the whole engine day, so every test gets triple time.
  test.beforeEach(() => {
    test.slow();
  });

  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every dirty tick bumps the version and clears the affected entries.', async ({
    page,
  }) => {
    let office = await fieldDesk(page);
    const before = await cacheState(office);
    await office.getByRole('button', { name: 'Close', exact: true }).click();
    await nextDay(page);
    office = await fieldDeskOpened(page);
    const after = await cacheState(office);
    expect(after.version, 'the version moved').toBeGreaterThan(before.version);
    expect(after.bumps, 'the bump count moved').toBeGreaterThan(before.bumps);
    await expect(office.getByText('Cache entries')).toBeVisible();
    test.fail(
      true,
      'gap: MEDIUM-1 and MEDIUM-2 - a dirty M/A/E tick bumps the owning world, but the Night close rewrites qDay without setting rasterChanged, and a zone commit in another season bumps this cache too; the UI shows no bump event or reason per tick',
    );
    await expect(office.getByText(/Night close bumped the cache/)).toBeVisible();
  });

  test('A re-read after a change shows the recomputed mean, not the stale one.', async ({
    page,
  }) => {
    const office = await fieldDesk(page);
    await expect(office.getByText(/not settled yet/).first()).toBeVisible();
    test.fail(
      true,
      'gap: stage 4 passes for the moisture reader (entries are cleared and the version is re-checked), but MEDIUM-1 leaves Night-written layers stale, and no zone mean is published after the change - the zone card stays "not settled" and shows no recomputed value with its old value',
    );
    await expect(office.getByText(/\(was /).first()).toBeVisible();
  });

  test('The zone card shows when its value was last updated.', async ({ page }) => {
    const office = await fieldDesk(page);
    await expect(office.getByText(/Roll-up cache v\d+ after/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the zone card has no updated-day chip - the quality cell only says "not settled", and the cache version lives in a footer line',
    );
    await expect(office.getByText(/last updated/i).first()).toBeVisible();
  });

  test('Field quality is acreage-weighted and NAV reflects the change.', async ({
    page,
  }) => {
    const office = await fieldDesk(page);
    await expect(office.getByText(/field quality is weighted by acres/)).toBeVisible();
    await expect(page.getByText(/net worth \$/).first()).toBeVisible();
    test.fail(
      true,
      'gap: HIGH-1 and MEDIUM-3 - field quality is acres-weighted in state, but zoned settlement never reads it, so no action receipt ties a zone change to a field-quality delta and a NAV delta in the same place',
    );
    await expect(office.getByText(/NAV -\$/).first()).toBeVisible();
  });

  test('A reader that bypasses the cache is labelled.', async ({ page }) => {
    const office = await fieldDesk(page);
    await expect(office.getByText(/Zone quality:/).first()).toBeVisible();
    test.fail(
      true,
      'gap: MEDIUM-3 - the cache is telemetry-only (cachedZoneMean is read only by get_grid_status and cachedFieldRollup has no caller), the settlement aggregate bypasses it, and no reader is labelled as bypassing the roll-up cache',
    );
    await expect(office.getByText(/direct aggregate|bypasses the cache/).first()).toBeVisible();
  });

  test('Evidence rows are pass, fail or unavailable.', async ({ page }) => {
    const office = await fieldDesk(page);
    await expect(office.getByText(/Roll-up cache v\d+ after/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the Season report only opens when the run completes, so its Rollup cache evidence rows cannot be read mid-season - the recap cache row is a value, not a verdict',
    );
    await expect(office.getByText(/pass, fail or unavailable/i)).toBeVisible();
  });

  test('The zone card shows the mean with a unit, the version as a plain integer and the last-updated day; no raw zone id is used as the label.', async ({
    page,
  }) => {
    const office = await fieldDesk(page);
    await expect(
      office.getByRole('cell', { name: 'Z-01', exact: true }),
      'the zone id is currently the row label',
    ).toBeVisible();
    await expect(office.getByText(/Roll-up cache v\d+ after/).first()).toBeVisible();
    test.fail(
      true,
      'gap: LOW-2 and stage 1 - the zone row is labelled by the raw zone id, its quality mean is "not settled" with no unit, and no updated day is shown; the cache version only lives in a footer line and its scope is process-ordered',
    );
    await expect(office.getByRole('columnheader', { name: /updated/i })).toBeVisible();
  });

  test('A stale value is never styled as current and always carries its date.', async ({
    page,
  }) => {
    const office = await fieldDesk(page);
    await expect(office.getByText('not settled').first()).toBeVisible();
    test.fail(
      true,
      'gap: MEDIUM-1 - there is no stale badge with a date: a Night-written value can be stale without a bump, a value is either "not settled" or absent, and no last-settled day is carried',
    );
    await expect(office.getByText(/Stale - last updated Day/)).toBeVisible();
  });

  test('The post-action receipt keeps the recomputed mean, version, field-quality delta and NAV delta in place.', async ({
    page,
  }) => {
    const office = await fieldDesk(page);
    await expect(office.getByText(/Roll-up cache v\d+ after/).first()).toBeVisible();
    test.fail(
      true,
      'gap: HIGH-1 and MEDIUM-3 - there is no post-action receipt on the zone card: no mean, version, field-quality delta or NAV delta kept in place, because the quality path bypasses the cache and zoned settlement bypasses quality',
    );
    await expect(office.getByText(/Field quality -/).first()).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, and axe is clean with the cache stats drawer open.', async ({
    page,
  }) => {
    await fieldDesk(page);
    test.fail(
      true,
      'gap: there is no cache stats drawer - version, entries and bumps are inline rows with no dialog to open',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(page.getByRole('dialog', { name: /cache/i })).toBeVisible();
  });

  test('A test names the behaviour: change a cell, assert the version bumps and the next read is not the old mean.', async ({
    page,
  }) => {
    let office = await fieldDesk(page);
    const checksumBefore = await liveChecksum(office);
    const before = await cacheState(office);
    await office.getByRole('button', { name: 'Close', exact: true }).click();
    await nextDay(page);
    office = await fieldDeskOpened(page);
    const after = await cacheState(office);
    expect(await liveChecksum(office), 'a cell changed').not.toBe(checksumBefore);
    expect(after.version, 'the version bumped after the change').toBeGreaterThan(
      before.version,
    );
    test.fail(
      true,
      'gap: the version bump is real (MEDIUM-1 caveat: not on Night), but the next read cannot be compared with the old mean - no zone mean is published, only "not settled"',
    );
    await expect(office.getByText(/\(was /).first()).toBeVisible();
  });
});
