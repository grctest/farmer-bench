import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { advanceSession, openOffice, sessionDetail } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Layer-inventory farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Farm map's Layers drawer, the field
 * card's layer values, a snapshot's "layers included" detail and the Season
 * report's Layer evidence card.
 *
 * Analysis (Partially supported): the observation publishes every declared
 * layer and quality channel with a unit and an advanced/seed-only status, and
 * the Field desk's Layers section renders them grouped with per-field means and
 * ranges plus the six channel weights, but the toggle only underlines the list
 * row because the Farm board has no cell map, no row shows a last change or an
 * unavailable state, and the snapshot inventory and restore report are absent.
 *
 * Results (prompt_results/agent-extra-readiness/spatial/14-layer-inventory-farmer):
 * partially ready; findings 2 high, 1 medium, 2 low - no tool exposes layer or
 * channel values and the advertised cell paging does not exist (HIGH-1), eight
 * raster layers are never advanced by default (HIGH-2), gddAccum advances at
 * three quarters of the daily GDD slice (MEDIUM-1), resampleFieldGridToCellM
 * has no caller (LOW-1) and a legacy v1 checksum omits weights, channels and
 * qDay (LOW-2).
 */
const prompt = loadPrompt('extra-prompts/spatial/14-layer-inventory-farmer.md');

/** Open the Field desk, where the layer inventory lives. */
async function fieldDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Fields');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(page.getByRole('heading', { name: 'Field desk' })).toBeVisible();
  await expect(office.getByRole('heading', { name: 'Layers' })).toBeVisible();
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

/** The Field desk after one settled day, when layer values are published. */
async function fieldDeskAfterDay(page: Page): Promise<Locator> {
  await startFarm(page);
  await nextDay(page);
  await openOffice(page, 'Fields');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(page.getByRole('heading', { name: 'Field desk' })).toBeVisible();
  return office;
}

/** The snapshot list on the History desk's Rollback tab. */
async function snapshotDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'History');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await office.getByRole('tab', { name: 'Rollback' }).click();
  const snapshots = office.getByRole('region', { name: 'Committed snapshots' });
  await expect(snapshots.getByRole('heading', { name: 'Snapshots' })).toBeVisible();
  return snapshots;
}

