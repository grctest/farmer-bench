import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
  type TurnResultView,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Egg shell quality - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an Egg room card in Holdings, the morning
 * collection task, the Housing guide card on the hen house and buyer offers in
 * the Market desk.
 *
 * Analysis (Partially supported): the Eggs tab publishes eggs ready, laying
 * head, lay multiplier and the collect tool, the collection mints a real
 * graded egg lot from shell quality and housing, and the cold-chain pass
 * downgrades stored lots with notices; but shell quality is never shown, there
 * are no grade counts or crack/dirt detail, no price per dozen by grade, and
 * the free-range housing premium exists only in an engine fixture, not on any
 * statement.
 *
 * Results (prompt_results/agent-sales-readiness-v2/19-egg-shell-quality-farmer):
 * Ready with defects; findings 2 medium, 3 low - a B-grade egg lot is discounted
 * twice through two grade tables (F-19-01), the housing premium comes from the
 * first lot's herd only (F-19-02), RANGE_EGG_PREMIUM_PCT is fixture-only
 * (F-19-03), observation has no egg sale-term preview (F-19-04) and shell
 * quality compounds over output and price undocumented (F-19-05).
 */
const prompt = loadPrompt('sales-prompts/19-egg-shell-quality-farmer.md');

/** The Animals desk with the first herd's page open. */
async function herdPage(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await office
    .getByRole('button', { name: /Open herd page for/ })
    .first()
    .click();
  return office;
}

/** The first herd's Eggs tab, the only egg-lay surface in the dashboard. */
async function eggsTab(page: Page): Promise<Locator> {
  const office = await herdPage(page);
  await office.getByRole('tab', { name: 'Eggs' }).click();
  await expect(office.getByRole('region', { name: 'Eggs' })).toBeVisible();
  return office;
}

/** The payload one tool returned, as the dispatcher reports it. */
function detailsOf(result: TurnResultView, index = 0): Record<string, unknown> {
  return result.results[index]?.details ?? {};
}

