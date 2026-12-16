import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openOffice,
  openTray,
  sessionDetail,
  stopSession,
  submitTurn,
  turnContext,
  type CallSpec,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Weed-tool ladder and resistance - gameplay UX prompt
 *
 * Where it appears (Guided Farm): `Resistance` chip on field cards, a
 * Resistance detail card, a spray warning in the action dialog, journal and
 * inbox.
 *
 * Analysis (Partially supported): a persisted same-mode resistance factor is
 * shown on the field card, in a resistance card and in the protection
 * comparison, and the engine refuses a spray at the resistance limit, but the
 * spray dialog shows none of the three warnings, the dose is not bounded by
 * the product label, no mode is chosen as a control, and the lock banner and
 * advisory projection are absent.
 *
 * Results (prompt_results/entity-readiness/weeds/weed-resistance): overall
 * partially functional; findings 0 critical, 0 high, 1 medium, 2 low -
 * projectResistanceTrajectory has no caller (WR-01), the persisted stamp is
 * unvalidated (WR-02) and efficacy caps at 0.5 while the gate blocks at 0.9
 * (WR-03).
 */
const prompt = loadPrompt('plan-prompt/weed-03-weed-resistance.md');

/** Open the Farm office on the Pest desk's resistance card. */
async function openResistance(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Pests');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Resistance history')).toBeVisible();
  return office;
}

/** Open the Farm office on the Crop desk's pass planner. */
async function openPassPlanner(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Crops');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Stone and weed pass planner')).toBeVisible();
  return office;
}

/**
 * Submit one turn through the API and wait for it to settle. The turn
 * endpoint answers before the engine finishes, so the next turn id is the
 * signal that the receipt exists.
 */
