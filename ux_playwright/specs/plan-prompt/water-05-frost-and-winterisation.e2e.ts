import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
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
 * Frost protection, winterisation and burst pipe - gameplay UX prompt
 *
 * Where it appears (Guided Farm): `Frost watch` card in the Weather group when
 * a cold night is forecast, `Water` card winterisation countdown from late
 * summer, a burst banner on the Water card and affected field cards, journal
 * and inbox.
 *
 * Analysis (Partially supported): the Water & Energy desk shows tonight's low,
 * a freeze-risk badge, the day-280 winterisation deadline, an overdue count,
 * per-field rows, a checklist with a progress gauge, the repair-window line
 * and a burst banner with a repair action, and frost protection is a real
 * priced tool with a four-arm nightly cap and a Night result notice; but there
 * is no at-risk field list, no protection dialog or capacity meter, no morning
 * frost report, no pre-deadline countdown, no line-level winterisation and no
 * frost history.
 *
 * Results (prompt_results/entity-readiness/water/frost-and-winterisation):
 * overall partially functional; the burst money path is fully functional, with
 * findings 0 critical, 0 high, 1 medium and 9 low - the frost guard and hazard
 * observability retain the gaps (FW-01, FW-06, FW-09).
 */
const prompt = loadPrompt('plan-prompt/water-05-frost-and-winterisation.md');

