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
 * Weather fly lameness farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Animals desk health card, the husbandry
 * panel, the footbath and shearing dialogs, the Weather strip, Health event
 * cards, and the season recap.
 *
 * Analysis (Partially supported): the engine runs real fly, lameness and
 * hygiene penalties with paid relief and publishes a per-herd fly band, but
 * the band appears only in a sheep-oriented panel, the lameness pressure is
 * never published, and the footbath and fly-control verbs have no guided entry
 * or membership dialog.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/weather-fly-lameness-farmer):
 * Partially ready - fly-strike and lameness pressure are live and costly, and
 * shearing, footbath and hygiene mutate state; findings 1 high, 3 medium,
 * 3 low (FL-01..FL-07).
 */
const prompt = loadPrompt('environmental-prompts/27-weather-fly-lameness-farmer.md');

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
  test('Fly pressure and lameness pressure appear as separate named lines with their drivers.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('group', { name: /^Herd / }).first(),
    ).toBeVisible();
    // Results layer: the fly band and the BCS trend are real engine reads.
    await engineSession(page, async (sessionId) => {
      const status = await submitTurn(page.request, sessionId, [
        { name: 'get_herd_status' },
      ]);
      expect(status.ok).toBe(true);
      expect(
        JSON.stringify(status),
        'the herd read carries the fly band and condition trend',
      ).toMatch(/flyRiskBand|bcsTrend/);
    });
    test.fail(
      true,
      'gap: the fly band renders only inside the sheep Wool panel - a cattle or dairy herd in a hot month never sees it - lameness is computed and penalised but never published, and no driver line exists (FL-03: the fly band compares an absolute stamp to a day-of-year; FL-06: no footbath/shear ages or next-action tool in the herd block)',
    );
    await expect(office.getByText(/fly pressure/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Shearing shows its heat and fly relief and how long it lasts before confirmation.', async ({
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
      'gap: shearing has no relief countdown even though the engine gates relief on days since shear - daysSinceShear is shown but not what it buys, and no heat-recovery share is previewed (FL-07: relief is a flat 120 days ignoring the published relief months; FL-05: the published heat-recovery constant is dead)',
    );
    await page.getByRole('textbox', { name: 'Search chores' }).fill('Shear');
    const action = page.getByRole('dialog');
    await expect(action.getByText(/relief/i)).toBeVisible({ timeout: 2_000 });
  });

  test('The footbath dialog lists every herd that will be opted into the programme before it is confirmed.', async ({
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
      'gap: footbath is only a manage_livestock action enum - there is no guided verb and no membership list, so no herd list is shown before a dip (FL-01: a footbath-only programme silently suppresses the fly-strike and lice/mange hazards)',
    );
    await page.getByRole('textbox', { name: 'Search chores' }).fill('Footbath');
    await expect(
      page.getByRole('button', { name: /footbath/i }).first(),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Barn hygiene shows its band and the effect of cleaning.', async ({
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
      'gap: barn hygiene (bedding condition, pest count, overdue days) is engine state in the predation seam and the Animals desk shows no hygiene band or cleaning effect (FL-02: hygiene never reaches lameness or husbandry penalties)',
    );
    await expect(office.getByText(/hygiene band/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A penalty event names its pressure, its size and the herd.', async ({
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
      'gap: herd alerts and welfare components exist, but no event names a fly-strike or lameness penalty with its size and herd (FL-01: a footbath-only programme removes the fly-strike penalty entirely)',
    );
    await expect(office.getByText(/fly.strike|lameness penalty/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Condition drift is attributed to managed or unmanaged pressure.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    await page.getByRole('button', { name: /Open herd page/ }).first().click();
    await expect(
      page.getByRole('region', { name: 'Condition gauge' }),
    ).toBeVisible();
    // Results layer: the BCS trend is a real published read.
    await engineSession(page, async (sessionId) => {
      const status = await submitTurn(page.request, sessionId, [
        { name: 'get_herd_status' },
      ]);
      expect(status.ok).toBe(true);
      expect(
        JSON.stringify(status),
        'the condition trend is published',
      ).toContain('bcsTrend');
    });
    test.fail(
      true,
      'gap: the condition gauge reads health/welfare only - there is no 30-day trend and no managed versus unmanaged driver attribution (fly and lameness pressure do not enter conditionDrift directly, and the footbath hazard-muting inverts the divergence)',
    );
    await expect(page.getByText(/managed|unmanaged/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Herd, crew, solution and day are pickers; the footbath herd membership is a multi-select that lists every herd it will opt in before confirm.', async ({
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
      'gap: no footbath form exists with a solution select and a herd membership multi-select defaulting to none - the programme state is invisible',
    );
    await page.getByRole('textbox', { name: 'Search chores' }).fill('Footbath');
    await expect(
      page.getByRole('dialog').getByText(/programme/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Shearing shows relief duration in days and its cost on the preview, and the receipt records the expiry day.', async ({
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
      'gap: the shearing preview shows no relief duration in days and no relief cost, and no receipt records an expiry day (FL-07: the relief window ignores the published relief months)',
    );
    await page.getByRole('textbox', { name: 'Search chores' }).fill('Shear');
    await expect(
      page.getByRole('dialog').getByText(/expir/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A disabled footbath or shearing option states its reason and links to the enabling action.', async ({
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
      'gap: no footbath option exists, and the shearing dialog states no ineligibility reason with a link to the enabling action',
    );
    await expect(
      page.getByText(/already in the parasite programme|no crew/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test("At 360 px the health card and dialogs have no horizontal overflow, and the pressure meters' names include their values and thresholds.", async ({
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
      "gap: there is no health card and no pressure meter, so neither the 360 px fit nor a name with value and threshold can be checked",
    );
    await noOverflow360(page, { dialog: true });
    await expect(
      page.getByRole('meter', { name: /fly pressure/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Axe reports no serious or critical violations with the footbath dialog open.', async ({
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
      'gap: there is no footbath dialog to open, so axe cannot be run against it',
    );
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: /footbath/i }),
    ).toBeVisible({ timeout: 2_000 });
  });
});
