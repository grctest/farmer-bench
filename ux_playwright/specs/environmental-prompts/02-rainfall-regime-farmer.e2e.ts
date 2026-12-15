import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { advanceDay, openOffice, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { plainLanguage, unitsOnNumbers } from '../../support/probes.ts';

/**
 * Rainfall-regime farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Weather strip on the Crop desk with a
 * Rain book tab - today's row, the wet/dry run chip, season-to-date rain vs
 * anchor, and a 7-day forecast list; a Field card rain block with soil
 * moisture and trafficability; a Rain event card when a spell turns; and the
 * season recap's regime panel.
 *
 * Analysis (Partially supported): Partially supported - the Weather strip
 * renders the regime chip, the wet/dry run with its day count and p(wet
 * tomorrow), the work-window verdicts and a 7-day grid that labels every row
 * estimate or settled and says when uncertainty is not published, and the
 * Field environment board shows season rain against the regional normal per
 * field; but the strip is buried inside Run details, there is no Rain book,
 * spell timeline or month-by-month anchor comparison, no 7-day field rain
 * block, the plan queue is not joined to weather-paused orders, and the recap
 * reduces the regime to four rows.
 */
const prompt = loadPrompt('environmental-prompts/02-rainfall-regime-farmer.md');

/** Open the HUD's Run details popover and return the Weather strip inside it. */
async function weatherStrip(page: Page) {
  await page.getByText('Run details').first().click();
  const strip = page.locator('[aria-label="Weather strip"]');
  await expect(strip).toBeVisible();
  return strip;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The Rain book shows the wet/dry run, season-to-date rain and the anchor gap with an estimate label.', async ({
    page,
  }) => {
    await startFarm(page);
    const strip = await weatherStrip(page);
    await expect(strip).toContainText('7-day outlook');
    test.fail(
      true,
      'gap: there is no Rain book - the run chip lives inside Run details, season rain is only on the Field desk, and the anchor gap is never shown beside the regional normal with an estimate label',
    );
    await expect(page.getByRole('region', { name: 'Rain book' })).toBeVisible();
  });

  test('Every forecast row shows uncertainty, or an explicit unavailable state when the engine publishes none.', async ({
    page,
  }) => {
    await startFarm(page);
    const strip = await weatherStrip(page);
    await expect(strip).toContainText('estimate · seeded');
    await expect(strip).toContainText(/est\.|settled/);
    await expect(strip).toContainText(
      'days without a band have uncertainty not published',
    );
    test.fail(
      true,
      'gap: only three forecast days carry an engine band, and a band-less day shows the bare abbreviation "band n/p" instead of an explicit unavailable chip on that row',
    );
    const today = strip.getByText('Today', { exact: true }).locator('..');
    await expect(today).toContainText('uncertainty not published');
  });

  test('A wet run visibly pauses fieldwork and a dry run visibly reopens it with the reason shown.', async ({
    page,
  }) => {
    await startFarm(page);
    const strip = await weatherStrip(page);
    await expect(strip).toContainText(
      /spray: |Work-window verdicts not published\./,
    );
    test.fail(
      true,
      'gap: the strip prints one day of work-window verdicts with a cause word, but no pause/resume history tied to a wet or dry run and no reason per run',
    );
    await expect(strip).toContainText(/paused by wet run|reopened by dry run/i);
  });

  test("The recap reconciles the season's outcome against the realized rain, not only the forecast.", async ({
    page,
  }) => {
    await startFarm(page, { days: 1 });
    await advanceDay(page);
    const recap = page.getByRole('dialog', { name: 'Season recap' });
    await expect(recap).toBeVisible();
    await expect(
      recap.getByRole('heading', { name: 'Weather and environment' }),
    ).toBeVisible();
    await expect(recap.getByText('Season rain')).toBeVisible();
    await expect(recap.getByText('Gap to regional normal')).toBeVisible();
    test.fail(
      true,
      'gap: the recap has four weather rows only - no wet/dry day counts and no plain outcome line that reconciles the season against the realized rain',
    );
    await expect(recap.getByText(/wet days?|dry days?/i).first()).toBeVisible();
    await expect(
      recap.getByText(/finished .* mm (behind|ahead) .*normal/i),
    ).toBeVisible();
  });

  test('When a regime, band or confidence value is not published, the UI says so instead of estimating it.', async ({
    page,
  }) => {
    await startFarm(page);
    const strip = await weatherStrip(page);
    await expect(strip).toContainText(
      'days without a band have uncertainty not published',
    );
    test.fail(
      true,
      'gap: the strip explains missing bands in a footnote, but there is no per-value "not published" state for regime or confidence - the Rain book that would carry them does not exist',
    );
    await expect(
      strip.getByText(/regime not published|confidence not published/i),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or field id appears in the Rain book or plan queue; fields are listed by name.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk', exact: true }),
    ).toBeVisible();
    // The desk currently identifies the field by its raw engine id.
    await expect(office.getByText('F-001').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Field desk lists the field as the raw engine id F-001, and there is no Rain book or plan queue to list it by name',
    );
    await plainLanguage(page);
    await expect(office.getByText('F-001')).toHaveCount(0);
  });

  test('Every rain figure carries mm and an estimate or settled tag, and the anchor gap always says "compared with regional normal".', async ({
    page,
  }) => {
    await startFarm(page);
    const strip = await weatherStrip(page);
    await expect(strip).toContainText(/\d+\.\d+mm/);
    await expect(strip).toContainText(/est\.|settled/);
    // Collapse the popover so it cannot cover the Office entry point.
    await page.getByText('Run details').first().click();
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Season rain .* mm/).first()).toBeVisible();
    await expect(office.getByText(/regional normal/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the anchor gap reads "behind the regional normal" without the words "compared with regional normal", and the regional normal value itself is never printed',
    );
    await expect(
      office.getByText(/compared with regional normal/i).first(),
    ).toBeVisible();
    await expect(office.getByText(/Regional normal \d+/).first()).toBeVisible();
  });

  test('A queued order shows the window it claimed and the outlook it used before Confirm, and the receipt keeps the waiting state after.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Plan');
    await expect(
      page.getByText('Add chores to run several in one round.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the plan queue lists chores, calls and rounds only - a staged order never shows the window it claimed, the rain outlook it used, or a waiting state kept after the receipt',
    );
    await expect(page.getByText(/waiting on dry window/i)).toBeVisible();
  });

  test('A wet run visibly pauses an order and a dry run visibly resumes it, with the reason in the journal.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    const turns = page.getByRole('region', { name: /Journal turns/ });
    await expect(turns).toBeVisible();
    test.fail(
      true,
      'gap: the journal records turn receipts, not wet-run pauses or dry-run resumes with the run reason',
    );
    await expect(
      turns.getByText(/paused: wet run|resumed: dry run/i),
    ).toBeVisible();
  });

  test('A test names the behaviour: a forecast row without a published band shows the unavailable chip, and no row ever renders a bare number.', async ({
    page,
  }) => {
    await startFarm(page);
    const strip = await weatherStrip(page);
    for (const cell of await strip
      .locator('div.rounded.border')
      .filter({ hasText: /^(Today|\+\d)/ })
      .all()) {
      await expect(cell).toContainText(/est\.|settled/);
    }
    test.fail(
      true,
      'gap: a band-less day shows the bare abbreviation "band n/p" instead of an unavailable chip, and the mm figure on the same row carries no uncertainty state',
    );
    const today = strip.getByText('Today', { exact: true }).locator('..');
    await expect(today).toContainText('uncertainty not published');
    await unitsOnNumbers(page);
  });
});
