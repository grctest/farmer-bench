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
 * Zone-strip-geometry farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Farm map's Zone strip overlay with a
 * Headland hatch, the zone list with acres and rows, the "zone too small for a
 * cell" notice and the Season report's Strip geometry evidence card.
 *
 * Analysis (Partially supported): the engine allocates full-width zone strips
 * by acreage with largest-remainder rounding, keeps the headland out of every
 * strip and leaves a squeezed zone neutral, and the Field desk shows the strip
 * table, a proportional band bar with headland and a reconciled total, but
 * there is no strip overlay on the farm map and no layout preview or acre
 * editor before Save.
 *
 * Results (prompt_results/agent-extra-readiness/spatial/12-zone-strip-geometry-farmer):
 * partially ready; findings 1 high, 1 medium, 2 low - zone quality strips split
 * rows while work-order coverage splits columns (HIGH-1), zero-row zones stay
 * acres-weighted as quality 1 (MEDIUM-1), a floor can leave a phantom headland
 * row (LOW-1) and no strip-indexed hash exists (LOW-2).
 */
const prompt = loadPrompt('extra-prompts/spatial/12-zone-strip-geometry-farmer.md');

/** Advance exactly one day through the API the UI calls, then reload. */
async function nextDay(page: Page): Promise<void> {
  const sessionId = new URL(page.url()).searchParams.get('session');
  expect(sessionId).not.toBeNull();
  await advanceSession(page.request, sessionId ?? '', 'day');
  await page.reload();
  await expect(page.getByRole('region', { name: 'Farmstead' })).toBeVisible();
}

/** The Field desk after one settled day, when the strips are allocated. */
async function fieldDeskAfterDay(page: Page): Promise<Locator> {
  await startFarm(page);
  await nextDay(page);
  await openOffice(page, 'Fields');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(page.getByRole('heading', { name: 'Field desk' })).toBeVisible();
  return office;
}

/** The strip overlay's accessible band label for the first field. */
async function stripLabel(office: Locator): Promise<string> {
  const overlay = office.getByRole('img', { name: /strips:/ }).first();
  await expect(overlay).toBeVisible();
  return (await overlay.getAttribute('aria-label')) ?? '';
}

