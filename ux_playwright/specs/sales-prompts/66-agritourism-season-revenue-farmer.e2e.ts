import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openTray,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Agritourism season revenue - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an Agritourism card; an Offerings calendar;
 * a Day-of-Event checklist; a host dialog; a policy banner; an event history.
 *
 * Analysis (Not supported): the engine can already host a seasonal event with
 * a per-head price, a season window, a headcount cap, a non-crop liability gate
 * above 20 guests, a standing-scaled gross, a separate labour posting and a
 * persisted event record, and a `Host an event` action exists in the catalog;
 * but the dashboard shows no offerings, no calendar, no policy status, no
 * preview of gross or labour and no event history, the offering field is a
 * free-text id, and the recorded events are carried in an untyped slice
 * nothing renders.
 *
 * Results (prompt_results/agent-sales-readiness-v2/agritourism-season-revenue-farmer):
 * partial - the action is real, gated and posts cash; findings 0 high, 2 medium,
 * 2 low - the standing curve is forked and reads neighbours[0] with a 100
 * default (F66-01), the cover check omits the policy year context so a lapsed
 * policy can read active (F66-02), the enterprise status does not disclose the
 * gates (F66-03) and an omitted headcount silently hosts one head (F66-04).
 */
const prompt = loadPrompt('sales-prompts/66-agritourism-season-revenue-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can host an event without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'agritourism');
    // The host form is real, with an offering and a headcount.
    await expect(action.getByLabel('Offering')).toBeVisible();
    await expect(action.getByRole('spinbutton', { name: /heads|headcount/i })).toBeVisible();
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    // But the offering is a free-text engine id, not a named row.
    await expect(action.getByText(/per guest|\$\d+ per/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the offering is typed as an engine id (u_pick, farm_tours, ...) with no label, season, capacity or price per guest to read',
    );
    await expect(action.getByText(/per guest/i)).toBeVisible();
  });

  test('Out-of-season offerings and over-limit headcounts are refused with the reason and the fix.', async ({
    page,
  }) => {
    // Through the API: an out-of-season offering is refused with a code and no
    // cash moves.
    const request = page.request;
    const { sessionId } = await createSession(request);
    let refusalCode = '';
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const result = await submitTurn(request, sessionId, [
        { name: 'offer_agritourism', args: { offeringId: 'u_pick', heads: 1 } },
      ]);
      expect(result.ok, 'an out-of-season event is refused').toBe(false);
      refusalCode = result.code;
      expect(refusalCode).toMatch(/OUT_OF_SEASON|INSURANCE_REQUIRED|CAPACITY/);
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a refused event leaves cash unchanged',
      ).toBe(cashBefore);
    } finally {
      await stopSession(request, sessionId);
    }
    // In the dialog the refusal is the raw-code sentence, with no fix button.
    await startFarm(page);
    const action = await openAction(page, 'agritourism');
    await action.getByLabel('Offering').fill('u_pick');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    await expect(action.getByText(/out of season|insurance|capacity/i)).toBeVisible();
    test.fail(
      true,
      'gap: the refusal names the code but offers no fix - there is no "See other offerings", "Get covered" or "Reduce headcount" card, and the season window and 20-guest policy threshold are never shown before submission',
    );
    await expect(action.getByRole('button', { name: /see other offerings|get covered|reduce/i })).toBeVisible();
  });

  test('The non-crop policy requirement is visible before the player sets a large headcount.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'agritourism');
    // No policy banner or status anywhere in the dialog.
    await expect(action.getByText(/policy/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: F66-02 (Medium) - the 20-guest gate and the $250/head liability are engine rules, the non-crop policy is not even in the action catalog, no policy status is projected, and the cover check omits the year context so a lapsed policy can read active',
    );
    await expect(action.getByText(/policy/i).first()).toBeVisible();
  });

  test('Gross revenue and labour are shown as separate numbers before and after the event.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'agritourism');
    // The tool returns revenueCents only; labour is a second ledger line the
    // UI never separates.
    await expect(action.getByText(/labour/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: gross and labour post as two ledger lines but the receipt shows only the gross - no labour estimate and no net before or after the event',
    );
    await expect(action.getByText(/labour/i).first()).toBeVisible();
  });

  test("Standing's effect on gross is explained in one sentence.", async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'agritourism');
    await expect(action.getByText(/standing/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: F66-01 (Medium) - the standing factor scales the gross in the engine but is never shown or explained in the dialog, and it is a forked curve read from neighbours[0] with a 100 default instead of the published community multiplier',
    );
    await expect(action.getByText(/standing/i).first()).toBeVisible();
  });

  test('The event result appears in the journal/inbox and event history.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    // The journal keeps the result...
    await expect(page.getByRole('region', { name: /Journal turns/ })).toBeVisible();
    // ...but no event history surface exists.
    test.fail(
      true,
      'gap: the persisted event record is carried in an untyped slice that no desk renders - there is no event history row with guests, gross, labour, standing change and net',
    );
    await expect(page.getByText(/event history/i).first()).toBeVisible();
  });

  test('A refused event leaves cash and standing unchanged.', async ({ page }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const result = await submitTurn(request, sessionId, [
        { name: 'offer_agritourism', args: { offeringId: 'u_pick', heads: 1 } },
      ]);
      expect(result.ok, 'the event is refused').toBe(false);
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a refused event leaves cash unchanged',
      ).toBe(cashBefore);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('No raw tool name, JSON or offering id appears on the card or host dialog; offerings are named by their season and price per guest.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'agritourism');
    // The offering field is free text keyed by the engine id.
    await expect(action.getByLabel('Offering')).toBeEditable();
    test.fail(
      true,
      'gap: the offering is a free-text engine id with no named option list carrying its season and price per guest',
    );
    await expect(
      action.getByRole('combobox', { name: /offering/i }),
    ).toBeVisible();
  });

  test('Every number is bounded and unit-labelled: headcount is whole and capped by capacity, and gross, labour and net carry $ with an "(estimate)" tag before the event.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'agritourism');
    const heads = action.getByRole('spinbutton', { name: /heads|headcount/i });
    // A plain integer with min 1 and no max.
    await expect(heads).toHaveAttribute('min', '1');
    expect(await heads.getAttribute('max'), 'no capacity bound').toBeNull();
    test.fail(
      true,
      'gap: headcount has no maximum or default, and no gross, labour or net figure is shown with $ and an "(estimate)" tag before the event',
    );
    await expect(action.getByText(/estimate/i).first()).toBeVisible();
  });

  test('Current state sits beside the choice: policy status, season window and expected crowd are visible while the headcount changes.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'agritourism');
    await expect(action.getByText(/season window|policy status/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: neither the season window, the policy status nor an expected crowd is shown while the headcount is set',
    );
    await expect(action.getByText(/season window|policy status/i).first()).toBeVisible();
  });

  test('The host dialog ends in an in-dialog receipt with gross, labour and net as separate lines.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'agritourism');
    await action.getByLabel('Offering').fill('u_pick');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    // A receipt comes back, but with one cents line (or a refusal).
    await expect(action.getByText(/Receipt|That did not go through/)).toBeVisible();
    test.fail(
      true,
      'gap: the receipt keeps four cents keys but the tool returns revenue only - no separate gross, standing bonus, labour and net lines',
    );
    await expect(action.getByText(/labour/i)).toBeVisible();
  });

  test('A 360 px render of the card and host dialog has no horizontal overflow and passes axe with no serious/critical findings.', async ({
    page,
  }) => {
    await startFarm(page);
    await openAction(page, 'agritourism');
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