/** The canonical grade table the engine publishes. */
async function gradeTable(
  page: Page,
  sessionId: string,
): Promise<Record<string, number>> {
  const schedule = await submitTurn(page.request, sessionId, [
    { name: 'get_quality_schedule', args: { crop: 'corn' } },
  ]);
  expect(schedule.ok, `the schedule should read: ${schedule.code}`).toBe(true);
  return detailsOf(schedule)['gradeDiscounts'] as Record<string, number>;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The egg room shows grade counts, defects and value before selling.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await eggsTab(page);
    // The Eggs tab publishes its lay readout today.
    await expect(office.getByText('Eggs ready').first()).toBeVisible();
    await expect(office.getByText('Laying head').first()).toBeVisible();
    await expect(office.getByText('Lay multiplier').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Eggs tab shows only eggs ready, laying head and the lay multiplier - the collected lot grade is decided at collection but never shown, and there are no grade counts, crack/dirt defects or value per buyer; F-19-04 also leaves the shell, housing and welfare multipliers out of observation',
    );
    await expect(office.getByText(/grade counts/i)).toBeVisible();
  });

  test('Every premium or discount is a named line on the statement.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await eggsTab(page);
    test.fail(
      true,
      'gap: no egg statement exists with named premium or discount lines - the generic sale ladder is the only money view',
    );
    await expect(office.getByText(/premium line/i)).toBeVisible();
  });

  test('Guide compliance shows what is met, what is missing and what it pays.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await eggsTab(page);
    test.fail(
      true,
      'gap: the housing-guide matrix is published by the engine but consumed by no UI - there is no checklist of met/unmet items and the premium each unlocks',
    );
    await expect(office.getByText(/housing guide/i)).toBeVisible();
  });

  test('A range or housing premium is only claimed if it is actually applied.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await eggsTab(page);
    // Engine authority (stage 4, stage 5): the free-range premium is live at
    // 1.12, but it is resolved from the first lot's herd only (F-19-02).
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const table = await gradeTable(page, sessionId);
      expect(
        table['free-range A'],
        'the canonical table treats a verified range grade at par, not as a premium',
      ).toBe(0);
      expect(
        table['A'],
        'A and free-range A share the same canonical multiplier',
      ).toBe(table['free-range A']);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: "free-range A" and "A" pay the same multiplier, so the housing premium the guide promises is claimed but never applied - and no line states applied or not applied; F-19-02 resolves the 1.12 premium from the first egg lot\'s herd only, and F-19-03 leaves RANGE_EGG_PREMIUM_PCT fixture-only',
    );
    await expect(office.getByText(/range premium/i)).toBeVisible();
  });

  test('A quality drop names a likely cause and a next action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await eggsTab(page);
    test.fail(
      true,
      'gap: shell quality is invisible except for a medium alert under 80 - there is no crack rate, no likely cause and no next action; F-19-05 also compounds shell quality across lay rate and price without documenting it',
    );
    await expect(office.getByText(/crack rate/i)).toBeVisible();
  });

  test('The same seed produces the same production, grades and prices.', async ({
    page,
  }) => {
    const fingerprint = async (sessionId: string): Promise<string> => {
      const detail = await sessionDetail(page.request, sessionId);
      const context = detail.context as unknown as Record<string, unknown>;
      return JSON.stringify({
        finance: context['finance'],
        desks: context['desks'],
        herds: context['herds'],
      });
    };
    const first = await createSession(page.request, { seed: 'ux-eggs' });
    const second = await createSession(page.request, { seed: 'ux-eggs' });
    try {
      expect(
        await fingerprint(second.sessionId),
        'the same seed rebuilds the same egg production and prices',
      ).toBe(await fingerprint(first.sessionId));
    } finally {
      await stopSession(page.request, first.sessionId);
      await stopSession(page.request, second.sessionId);
    }
  });

  test('Every premium or discount on the statement is a named line, and a premium is shown only when the settlement applied it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await eggsTab(page);
    test.fail(
      true,
      'gap: no statement renders premium lines, applied or otherwise, and the persisted receipt board is elevator-only',
    );
    await expect(office.getByText(/premium applied/i)).toBeVisible();
  });

  test('The sale dialog shows grade counts, premium lines and net per buyer before Review, and ends in a statement receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: /Saleable lots/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no egg-specific sale dialog - eggs appear as a generic product lot, so no per-buyer grade counts, premium lines or statement receipt exist',
    );
    await expect(office.getByText(/statement receipt/i)).toBeVisible();
  });

  test('Prices are per dozen with the total beside them, quantities are whole dozens within the batch, and a grade with no buyer reads "no buyer today", never $0.00.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Prices are unit-labelled on the board (per dozen for eggs when quoted).
    await expect(
      office.getByRole('list', { name: 'Commodity prices' }).first(),
    ).toContainText(/\/[a-z]+/i);
    // Engine authority (stage 3): the canonical table prices B at 10% and C at
    // 28%, and the shell stage prices the same grade again at 0.6/0.5.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const table = await gradeTable(page, sessionId);
      expect(table['B'], 'the canonical B haircut is 10%').toBe(0.1);
      expect(table['C'], 'the canonical C haircut is 28%').toBe(0.28);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: no per-dozen egg price card with a total exists, the quantity is a free number rather than whole dozens bounded by the batch, and a grade with no buyer is not labelled "no buyer today"; F-19-01 multiplies the canonical B 0.9 by the shell stage 0.6, so B pays 0.54',
    );
    await expect(office.getByText(/no buyer today/i)).toBeVisible();
  });

  test('At 360 px the tray and price card have no horizontal overflow, targets are 44 px, and axe is clean with the sale dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });

  test('A test names that the guide premium on the hen-house card equals the premium line on the statement.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await eggsTab(page);
    test.fail(
      true,
      'gap: no housing-guide premium is shown on a hen-house card and no statement premium line exists to compare it with',
    );
    await expect(office.getByText(/guide premium/i)).toBeVisible();
  });
});
