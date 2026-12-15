import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  advanceSession,
  createSession,
  openOffice,
  stopSession,
  turnContext,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * No-op / subsistence control farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Farm summary's day strip with an "idle"
 * card, the Finance desk's settlement ticket, the Integrity desk's score floor,
 * and the Day recap. The idle card explicitly says "nothing done today - the
 * Night still ran".
 *
 * Analysis (Partially supported): advancing is easy and a Night summary (net,
 * postings, work orders) reaches the day recap and boundary receipt, but there
 * is no idle card, no per-posting settlement ticket with once-only markers or
 * order numbers, no upkeep-debt view, no score floor with both NAV bases, no
 * terminal card with the day and liquidation, and the multi-day stepper
 * defaults to 2, so a player who does nothing sees that something happened but
 * not what the farm's own books did.
 */
const prompt = loadPrompt('testing_prompts/10-noop-subsistence-control-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every irreversible or expensive action has a preview and a confirmation (the advance previews its settlement).', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Rest…' }).click();
    const sleep = page.getByRole('dialog', { name: 'Sleep' });
    await expect(sleep).toBeVisible();
    // The advance is confirmed and warns it cannot be undone.
    await expect(sleep.getByText(/a sleep cannot be undone/)).toBeVisible();
    await expect(
      sleep.getByRole('button', { name: /Sleep \d+ days?/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Sleep dialog previews the days simulated and the wake day, but not what the Night will settle - no posting preview, no runway after',
    );
    await expect(sleep.getByText(/will settle|settlement/i)).toBeVisible();
  });

  test('Every phase of every advanced day commits a snapshot with no skipped tick.', async ({
    page,
  }) => {
    const { sessionId } = await createSession(page.request);
    try {
      const before = await turnContext(page.request, sessionId);
      await advanceSession(page.request, sessionId, 'phase');
      const after = await turnContext(page.request, sessionId);
      expect(after.session.phase).not.toBe(before.session.phase);
      expect(after.turnId).not.toBe(before.turnId);
      test.fail(
        true,
        'gap: the turn context publishes no snapshot id or tick count, so a committed snapshot per phase cannot be inspected',
      );
      expect(after as unknown as { snapshotId?: string }).toHaveProperty(
        'snapshotId',
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('Each Night posting appears exactly once, in the documented order.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Obligations')).toBeVisible();
    test.fail(
      true,
      'gap: there is no settlement ticket listing the Night postings once each in their documented order - the Money desk shows obligations without a once-only marker or order number, and the integrity desk says the per-obligation receipt is not published',
    );
    await expect(office.getByText(/each posting once, in order/i)).toBeVisible();
  });

  test('Upkeep debt and its haircut are visible as they accrue.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Equipment fleet summary' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no upkeep-debt view exists with debt points and a haircut - the engine accrues deferred upkeep but the Equipment desk only shows upkeep as a plan line',
    );
    await expect(office.getByText(/haircut/i).first()).toBeVisible();
  });

  test('The bankruptcy reason matches across the dispatcher, the snapshot and the score.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('Bankruptcy')).toBeVisible();
    test.fail(
      true,
      'gap: the Money tab prints one bankruptcy reason inside the ledger card; no snapshot or score reason is shown to compare it with, and there is no day or liquidation summary',
    );
    await expect(
      office.getByText(/matches the snapshot and score/i),
    ).toBeVisible();
  });

  test('The score floor shows both NAV bases and is reproducible for the same seed.', async ({
    page,
  }) => {
    await startFarm(page, { seed: 'ux-score-floor' });
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('NAV residual')).toBeVisible();
    test.fail(
      true,
      'gap: only one reported NAV is shown (and navBasis is not even in FinanceView) - there is no score floor with holding and forced-liquidation bases side by side, and no seed replay control',
    );
    await expect(office.getByText(/forced liquidation/i)).toBeVisible();
  });

  test('The archive closes cleanly.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'History');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('region', { name: 'Run history' })).toBeVisible();
    test.fail(
      true,
      'gap: the History desk lists the run but exposes no archive state, seal or close action to inspect',
    );
    await expect(office.getByText(/archive/i).first()).toBeVisible();
  });

  test('No posting id, phase code or raw tool name appears on the card or ticket; postings read in plain words with their order number.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Obligations')).toBeVisible();
    test.fail(
      true,
      'gap: no settlement ticket renders postings in plain words with their order number',
    );
    await expect(office.getByText('Settlement ticket')).toBeVisible();
  });

  test('The day advance is bounded to the season and defaulted to 1, and every money figure is unit-labelled and tabular.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Rest…' }).click();
    const sleep = page.getByRole('dialog', { name: 'Sleep' });
    await expect(sleep).toBeVisible();
    await expect(sleep.getByText(/wake on day \d+/)).toBeVisible();
    await expect(
      sleep.getByRole('button', { name: 'One day more' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the multi-day stepper opens at 2 days, not 1 (day-clock.tsx initialises days to 2); the season bound is only shown once it is pinned',
    );
    await expect(sleep.getByText(/^1 day$/)).toBeVisible();
  });

  test('The day advance is bounded to the season and defaulted to 1, and every money figure is unit-labelled and tabular. - money figures', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/\$\d/).first()).toBeVisible();
    await expect(office.locator('.tabular-nums').first()).toBeVisible();
  });

  test('Each ticket row is marked once-only with its order, and an uncomputed value reads "unavailable" or "pending", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Obligations')).toBeVisible();
    test.fail(
      true,
      'gap: there is no ticket row with a once-only marker and order number',
    );
    await expect(office.getByText(/once-only/i).first()).toBeVisible();
  });

  test('The advance shows the expected settlement and runway after before it is confirmed, and the ticket stays until dismissed.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Rest…' }).click();
    const sleep = page.getByRole('dialog', { name: 'Sleep' });
    await expect(sleep).toBeVisible();
    await expect(sleep.getByText(/wake on day \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: the Sleep dialog explains the boundary in prose only - no expected settlement with last known amounts and no cash runway after, and no ticket stays until dismissed',
    );
    await expect(sleep.getByText(/runway/i)).toBeVisible();
  });

  test('The idle card and ticket are keyboard-complete, 360 px overflow-free, and axe-clean. - sleep dialog', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Rest…' }).click();
    const sleep = page.getByRole('dialog', { name: 'Sleep' });
    await expect(sleep).toBeVisible();
    const cancel = sleep.getByRole('button', { name: 'Cancel' });
    await cancel.focus();
    await expect(cancel).toBeFocused();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await cancel.click();
    await expect(sleep).toBeHidden();
  });

  test('The idle card and ticket are keyboard-complete, 360 px overflow-free, and axe-clean. - idle card', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByRole('button', { name: /Next phase/ })).toBeVisible();
    test.fail(
      true,
      'gap: no idle card exists on the day strip, so there is nothing to say "nothing done today - the Night still ran"',
    );
    await expect(page.getByText(/You did nothing today/i)).toBeVisible();
  });
});