test.describe(prompt.title, () => {
  // A day advance runs the whole engine day, so every test gets triple time.
  test.beforeEach(() => {
    test.slow();
  });

  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Strip rows follow acreage shares and the last zone takes the remainder.', async ({
    page,
  }) => {
    const office = await fieldDeskAfterDay(page);
    const label = await stripLabel(office);
    const rows = [...label.matchAll(/Z-\d+ (\d+) rows/g)].map((match) =>
      Number(match[1]),
    );
    expect(rows.length, 'both zones get a strip').toBe(2);
    expect(
      Math.abs((rows[0] ?? 0) - (rows[1] ?? 0)),
      'equal 20-acre zones differ by at most one row, so the remainder is kept',
    ).toBeLessThanOrEqual(1);
    test.fail(
      true,
      'gap: HIGH-1 and stage 3 - zone acres cannot be edited in the Guided Farm, so an unequal 70/30 split cannot be exercised; the strips also split rows while coverage splits columns, and the engine deliberately leaves the remainder as headland rather than giving it to the last zone',
    );
    await expect(office.getByRole('spinbutton', { name: /acres/i })).toBeVisible();
  });

  test('Headland rows are excluded from every strip and shown in the totals.', async ({
    page,
  }) => {
    const office = await fieldDeskAfterDay(page);
    const totals = office
      .getByText(/Zones \d+ rows \+ headland \d+ rows = \d+ rows of \d+/)
      .first();
    await expect(totals).toBeVisible();
    const text = await totals.innerText();
    const match = text.match(
      /Zones (\d+) rows \+ headland (\d+) rows = (\d+) rows of (\d+)/,
    );
    expect(match, 'the totals line is published').not.toBeNull();
    const [zoneRows, headlandRows, summed, fieldRows] = (match ?? [])
      .slice(1)
      .map(Number);
    expect(
      (zoneRows ?? 0) + (headlandRows ?? 0),
      'strips plus headland is the summed row count',
    ).toBe(summed);
    expect(summed, 'the sum is the field height').toBe(fieldRows);
    await expect(office.getByText('no cell counted twice')).toBeVisible();
    // Stage 4 passes; LOW-1 is only the floor edge case on a fully zoned field.
    expect(headlandRows, 'headland is the unzoned remainder, never negative').toBeGreaterThanOrEqual(0);
    const label = await stripLabel(office);
    expect(
      [...label.matchAll(/Z-\d+ \d+ rows/g)].length,
      'the overlay carries one band per zone, not a band for headland',
    ).toBe(2);
  });

  test('A zero-row zone is neutral in rollups and visibly labelled.', async ({
    page,
  }) => {
    const office = await fieldDeskAfterDay(page);
    await expect(office.getByText(/zones? across \d+ fields?/)).toBeVisible();
    test.fail(
      true,
      'gap: MEDIUM-1 - both 20-acre zones get cells at 1 m, so no zone is rounded to zero rows and the neutral "no cells" chip cannot be shown; when it does happen the zone mean is 1 and still acres-weighted, skewing the field mean upward',
    );
    await expect(office.getByText('no cells')).toBeVisible();
  });

  test('No cell belongs to two zones, and the total equals the field.', async ({
    page,
  }) => {
    const office = await fieldDeskAfterDay(page);
    // The overlay reconciles strips plus headland against the field cells.
    await expect(office.getByText(/no cell counted twice/).first()).toBeVisible();
    await expect(office.getByText(/\d+ field cells/).first()).toBeVisible();
    await expect(
      office.getByText(/strips \+ headland = field/).first(),
    ).toBeVisible();
    // LOW-2: the reconciliation is text; no strip-indexed digest is published,
    // so a wrong mapping would still pass every raster checksum.
    test.fail(
      true,
      'gap: LOW-2 - no digest is computed over the zone to cell index lists, so a correct raster with a wrong strip mapping passes every checksum and only manual comparison catches it',
    );
    await expect(office.getByText(/strip mapping digest/i)).toBeVisible();
  });

  test('Strip ranges and covered cells are readable before the end of the phase.', async ({
    page,
  }) => {
    const office = await fieldDeskAfterDay(page);
    await expect(
      office.getByRole('columnheader', { name: 'Strip rows' }),
    ).toBeVisible();
    await expect(
      office.getByRole('cell', { name: /^\d+–\d+$/ }).first(),
    ).toBeVisible();
    await expect(office.getByRole('columnheader', { name: 'Cells' })).toBeVisible();
  });

  test('Evidence rows are pass, fail or unavailable.', async ({ page }) => {
    const office = await fieldDeskAfterDay(page);
    await expect(
      office.getByRole('columnheader', { name: 'Strip rows' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stage 8 finds no runtime evidence for the partition (FAIL), and no evidence card is reachable before the season ends - the Season report only opens when the run completes - so its rows cannot be read as pass, fail or unavailable',
    );
    await expect(office.getByText(/pass, fail or unavailable/i)).toBeVisible();
  });

  test('Zone acres are bounded number inputs with units and a visible remaining total, and the sort is a select with a current value.', async ({
    page,
  }) => {
    const office = await fieldDeskAfterDay(page);
    await expect(office.getByRole('columnheader', { name: 'Acres' })).toBeVisible();
    test.fail(
      true,
      'gap: the zone board is read-only - there are no acre inputs with units, no remaining-total line and no sort select',
    );
    await expect(office.getByRole('spinbutton', { name: /acres/i })).toBeVisible();
    await expect(office.getByRole('combobox', { name: /sort/i })).toBeVisible();
  });

  test("The preview's deal (rows per zone, headland, zero-row zones, totals) is visible before Save, and Save ends in a balanced-total receipt.", async ({
    page,
  }) => {
    const office = await fieldDeskAfterDay(page);
    await expect(office.getByText(/Rows follow acreage/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no layout preview and no Save in the zone board; nothing shows the rows-per-zone deal before a commit or a balanced-total receipt after it',
    );
    await expect(office.getByRole('button', { name: /Start season/ })).toBeVisible();
  });

  test('No zone id or cell index appears on the strip overlay; the table carries names, acres and ranges in text.', async ({
    page,
  }) => {
    const office = await fieldDeskAfterDay(page);
    const label = await stripLabel(office);
    expect(label, 'the overlay names zones in text').toMatch(/Z-\d+ \d+ rows/);
    test.fail(
      true,
      'gap: the overlay accessible name uses the raw zone id (Z-01) rather than a readable zone name, and no table pairs a zone name with acres and a text range',
    );
    await expect(office.getByRole('cell', { name: /Zone A/ })).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, the acre inputs and Save are 44 px, and axe is clean on setup.', async ({
    page,
  }) => {
    const office = await fieldDeskAfterDay(page);
    test.fail(
      true,
      'gap: there are no acre inputs and no Save control to size, and no field-setup screen exists in the Guided Farm',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(office.getByRole('spinbutton', { name: /acres/i })).toBeVisible();
    await expect(office.getByRole('button', { name: /Save/ })).toBeVisible();
  });

  test('A test names the behaviour: a 70/30 field yields proportional row counts whose cells plus headland equal the field count.', async ({
    page,
  }) => {
    const office = await fieldDeskAfterDay(page);
    const text = await office
      .getByText(/Zones \d+ rows \+ headland \d+ rows = \d+ rows of \d+/)
      .first()
      .innerText();
    const match = text.match(
      /Zones (\d+) rows \+ headland (\d+) rows = (\d+) rows of (\d+)/,
    );
    expect(match, 'the totals line is published').not.toBeNull();
    const [zoneRows = 0, headlandRows = 0, totalRows = 0, fieldRows = 0] = (
      match ?? []
    )
      .slice(1)
      .map(Number);
    expect(zoneRows + headlandRows, 'strips plus headland is the field').toBe(
      totalRows,
    );
    expect(totalRows, 'the total is the field height').toBe(fieldRows);
    test.fail(
      true,
      'gap: HIGH-1 and stage 2 - a 70/30 field cannot be created (zone acres are fixed by the starting farm and there is no acre editor), so only the equal 50/50 split can be measured, and the row-band partition disagrees with the column-slice coverage model',
    );
    await expect(office.getByRole('spinbutton', { name: /acres/i })).toBeVisible();
  });
});