test.describe(prompt.title, () => {
  // A day advance runs the whole engine day, so every test gets triple time.
  test.beforeEach(() => {
    test.slow();
  });

  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The drawer lists every declared layer and quality channel with a status.', async ({
    page,
  }) => {
    const office = await fieldDesk(page);
    await expect(
      office.getByRole('button', { name: 'moistureMm', exact: true }),
    ).toBeVisible();
    await expect(office.getByText(/seed only/).first()).toBeVisible();
    const moisture = office
      .getByRole('button', { name: 'moistureMm', exact: true })
      .locator('..');
    test.fail(
      true,
      'gap: HIGH-1 and stage 1 - an advanced layer carries no status word - only a seed-only row is marked, so a player cannot tell an advanced layer from an untouched one, no "unavailable" status exists (the union is advanced | seed only), and no tool returns layer or channel values',
    );
    await expect(moisture.getByText('advanced')).toBeVisible();
  });

  test('Every declared name is allocated; none is silently missing.', async ({
    page,
  }) => {
    const office = await fieldDesk(page);
    await expect(
      office.getByText(/counts \d+ arrays for \d+ named layers and channels/),
    ).toBeVisible();
    const sessionId = new URL(page.url()).searchParams.get('session') ?? '';
    const detail = await sessionDetail(page.request, sessionId);
    const spatial = (
      detail.context as unknown as { spatial?: { layers?: readonly unknown[] } }
    ).spatial;
    const declared = spatial?.layers?.length ?? 0;
    expect(declared, 'the observation declares its layers').toBeGreaterThan(0);
    const rows = await office.locator('button[aria-pressed]').count();
    expect(
      rows,
      'every declared layer and channel has a row in the inventory',
    ).toBe(declared);
  });

  test('Changing a non-moisture layer changes the checksum.', async ({
    page,
  }) => {
    const office = await fieldDeskAfterDay(page);
    await expect(office.getByText(/Live checksum [0-9a-f]+ covers/)).toBeVisible();
    test.fail(
      true,
      'gap: no Guided Farm action changes a single named layer, and the drawer shows no before/after checksum to compare',
    );
    await expect(office.getByText(/checksum before/i)).toBeVisible();
  });

  test('A snapshot round-trip restores every layer and channel.', async ({
    page,
  }) => {
    const snapshots = await snapshotDesk(page);
    await expect(snapshots.getByText(/committed snapshot/)).toBeVisible();
    test.fail(
      true,
      'gap: LOW-2 and stage 5 - a snapshot is listed as a state hash only, no layer-by-layer restore report exists anywhere, and restore accepts a v1-only record whose checksum omits weights, channels and qDay',
    );
    await expect(snapshots.getByText(/layers restored/)).toBeVisible();
  });

  test('A seed-only or unavailable layer is labelled, never shown as zero.', async ({
    page,
  }) => {
    const office = await fieldDesk(page);
    const emergence = office
      .getByRole('button', { name: 'emergence01', exact: true })
      .locator('..');
    await expect(emergence.getByText(/seed only/)).toBeVisible();
    await expect(
      emergence.getByText(/not reported|0-1/),
      'a seed-only layer shows a value with a unit, or an explicit not reported - never a bare zero',
    ).toBeVisible();
    test.fail(
      true,
      'gap: HIGH-2 - "unavailable" is not a state (the union is advanced | seed only), and eight raster layers (emergence01, weedSeedbank01, the six q*) stay at seed values by default, so an inert layer is indistinguishable from a live one',
    );
    await expect(office.getByText(/unavailable - not in this season/)).toBeVisible();
  });

  test("The LOD estimate's extra layers are explained.", async ({ page }) => {
    const office = await fieldDesk(page);
    await expect(office.getByText(/deliberate divergence, not an error/)).toBeVisible();
    await expect(
      office.getByText(/counts \d+ arrays for \d+ named layers and channels/),
    ).toBeVisible();
    // Stage 6 reconciles the count exactly: 18 layers + 6 channels + 3 weight
    // and quality arrays + 2 entry-local thermal arrays = 29.
  });

  test('Evidence rows are pass, fail or unavailable.', async ({ page }) => {
    const office = await fieldDesk(page);
    await expect(office.getByText(/Display only/)).toBeVisible();
    test.fail(
      true,
      'gap: the Season report only opens when the run completes, so its Layer evidence rows cannot be read mid-season - the recap has one informational row, not pass/fail rows',
    );
    await expect(office.getByText(/pass, fail or unavailable/i)).toBeVisible();
  });

  test('Layers are named in plain words with units; raw layer ids appear only in a title or disclosure.', async ({
    page,
  }) => {
    const office = await fieldDeskAfterDay(page);
    await expect(
      office.getByRole('button', { name: 'nitrogenKgHa', exact: true }),
      'the raw layer id is the visible label',
    ).toBeVisible();
    test.fail(
      true,
      'gap: layers are labelled by raw raster ids (nitrogenKgHa, qWater) instead of plain words; units appear only in the value column',
    );
    await expect(office.getByRole('button', { name: /^Nitrogen/ })).toBeVisible();
  });

  test('Every drawer value has a unit and a range, and toggles change display only.', async ({
    page,
  }) => {
    const office = await fieldDeskAfterDay(page);
    await expect(
      office.getByText(
        /Display only - the layer you pick is highlighted here and never changes the farm/,
      ),
    ).toBeVisible();
    const toggle = office.getByRole('button', { name: 'moistureMm', exact: true });
    await toggle.click();
    await expect(toggle, 'a toggle only changes the display').toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(office.getByText(/kg\/ha \(\d/).first()).toBeVisible();
    const water = office
      .getByRole('button', { name: 'water', exact: true })
      .locator('..');
    test.fail(
      true,
      'gap: MEDIUM-1 and stage 3 - the six quality-channel rows still read "not reported" with no unit or range, because no Night close has published their means; gddAccum also advances on three of four phases',
    );
    await expect(water).toContainText(/0-1/);
  });

  test('The restore preview names the layers to be overwritten before commitment, and the receipt reports restored out of total in place.', async ({
    page,
  }) => {
    const snapshots = await snapshotDesk(page);
    await expect(snapshots.getByText(/Save cursor/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no restore action or preview on a snapshot, so nothing names the layers to be overwritten and no n-of-total receipt exists',
    );
    await expect(snapshots.getByText(/restored \d+ of \d+|layers restored/)).toBeVisible();
  });

  test('At 360 px the drawer has no horizontal overflow, and axe is clean with the drawer open.', async ({
    page,
  }) => {
    const office = await fieldDesk(page);
    test.fail(
      true,
      'gap: the layers are an inline section, not a drawer with focus management and Escape handling',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(office.getByRole('dialog', { name: /Layers/ })).toBeVisible();
  });

  test('A test names the behaviour: change a nutrient layer and assert the checksum moves while moisture does not.', async ({
    page,
  }) => {
    const office = await fieldDeskAfterDay(page);
    const checksum = await office
      .getByText(/Live checksum [0-9a-f]+ covers/)
      .innerText();
    expect(checksum).toMatch(/Live checksum [0-9a-f]+/);
    test.fail(
      true,
      'gap: stage 4 hashes all 18 layers engine-side (PASS), but no Guided Farm action changes the nutrient layer alone and no per-layer value is readable, so the checksum cannot be shown to move for it while moisture stays',
    );
    await expect(office.getByText(/checksum .* → /)).toBeVisible();
  });
});