async function submitAndSettle(
  page: Page,
  sessionId: string,
  calls: readonly CallSpec[],
): Promise<{ readonly ok?: boolean; readonly code?: string }> {
  const before = await turnContext(page.request, sessionId);
  await submitTurn(page.request, sessionId, calls);
  await expect
    .poll(async () => (await turnContext(page.request, sessionId)).turnId, {
      timeout: 30_000,
    })
    .not.toBe(before.turnId);
  const detail = await sessionDetail(page.request, sessionId);
  const inbox = (detail.inbox ?? []) as readonly {
    readonly ok?: boolean;
    readonly code?: string;
  }[];
  return inbox[inbox.length - 1] ?? {};
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can control weeds and see resistance change without reading JSON or a tool name.', async ({
    page,
  }) => {
    const office = await openResistance(page);
    await expect(office.getByText('Resistance history')).toBeVisible();
    test.fail(
      true,
      'gap: the resistance card is read-only and no weeding pass can be run from it, so resistance never changes in front of the player',
    );
    await expect(
      office.getByRole('button', { name: /Mechanical weeder/i }),
    ).toBeVisible();
  });

  test('Each ladder tool shows cost, hours and resistance effect before use.', async ({
    page,
  }) => {
    const office = await openPassPlanner(page);
    // The mechanical options exist as pass buttons today.
    await expect(office.getByRole('button', { name: 'Weeder' }).first()).toBeVisible();
    await expect(office.getByRole('button', { name: 'Row hoe' }).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no ladder table - the mechanical options are buttons here and the spray is a separate drawer, so no row carries cost per acre, hours or a resistance effect side by side',
    );
    await expect(
      office.getByRole('row', { name: /Mechanical weeder.*¢\/acre.*h/i }),
    ).toBeVisible();
  });

  test('A same-mode streak is warned about before the spray.', async ({
    page,
  }) => {
    const office = await openResistance(page);
    await expect(office.getByText('Resistance history')).toBeVisible();
    test.fail(
      true,
      'gap: no spray dialog warns about a same-mode streak - the resistance history only counts past uses per mode, after the fact',
    );
    await expect(office.getByText(/Same mode 3 times in a row/i)).toBeVisible();
    await expect(
      office.getByRole('button', { name: /Choose another mode/i }),
    ).toBeVisible();
  });

  test('Under-dosing and tank-mix conflicts are warned about with a fix.', async ({
    page,
  }) => {
    const action = await openAction(page, 'spray');
    await expect(action.getByText('(L/ac)')).toBeVisible();
    test.fail(
      true,
      'gap: the rate input has min 0 and no label maximum or default, and the tank-mix ids are a plain optional input - neither warning chip nor its fix is shown; results: a same-mode streak of 2+ adds 0.1 x (streak - 1), under-dosing adds 0.15 and a tank-mix conflict 0.05, all clamped 0..1 (stage-2)',
    );
    await expect(action.getByText(/Under-dose/i)).toBeVisible();
    await expect(action.getByText(/Tank-mix conflict/i)).toBeVisible();
    await expect(action.getByRole('button', { name: /Set the label dose/i })).toBeVisible();
  });

  test('A mode at the limit is locked out with an alternative shown.', async ({
    page,
  }) => {
    const office = await openResistance(page);
    await expect(office.getByText('Resistance history')).toBeVisible();
    test.fail(
      true,
      'gap: the resistance limit is only an engine refusal (RESISTANCE_LIMIT at 0.9) - no lock banner and no alternative mode or mechanical tool is offered beside a locked mode; results: efficacy saturates at resistance 0.5 while the hard block is 0.9, so the 0.5..0.9 band changes nothing (WR-03)',
    );
    await expect(office.getByText(/This mode is at its resistance limit/i)).toBeVisible();
    await expect(
      office.getByRole('button', { name: /Choose another mode/i }),
    ).toBeVisible();
  });

  test('Resistance persists visibly into the next season.', async ({ page }) => {
    const office = await openResistance(page);
    await expect(office.getByText('Resistance history')).toBeVisible();
    test.fail(
      true,
      'gap: the persisted factor is shown as one current number per field - nothing marks a season boundary, draws a trend or shows the factor carried into the next season; results: the factor is rebuilt from prior-year and current-year orders with the streak reset at the year boundary, and the mechanical stamp persists unvalidated (WR-02)',
    );
    await expect(office.getByText(/carried into next season/i)).toBeVisible();
  });

  test('The projection is labelled as advisory.', async ({ page }) => {
    const office = await openResistance(page);
    await expect(office.getByText('Resistance history')).toBeVisible();
    test.fail(
      true,
      'gap: there is no projection panel at all, so nothing is labelled advisory; results: projectResistanceTrajectory exists but has no caller in src/ (WR-01) - the settled factor is rebuilt from work orders by fieldMoaResistance, which never imports the projection',
    );
    await expect(office.getByText('Advisory projection')).toBeVisible();
  });

  test('The result appears in the journal/inbox and a rejected spray changes nothing.', async ({
    page,
  }) => {
    await startFarm(page);
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const outcome = await submitAndSettle(page, sessionId, [
        {
          name: 'spray_field',
          args: { field_id: 'F-999', product_id: 'glyphosate', rate_l_ac: 1 },
        },
      ]);
      expect(outcome.ok, 'spraying a field that does not exist is refused').toBe(
        false,
      );
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a rejected spray spends nothing',
      ).toBe(cashBefore);
    } finally {
      await stopSession(request, sessionId);
    }
    await openTray(page, 'Journal');
    const turns = page.getByRole('region', { name: /Journal turns/ });
    await expect(turns).toBeVisible();
  });

  test('No raw tool name, JSON or mode code appears on a player surface; the product and mode are named picks and ids live only in hover titles.', async ({
    page,
  }) => {
    const office = await openResistance(page);
    await expect(office.getByText('Resistance history')).toBeVisible();
    test.fail(
      true,
      'gap: the resistance tables print engine mode codes and product ids as their labels, and no product or mode picker exists',
    );
    await expect(office.getByRole('combobox', { name: /Mode/i })).toBeVisible();
  });

  test('The dose is bounded by the label, unit-labelled and defaulted to the label dose; a test names that an under-dose keeps its warning until fixed.', async ({
    page,
  }) => {
    const action = await openAction(page, 'spray');
    // The unit chip is there...
    await expect(action.getByText('(L/ac)')).toBeVisible();
    // ...but the bound and the default are not.
    const rate = action.getByRole('spinbutton', { name: /rate/i }).first();
    await expect(rate).toHaveAttribute('min', '0');
    await expect(rate).not.toHaveAttribute('max', /./);
    test.fail(
      true,
      'gap: the dose input has min 0, no label maximum and no label-dose default, and no under-dose warning exists to keep until fixed',
    );
    await expect(
      action.getByRole('spinbutton', { name: /Dose/i }),
    ).toBeVisible();
  });

  test('The spray ends on a receipt with the resistance before -> after per mode; the resistance rise is in the deal line on the confirm button.', async ({
    page,
  }) => {
    const action = await openAction(page, 'spray');
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(
      action.getByRole('button', { name: /^(Do it|Run check)$/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the deal summary has no spray branch and the generic receipt has no resistance lines - no before -> after per mode is shown, on the button or in the receipt',
    );
    await expect(
      action.getByRole('button', { name: /resistance .*->/i }),
    ).toBeVisible();
  });

  test('A locked mode states the limit and keeps its alternatives one press away; a test names the lock banner.', async ({
    page,
  }) => {
    const office = await openResistance(page);
    await expect(office.getByText('Resistance history')).toBeVisible();
    test.fail(
      true,
      'gap: the lock banner does not exist - the card says the spray gate is not published, and no mode is shown locked with alternatives beside it',
    );
    await expect(
      office.getByText(/This mode is at its resistance limit/i),
    ).toBeVisible();
    await expect(
      office.getByRole('button', { name: /Choose another mode|mechanical/i }),
    ).toBeVisible();
  });

  test('At 360 px the spray dialog has no horizontal overflow, 44 px targets and axe is clean.', async ({
    page,
  }) => {
    const action = await openAction(page, 'spray');
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no mode list, tank-mix chips or warning chips in the spray dialog, and its footer buttons are size="sm" (28 px), below the 44 px target',
    );
    await axeClean(page, { dialog: true });
    await expect(action.getByRole('region', { name: /Resistance card/i })).toBeVisible();
  });
});
