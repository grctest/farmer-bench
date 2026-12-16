import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Thermal index early warning farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Animals desk thermal card, the Weather
 * strip, the advisory inbox, Danger event cards, and the season recap.
 *
 * Analysis (Partially supported): the engine computes heat index (THI), wind
 * chill, heat and cold danger flags and a humidity-adjusted heat threshold,
 * and the herd page's Grazing tab lists them as plain rows, but there is no
 * gauge, no named bands with meanings, no danger card carrying the enabling
 * response, no forecast strip and no season band calendar, and the THI colour
 * uses UI-fixed 80/72 cutoffs rather than the engine's own threshold.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/thermal-index-early-warning-farmer):
 * Partially ready - THI, wind chill and the danger bands are live and cold
 * danger settles; findings 1 high, 2 medium, 3 low (TIE-01..TIE-06).
 */
const prompt = loadPrompt('environmental-prompts/31-thermal-index-early-warning-farmer.md');

/** One engine session for authority checks; always stopped. */
async function engineSession(
  page: Page,
  run: (sessionId: string) => Promise<void>,
): Promise<void> {
  const { sessionId } = await createSession(page.request);
  try {
    await run(sessionId);
  } finally {
    await stopSession(page.request, sessionId);
  }
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Heat and cold indices appear on the herd card with named bands and thresholds.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('group', { name: /^Herd / }).first(),
    ).toBeVisible();
    // Results layer: THI, wind chill and both thresholds are published.
    await engineSession(page, async (sessionId) => {
      const status = await submitTurn(page.request, sessionId, [
        { name: 'get_herd_status' },
      ]);
      expect(status.ok).toBe(true);
      const text = JSON.stringify(status);
      expect(text, 'THI and wind chill are published').toMatch(
        /thi|windChillC/,
      );
      expect(text, 'the thresholds are published').toMatch(
        /heatThreshold|coldThreshold/,
      );
    });
    test.fail(
      true,
      'gap: the indices are rows inside the Grazing tab (not offered for the opening poultry herd), band words exist only as engine constants and are never shown, and THI is toned at UI-fixed 80/72 instead of the engine threshold (TIE-02: the two heat-danger rules disagree and the THI-80 rule is dead)',
    );
    await expect(office.getByText(/heat index/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Each band has a one-line meaning in herd terms.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no band legend exists anywhere - nothing says what caution, danger or extreme mean for intake, milk and condition',
    );
    await expect(office.getByText(/band legend|danger: intake/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A danger flag is accompanied by an enabling response or a stated reason there is none.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      "gap: danger appears as 'Heat danger: yes' / 'Cold danger: yes' rows with no action beside them, and the global suggestion is not attached to the flag (TIE-04: the danger booleans carry no enabling tool)",
    );
    await expect(office.getByText(/danger flag/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Every warning records when it fired and whether it was answered.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no advisory record exists - the journal alerts tab has no fired/answered state, so an unanswered warning cannot be told from an answered one',
    );
    await expect(office.getByText(/unanswered/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test("The index is visually and verbally distinct from the herd's observed condition.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    await page.getByRole('button', { name: /Open herd page/ }).first().click();
    await expect(
      page.getByRole('region', { name: 'Condition gauge' }),
    ).toBeVisible();
    test.fail(
      true,
      "gap: no index is rendered beside the herd's observed condition, and the index label gives no source, so nothing distinguishes weather-derived from observed",
    );
    await expect(page.getByText(/weather.derived/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A loss after an unanswered warning is attributed to it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no loss record links back to an unanswered warning, so the attribution cannot be read',
    );
    await expect(office.getByText(/unanswered warning/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Herd and response option are pickers, and a response already in place is disabled with its reason visible.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no response form with a herd picker and an option select, and an already-housed option is not kept in the list disabled with its reason',
    );
    await expect(office.getByText(/already housed/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The danger card shows the index, band and expected relief before a response is chosen, and the receipt records answered or declined.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no danger card, so it shows no index, band or expected relief, and no receipt records answered or declined',
    );
    await expect(office.getByText(/expected relief/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The index is labelled weather-derived and kept visually distinct from the observed herd condition.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    await page.getByRole('button', { name: /Open herd page/ }).first().click();
    await expect(
      page.getByRole('region', { name: 'Condition gauge' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no index label says it is weather-derived, and no observed herd condition sits beside an index for contrast',
    );
    await expect(page.getByText(/weather.derived/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The thermal card at 360 px has no horizontal overflow, and the response controls are 44 px targets.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no thermal card and no response controls, so their 360 px fit and 44 px targets cannot be checked',
    );
    await noOverflow360(page, { dialog: true });
    await expect(
      page.getByRole('button', { name: /acknowledge/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Axe reports no serious or critical violations with the danger card open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no danger card to open, so axe cannot be run against it',
    );
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: /danger card/i }),
    ).toBeVisible({ timeout: 2_000 });
  });
});