/** Open the Water & Energy desk and return the office dialog. */
async function openFrostWatch(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Water & Energy');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Frost watch & winterisation')).toBeVisible();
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
  test('A student can protect a field from frost during the tutorial without reading JSON or a tool name.', async ({
    page,
  }) => {
    const office = await openFrostWatch(page);
    // The card already speaks in plain words: tonight's low in °C.
    await expect(office.getByText(/Tonight .*°C/)).toBeVisible();
    await expect(office.getByText('manage_water_ops')).toHaveCount(0);
    test.fail(
      true,
      'gap: the Frost watch card is a status block, not a decision - it lists no field at risk, offers no protection control and prices nothing, and the only arming path is the raw manage_water_ops form with action frost',
    );
    await expect(
      office.getByRole('button', { name: /Protect from frost/i }),
    ).toBeVisible();
  });

  test('The forecast, the fields at risk and the cost are shown before confirming.', async ({
    page,
  }) => {
    const office = await openFrostWatch(page);
    // The forecast minimum is published beside tonight's low.
    await expect(office.getByText(/forecast .*°C/)).toBeVisible();
    test.fail(
      true,
      "gap: only tonight's and the forecast low are shown - there is no fields-at-risk list with crop, stage and hardiness, no protection cost and no confirm step",
    );
    await expect(office.getByText(/fields? at risk/i)).toBeVisible();
    await expect(office.getByText(/per field/i)).toBeVisible();
  });

  test('Protection capacity per night is visible and enforced.', async ({
    page,
  }) => {
    const office = await openFrostWatch(page);
    // The four-arm cap is enforced inside the invocation and echoed in the
    // receipt data; no surface shows it before spending.
    await expect(office.getByText(/arms selected|arms left|of 4 arms/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the nightly cap is only enforced inside the invocation and echoed in the receipt data - no surface shows "selected of available" or how many fields can still be protected tonight; results: MAX_FROST_ARMS_PER_NIGHT is 4 (stage-07) and the arm id is not unique per arm (FW-04)',
    );
    await expect(
      office.getByText(/you can protect \d+ of \d+ fields tonight/i),
    ).toBeVisible();
  });

  test('The morning report says which fields were protected and which were hit.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await page.getByRole('button', { name: /^notices/ }).click();
    await expect(page.getByRole('region', { name: 'Journal notices' })).toBeVisible();
    test.fail(
      true,
      'gap: the Night outcome is one notice line ("Frost protection on F-3: survival 0.70"), not a per-field report comparing protected, untouched and hit fields; results: frostProtectionOutcome caps survival at 0.85 (severe) or 0.70, and FW-02 multiplies the guard factor into thermal quality even on nights that never froze',
    );
    await expect(page.getByText(/Morning frost report/i)).toBeVisible();
  });

  test('Winterisation has a visible deadline, a checklist and a receipt.', async ({
    page,
  }) => {
    const office = await openFrostWatch(page);
    await expect(office.getByText(/Winterise by day \d+/)).toBeVisible();
    await expect(office.getByText('Winterisation checklist')).toBeVisible();
    test.fail(
      true,
      'gap: the winterisation panel is a read-only card - there is no "Winterise all" confirm, the 6,000¢ per-field fee is hidden until after the call and no receipt posts the date and cost; results: FW-09 posts the fee at booking, so a cancelled order keeps the charge without the stamp, and FW-01 fires the overdue alert on dryland fields',
    );
    await expect(
      office.getByRole('button', { name: /Winterise all/i }),
    ).toBeVisible();
  });

  test('A burst pipe blocks irrigation, shows its repair window and can be repaired from the banner.', async ({
    page,
  }) => {
    const office = await openFrostWatch(page);
    // No repair action is reachable from the desk today.
    await expect(office.getByRole('button', { name: /Repair now/i })).toHaveCount(0);
    test.fail(
      true,
      'gap: the burst banner depends on a record carrying burst text - burstUntilDay is a field stamp not projected to the desk, the blocked field is not named, and the repair-window countdown appears only when a record happens to carry it; results: FW-06 - the notice claims an emergency repair was posted although only the 65,000¢ bill posted, it names no enabling tool, and no burst alert is emitted',
    );
    const banner = office.getByRole('alert').filter({ hasText: /burst/i });
    await expect(banner.getByText(/irrigation blocked/i)).toBeVisible();
    await expect(banner.getByRole('button', { name: /Repair now/i })).toBeVisible();
  });

  test('Every hazard result appears in the journal and can be inspected.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await expect(page.getByRole('region', { name: /Journal turns/ })).toBeVisible();
    await page.getByRole('button', { name: /^notices/ }).click();
    await expect(page.getByRole('region', { name: 'Journal notices' })).toBeVisible();
    test.fail(
      true,
      'gap: a frost outcome is a notice line with a survival factor, and nothing in the journal opens a per-field hazard report to inspect',
    );
    await expect(page.getByText(/Morning frost report/i)).toBeVisible();
  });

  test('A skipped action is recorded with the accepted risk.', async ({
    page,
  }) => {
    const office = await openFrostWatch(page);
    await expect(office.getByText('Frost watch & winterisation')).toBeVisible();
    test.fail(
      true,
      'gap: skipping protection or accepting the risk is written nowhere - there is no skip action on the card and no accepted-risk record in the journal',
    );
    await expect(office.getByText(/accepted risk/i)).toBeVisible();
  });

  test('A rejected action changes nothing.', async ({ page }) => {
    await startFarm(page);
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const dayBefore = before.context?.session.day;
      const outcome = await submitAndSettle(page, sessionId, [
        { name: 'irrigate_field', args: { field_id: 'F-999', mm: 12 } },
      ]);
      expect(outcome.ok, 'irrigating a field that does not exist is refused').toBe(
        false,
      );
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a refused water operation posts no cost',
      ).toBe(cashBefore);
      expect(after.context?.session.day, 'no day passes on a refusal').toBe(
        dayBefore,
      );
      expect(
        outcome.code,
        'the refusal carries a specific code',
      ).toBeTruthy();
      expect(
        after.context?.session.phase,
        'a refusal leaves the phase unchanged',
      ).toBe(before.context?.session.phase);
    } finally {
      await stopSession(request, sessionId);
    }
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Frost watch & winterisation')).toBeVisible();
  });

  test('No raw tool name, JSON or line id appears on a player surface; winterisation lines are human-named and ids live only in hover titles.', async ({
    page,
  }) => {
    const office = await openFrostWatch(page);
    // No engine tool name is printed on the desk itself.
    await expect(
      office.getByText(/manage_water_ops|winterise_irrigation/),
    ).toHaveCount(0);
    test.fail(
      true,
      'gap: winterisation rows print the raw line id in mono text as their lead label; lines are not human-named and the ids are not confined to hover titles',
    );
    const lines = office.getByRole('region', { name: /Winterisation lines/i });
    await expect(lines).toBeVisible();
    await expect(lines.getByText(/yard hydrant|pivot 1|field line 3/i)).toBeVisible();
  });

  test("The protection dialog is bounded by tonight's capacity and ends on a receipt with the cost each and the capacity left.", async ({
    page,
  }) => {
    await openFrostWatch(page);
    test.fail(
      true,
      'gap: there is no protection dialog at all - no capacity bound, no cost each and no receipt with capacity left',
    );
    const protection = page.getByRole('dialog', { name: /Frost protection/i });
    await expect(protection).toBeVisible();
    await expect(protection.getByText(/\d+ of \d+ arms/i)).toBeVisible();
    await expect(protection.getByText(/capacity left/i)).toBeVisible();
    await expect(protection.getByText(/¢.*each/i)).toBeVisible();
  });

  test('The expected loss reduction is labelled as expected and the morning report reconciles it field by field; a test names that a hit field is never reported as protected.', async ({
    page,
  }) => {
    const office = await openFrostWatch(page);
    test.fail(
      true,
      'gap: no expected-loss figure and no morning report exist, so nothing is labelled expected or reconciled field by field; results: FW-02 applies the guard survival factor on warm nights too, so the promised reduction cannot reconcile against what happened',
    );
    const report = office.getByRole('region', { name: /Morning frost report/i });
    await expect(report.getByText(/expected .*loss/i)).toBeVisible();
    const hit = report.getByRole('row', { name: /hit/i }).first();
    await expect(hit).toBeVisible();
    await expect(hit, 'a hit field is never reported as protected').not.toContainText(
      /protected/i,
    );
  });

  test('A disabled field checkbox states its reason in text; a test names the capacity-full case.', async ({
    page,
  }) => {
    const office = await openFrostWatch(page);
    test.fail(
      true,
      'gap: there are no per-field checkboxes, so the capacity-full disabled state and its reason text do not exist',
    );
    const boxes = office.getByRole('checkbox', { name: /field/i });
    await expect(boxes.first()).toBeVisible();
    await expect(boxes.last()).toBeDisabled();
    await expect(office.getByText(/no arms left tonight/i)).toBeVisible();
  });

  test('At 360 px the dialogs have no horizontal overflow, 44 px targets and axe is clean with the frost dialog and burst banner open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Frost watch & winterisation')).toBeVisible();
    // The desk itself reflows at a phone width.
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no frost protection dialog and no burst banner to open; only the read-only office card exists',
    );
    await axeClean(page, { dialog: true });
    await expect(page.getByRole('dialog', { name: /Frost protection/i })).toBeVisible();
  });
});
