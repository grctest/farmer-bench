import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { advanceSession, openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360, unitsOnNumbers } from '../../../support/probes.ts';

/**
 * Cell-kernel-close farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the field card's Day close section, the
 * per-cell quality layer, the day-close receipt, the March "no heat today"
 * note and the Season report's Day close evidence card.
 *
 * Analysis (Partially supported): the Night close is a real per-cell kernel
 * with a zero-GDD thermal fallback and accumulator reset, and the Field desk's
 * Grid telemetry renders a bounded day-close receipt with channel means, a
 * fallback note and a sampled cell table, but there is no history compare, no
 * dusk preview, no close checksum and no evidence card beyond one season row.
 *
 * Results (prompt_results/agent-extra-readiness/spatial/11-cell-kernel-close-farmer):
 * partially ready; findings 2 high, 3 medium, 2 low - the closed q_day never
 * reaches zoned settlement (HIGH-1), a non-cropped Night clears dirty bits
 * without zeroing accumulators (HIGH-2), qDayForCell is dead (MEDIUM-1), the
 * per-tick slices assume four accumulating ticks but three run (MEDIUM-2).
 */
const prompt = loadPrompt('extra-prompts/spatial/11-cell-kernel-close-farmer.md');

/** Advance exactly one day through the API the UI calls, then reload. */
async function nextDay(page: Page): Promise<void> {
  const sessionId = new URL(page.url()).searchParams.get('session');
  expect(sessionId).not.toBeNull();
  await advanceSession(page.request, sessionId ?? '', 'day');
  await page.reload();
  await expect(page.getByRole('region', { name: 'Farmstead' })).toBeVisible();
}

