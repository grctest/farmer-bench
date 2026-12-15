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
 * Tile drainage system - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a `Drainage` chip on wet field cards, a
 * Drainage detail screen, suggestion cards ("Field 4 stays wet - install tile
 * drainage?"), journal and inbox.
 *
 * Analysis (Partially supported): the Water & Energy desk already has a
 * per-field drainage table with water-filled pore space, ponded depth, tile
 * installed and condition, the effective mm/day, retention, outlet state and
 * trafficability with its reason, plus a blowout badge, drainage records,
 * infrastructure watch rows, and the install/repair/status/outlet tools; but
 * installation has no wizard and silently ignores spacing, depth and
 * coefficient, there is no price-per-acre preview, no blowout banner with
 * `Repair now`, no waterlogging band word, and annual maintenance is charged
 * automatically rather than paid or deferred.
 */
const prompt = loadPrompt('plan-prompt/water-06-tile-drainage-system.md');

/** Open the Water & Energy desk on its Drainage card. */
async function openDrainage(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Water & Energy');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByText('Per field · engine drainage facts'),
  ).toBeVisible();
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
  test('A student can install drainage on a wet field and see the field dry without reading JSON or a tool name.', async ({
    page,
  }) => {
    const office = await openDrainage(page);
    // The card already speaks in plain words: pore space and ponding.
    await expect(
      office.getByRole('columnheader', { name: 'Pore space' }),
    ).toBeVisible();
    await expect(office.getByRole('columnheader', { name: 'Ponded' })).toBeVisible();
    test.fail(
      true,
      'gap: the Drainage card is a read-only table of engine facts - there is no install wizard, no proposal and no before/after drying progress line to watch',
    );
    await expect(
      office.getByRole('region', { name: /Install tile drainage/i }),
    ).toBeVisible();
  });

  test('The install price per acre, total and days are previewed and confirmed.', async ({
    page,
  }) => {
    const office = await openDrainage(page);
    // The effective drainage speed is published per field, in mm/day.
    await expect(
      office.getByRole('columnheader', { name: 'Effective' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no installation offer exists on the desk - the 95,000¢/acre price appears only in the dry-run details and the deal summary has no install_tile case, so nothing previews total or days',
    );
    await expect(office.getByText(/¢\/acre/).first()).toBeVisible();
    await expect(office.getByText(/days? to (workable|install)/i)).toBeVisible();
  });

  test('Invalid spacing, depth or coefficient is refused inline with the valid range.', async ({
    page,
  }) => {
    const office = await openDrainage(page);
    test.fail(
      true,
      'gap: install_tile silently ignores spacing, depth and coefficient (it returns them as ignoredArgs), so there is no inline refusal and no visible valid range',
    );
    await expect(office.getByRole('spinbutton', { name: /Spacing/i })).toBeVisible();
    await expect(office.getByText(/must be between/i)).toBeVisible();
  });

  test('A second installation on the same field is refused clearly.', async ({
    page,
  }) => {
    const office = await openDrainage(page);
    // The Tile column already says whether a field is tiled.
    await expect(office.getByRole('columnheader', { name: 'Tile' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no installation action on the desk, so the "already has tile drainage" refusal is not reachable from a player surface',
    );
    await expect(office.getByText(/already has tile drainage/i)).toBeVisible();
  });

  test('Waterlogging and trafficability change after installation and are shown with numbers.', async ({
    page,
  }) => {
    const office = await openDrainage(page);
    // Ponded depth and traffic words are published; the band word is not.
    await expect(office.getByRole('columnheader', { name: 'Traffic' })).toBeVisible();
    await expect(office.getByText(/trafficable/i).first()).toBeVisible();
    await expect(
      office.getByText(/Waterlogging band: Not published/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: nothing can be installed, and the card itself says the waterlogging band is not published; trafficability is a word whose reason lives in a hover title, with no before/after numbers',
    );
    await expect(
      office.getByRole('columnheader', { name: /Waterlogging/i }),
    ).toBeVisible();
  });

  test('Condition decay and annual maintenance are visible and posted once.', async ({
    page,
  }) => {
    const office = await openDrainage(page);
    // Condition shows only when the engine publishes it for an asset.
    await expect(office.getByText('Condition').first()).toBeVisible({
      timeout: 2_000,
    });
    test.fail(
      true,
      'gap: annual maintenance posts automatically at Night on day 1 - there is no maintenance card, due badge, Pay or Defer, and no decay line',
    );
    await expect(
      office.getByRole('button', { name: /Pay.*maintenance/i }),
    ).toBeVisible();
    await expect(office.getByRole('button', { name: /Defer/i })).toBeVisible();
  });

  test('A blowout cuts drainage visibly and can be repaired with a price shown first.', async ({
    page,
  }) => {
    const office = await openDrainage(page);
    // Effective drainage is published per field, so a drop would be visible.
    await expect(
      office.getByRole('columnheader', { name: 'Effective' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a blowout is a badge, not an emergency - no coefficient drop ("12 → 1.8 mm/day"), no repair price before commit and no Repair now on the card',
    );
    await expect(
      office.getByRole('button', { name: /Repair (now|blowout)/i }),
    ).toBeVisible();
    await expect(office.getByText(/mm\/day.*→.*mm\/day/)).toBeVisible();
  });

  test('A blocked outlet is visible with an unblock action.', async ({
    page,
  }) => {
    const office = await openDrainage(page);
    // The outlet state is a read-only word in its column.
    await expect(office.getByRole('columnheader', { name: 'Outlet' })).toBeVisible();
    test.fail(
      true,
      'gap: the outlet column only prints blocked/open/none as a word; the block/unblock verb lives in a separate specialist form, not on the card',
    );
    const outletRow = office.getByRole('row').filter({ hasText: /blocked/i }).first();
    await expect(outletRow.getByRole('button', { name: /Unblock/i })).toBeVisible();
  });

  test('Irrigation plus blocked drainage compounds, and the UI says so.', async ({
    page,
  }) => {
    const office = await openDrainage(page);
    await expect(office.getByRole('columnheader', { name: 'Retention' })).toBeVisible();
    test.fail(
      true,
      'gap: the card shows retention and outlet state separately and never explains that irrigation and drainage share the same soil water, so the double hit is invisible',
    );
    await expect(
      office.getByText(/blocked outlet.*(irrigation|compounds)/i),
    ).toBeVisible();
  });

  test('The result appears in the journal/inbox and a rejected action changes nothing.', async ({
    page,
  }) => {
    await startFarm(page);
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const outcome = await submitAndSettle(page, sessionId, [
        { name: 'irrigate_field', args: { field_id: 'F-999', mm: 12 } },
      ]);
      expect(
        outcome.ok,
        'irrigating a field that does not exist is refused',
      ).toBe(false);
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a refused pass leaves cash unchanged',
      ).toBe(cashBefore);
    } finally {
      await stopSession(request, sessionId);
    }
    await openTray(page, 'Journal');
    const turns = page.getByRole('region', { name: /Journal turns/ });
    await expect(turns).toBeVisible();
    test.fail(
      true,
      'gap: the read-only Drainage card produces no drainage event, so the journal holds no drainage receipt to inspect',
    );
    await expect(turns.getByText('Tile drainage receipt')).toBeVisible();
  });

  test('No raw tool name, JSON or field id appears on a player surface; the field is a labelled picker and ids live only in hover titles.', async ({
    page,
  }) => {
    const office = await openDrainage(page);
    test.fail(
      true,
      'gap: the drainage table names the field by its raw id in mono text, and the tool form\'s field picker is a bare id list rather than a named picker with acres and wetness',
    );
    await expect(office.getByRole('combobox', { name: /Field/i })).toBeVisible();
  });

  test('Spacing, depth and coefficient are bounded with the valid range visible, unit-labelled and defaulted; a test names that an out-of-range value is refused inline without losing the other inputs.', async ({
    page,
  }) => {
    const office = await openDrainage(page);
    test.fail(
      true,
      'gap: no spacing, depth or coefficient input exists with a valid range, a unit chip or a validated default - the engine bounds are unreachable from install_tile',
    );
    await expect(office.getByRole('spinbutton', { name: /Spacing/i })).toBeVisible();
    await expect(office.getByRole('spinbutton', { name: /Depth/i })).toBeVisible();
    await expect(
      office.getByRole('spinbutton', { name: /Coefficient/i }),
    ).toBeVisible();
    await expect(office.getByText(/m\/day|mm\/day/).first()).toBeVisible();
  });

  test('The install wizard ends on a receipt with the per-acre price, total and days; the deal line is on the confirm button.', async ({
    page,
  }) => {
    await openDrainage(page);
    test.fail(
      true,
      'gap: there is no install wizard, no receipt with the per-acre price, total and days, and no deal line on a confirm button',
    );
    await expect(
      page.getByRole('region', { name: /Install receipt/i }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: /acres.*¢\/acre.*¢.*days/i }),
    ).toBeVisible();
  });

  test('A blocked outlet or cold soil is refused with a visible reason and a next action; a test names the blocked-outlet case.', async ({
    page,
  }) => {
    const office = await openDrainage(page);
    test.fail(
      true,
      'gap: a blocked outlet prints no reason sentence and offers no "Unblock outlet" next action; the frozen-ground refusal is only a tool error and cold soil is not surfaced at all',
    );
    await expect(office.getByText(/outlet blocked.*drainage reduced/i)).toBeVisible();
    await expect(
      office.getByRole('button', { name: /Unblock outlet/i }),
    ).toBeVisible();
  });

  test('At 360 px the wizard has no horizontal overflow, 44 px targets and axe is clean with the wizard and blowout banner open.', async ({
    page,
  }) => {
    await openDrainage(page);
    // The desk itself reflows at a phone width.
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no install wizard and no blowout banner to open; only the read-only office card exists',
    );
    await axeClean(page, { dialog: true });
    await expect(
      page.getByRole('dialog', { name: /Install tile drainage/i }),
    ).toBeVisible();
  });
});