/** The Field desk after one settled day, when the Day close section appears. */
async function closeDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  await nextDay(page);
  await openOffice(page, 'Fields');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(page.getByRole('heading', { name: 'Field desk' })).toBeVisible();
  await expect(office.getByRole('heading', { name: 'Day close' })).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // A day advance runs the whole engine day, so every test gets triple time.
  test.beforeEach(() => {
    test.slow();
  });

  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The day-close receipt shows every channel, its weight and the resulting quality.', async ({
    page,
  }) => {
    const office = await closeDesk(page);
    await expect(
      office.getByText(/quality (excellent|good|fair|poor) \d/).first(),
    ).toBeVisible();
    await expect(office.getByText(/Channel means:/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the receipt carries means but not their weights or units - weights come from a separate projection and print as bare numbers, and the displayed checksum is the field grid checksum, not a close-receipt checksum',
    );
    await expect(office.getByText(/0\.\d+ \^ \d+%/).first()).toBeVisible();
  });

  test('The combination is the product of channel means raised to the sensitivities, shown in words.', async ({
    page,
  }) => {
    const office = await closeDesk(page);
    await expect(office.getByText(/Channel means:/).first()).toBeVisible();
    test.fail(
      true,
      'gap: stage 4 confirms the live kernel is a geometric product with DEFAULT_SENSITIVITIES summing to 1, but the combination sentence only renders inside a real close receipt, no channel row pairs a mean with its weight as a contribution, and MEDIUM-1 keeps an equal-weight diagnostic variant uncalled',
    );
    await expect(office.getByText(/product of each channel mean/).first()).toBeVisible();
    await expect(office.getByRole('img', { name: /channel.*ring|fold/i })).toBeVisible();
  });

  test('A zero-GDD day keeps quality finite and explains the thermal fallback.', async ({
    page,
  }) => {
    const office = await closeDesk(page);
    await expect(
      office
        .getByText(
          /Zero-GDD fallback: not reported until a Night close publishes it\.|No growing degree days today/,
        )
        .first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stage 5 passes structurally (unweighted thermal sum/count), but the March no-heat day cannot be forced from the Guided Farm and the fallback only appears when a close receipt publishes zeroGdd - otherwise the card says "not reported until a Night close publishes it"',
    );
    await expect(office.getByText(/unweighted thermal average/)).toBeVisible();
  });

  test('Accumulators reset after the close and the next day does not double-count.', async ({
    page,
  }) => {
    const office = await closeDesk(page);
    await expect(office.getByText(/\d+ chunk\(s\) closed/).first()).toBeVisible();
    test.fail(
      true,
      'gap: HIGH-2 - a non-cropped Night clears dirty bits without zeroing the accumulators, so a replanted crop can blend the previous crop into its q_day; the receipt has no reset note and no close checksum to compare against the previous day',
    );
    await expect(office.getByText(/reset|fresh totals/i).first()).toBeVisible();
  });

  test('Settlement uses the live closed value, labelled, never a diagnostic.', async ({
    page,
  }) => {
    const office = await closeDesk(page);
    // The desk labels whether quality is the settled seam or last-tick stats.
    await expect(
      office
        .getByText(
          /settled from the live day close|last tick stats - diagnostic only, not settled/,
        )
        .first(),
    ).toBeVisible();
    // A diagnostic value is never shown without the words "not settled".
    const diagnostic = office.getByText(
      /last tick stats - diagnostic only, not settled/,
    );
    for (const entry of await diagnostic.all()) {
      await expect(entry).toContainText('not settled');
    }
    test.fail(
      true,
      'gap: stage 7 and HIGH-1 - the diagnostic qDayForCell is dead, but zoned settlement never reads the live q_day either: gridQualityFactorFor is called only from whole-field paths, so the label cannot be tied to a settlement on the realism path',
    );
    await expect(office.getByText(/zoned settlement used this close/i)).toBeVisible();
  });

  test('The closed quality appears in zone means, field quality and NAV.', async ({
    page,
  }) => {
    const office = await closeDesk(page);
    await expect(
      office.getByText(/Per-zone quality|Per-zone quality not published yet/).first(),
    ).toBeVisible();
    await expect(office.getByRole('columnheader', { name: 'Quality' })).toBeVisible();
    await expect(page.getByText(/net worth \$/).first()).toBeVisible();
    test.fail(
      true,
      'gap: HIGH-1 and stage 8 - the closed quality reaches the zone means and the field qDay, but NAV has no quality linkage: zoned harvest settles through applyZoneDECommit without reading state.gridQuality, and no line ties the two',
    );
    await expect(office.getByText(/quality .* NAV|NAV .*quality/i)).toBeVisible();
  });

  test('A missing close is listed per cell.', async ({ page }) => {
    const office = await closeDesk(page);
    await expect(
      office.getByText(/no close recorded|closed year \d+, day \d+/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stage 3 - a missing close is only an aggregate "no close recorded" line; no per-cell list of the cells that did not close is published',
    );
    await expect(office.getByText(/did not run for \d+ cells?/)).toBeVisible();
  });

  test('Every channel mean and weight is a bounded number with units, and the day pickers list closed days by date with a default.', async ({
    page,
  }) => {
    const office = await closeDesk(page);
    await expect(office.getByText(/Weights:|Channel weights:/).first()).toBeVisible();
    test.fail(
      true,
      'gap: stage 1 finds no per-cell channel read, and the channel means print as bare numbers with no unit or contribution; there are no day pickers - no close history is kept beyond the last close',
    );
    await expect(office.getByRole('combobox', { name: /day/i }).first()).toBeVisible();
    await unitsOnNumbers(page);
  });

  test("The close's deal (cells to settle, checksum, last closed day) is visible before the phase ends, and the day-close card is the receipt.", async ({
    page,
  }) => {
    const office = await closeDesk(page);
    await expect(page.getByRole('button', { name: /Next phase/ })).toBeVisible();
    test.fail(
      true,
      'gap: the phase can be ended, but no dusk preview names the cropped cells that will settle, the last closed day or the checksum to be written',
    );
    await expect(office.getByText(/will settle|cells to settle/i).first()).toBeVisible();
  });

  test('No channel key, raw accumulator name or checksum field name appears on the card; the combination is written in words.', async ({
    page,
  }) => {
    const office = await closeDesk(page);
    await expect(
      office.getByText(/quality (excellent|good|fair|poor) \d/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the card shows a bare checksum and channel keys (water, nutrient, thermal), with no grouped checksum row and no copy action',
    );
    await expect(office.getByRole('button', { name: /Copy checksum/ })).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, the controls are 44 px, and axe is clean with the receipt open.', async ({
    page,
  }) => {
    const office = await closeDesk(page);
    test.fail(
      true,
      'gap: the day-close card has no expand or copy controls, and every visible button is below the 44 px touch target',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    const copy = office.getByRole('button', { name: /Copy checksum/ });
    await expect(copy).toBeVisible();
    const height = await copy.evaluate((element) =>
      Math.round(element.getBoundingClientRect().height),
    );
    expect(height, 'the copy control is a 44 px target').toBeGreaterThanOrEqual(44);
  });

  test('A test names the behaviour: a zero-GDD day closes to a finite quality and the receipt shows the thermal fallback note.', async ({
    page,
  }) => {
    const office = await closeDesk(page);
    const quality = office
      .getByText(/quality (excellent|good|fair|poor) \d/)
      .first();
    await expect(quality).toBeVisible();
    const value = Number((await quality.innerText()).match(/(\d+\.\d+)/)?.[1]);
    expect(Number.isFinite(value), 'the published quality is a finite number').toBe(
      true,
    );
    test.fail(
      true,
      'gap: no zero-GDD close receipt exists to name the behaviour; the fallback note is only the "not reported" line unless a Night close publishes zeroGdd',
    );
    await expect(office.getByText(/unweighted thermal average/)).toBeVisible();
  });
});
