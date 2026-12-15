import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { advancePhase, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  batchRollsBack,
  idempotencyConflict,
  phaseLockRefusal,
} from '../../support/probes.ts';

/**
 * Dispatcher / phase-budget stress farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Farm summary's day strip (phase, rounds
 * left), the Journal's call log, the Work orders queue, and the Day recap. The
 * phase lock banner appears wherever a Night action is attempted.
 */
const prompt = loadPrompt('testing_prompts/07-dispatcher-phase-stress-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("The rounds remaining and any lock's clearing phase are always visible in the phase they apply.", async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/\d+ left/).first()).toBeVisible();
    test.fail(
      true,
      "gap: the day strip shows rounds left, but a lock's clearing phase is only printed by the guard strip when an identical-failure lock exists, and nothing shows it in the phase it applies",
    );
    await expect(
      page.getByText(/clears (Morning|Midday|Evening|Night)/).first(),
    ).toBeVisible({ timeout: 1_000 });
  });

  test('A Night mutation is refused with the phase reason, and what still works is listed.', async ({
    page,
  }) => {
    await startFarm(page);
    await phaseLockRefusal(page);
    test.fail(
      true,
      'gap: the engine refusal names the phase, but the Guided Farm lists nothing that still works at Night (reads, previews, advancing)',
    );
    await expect(
      page.getByText(/reads.*previews.*advanc|still work/i).first(),
    ).toBeVisible({ timeout: 1_000 });
  });

  test('A reused call id with different arguments is a conflict, never a stale replay or a double post.', async ({
    page,
  }) => {
    await startFarm(page);
    await idempotencyConflict(page);
  });

  test('A failed batch leaves no applied row and its ticket shows each row.', async ({
    page,
  }) => {
    await startFarm(page);
    await batchRollsBack(page);
    await openTray(page, 'Journal');
    test.fail(
      true,
      'gap: rollback is proven through the API, but the Guided Farm has no batch composer or batch ticket that shows each row queued, applied or rolled back',
    );
    await expect(page.getByText(/batch ticket/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('A sleep request is clamped with the limit shown and the stop day reported.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Rest…' }).click();
    const sleep = page.getByRole('dialog', { name: 'Sleep' });
    await expect(sleep).toBeVisible();
    const more = page.getByRole('button', { name: 'One day more' });
    for (let step = 0; step < 40 && (await more.isEnabled()); step += 1) {
      await more.click();
    }
    await expect(more, 'the sleep length is bounded').toBeDisabled();
    await expect(page.getByText(/wake on day \d+/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the + control stops at the engine bound and the wake day is reported, but the limit itself (30 days, or the days left in the season) is never written unless the season end pins it',
    );
    await expect(page.getByText(/furthest allowed|clamped to/i).first()).toBeVisible(
      { timeout: 1_000 },
    );
  });

  test('Every phase commits a snapshot and transcript even under heavy call volume.', async ({
    page,
  }) => {
    await startFarm(page);
    const current = page.locator('[aria-label="Day phases"] [aria-current="step"]');
    const before = await current.innerText();
    await advancePhase(page);
    await expect(current).not.toHaveText(before);
    await openTray(page, 'Journal');
    await expect(
      page.getByRole('region', { name: /Journal turns/ }),
    ).toBeVisible();
    await page.getByRole('tab', { name: /^Home/ }).click();
    await page.getByRole('button', { name: 'Office', exact: true }).click();
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'History', exact: true }).click();
    await expect(office.getByRole('tablist', { name: 'History sections' })).toBeVisible();
    test.fail(
      true,
      'gap: the phase advance reports no snapshot or transcript commit in the recap, and heavy call volume is not exercised; the History desk only lists committed snapshots when the integrity view loads',
    );
    await expect(office.getByText(/snapshot committed|transcript committed/i).first()).toBeVisible(
      { timeout: 1_000 },
    );
  });

  test('No raw tool name, JSON or bare call id appears in the call log or batch composer; each row reads in farm words with its arguments named.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await expect(
      page.getByRole('region', { name: /Journal turns/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: journal rows carry raw tool names and there is no batch composer; no row reads in farm words with its arguments named',
    );
    await expect(page.getByText(/farm words/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('The rounds meter is a number, the sleep bound is stated before confirm, and an unpublished budget reads "unavailable", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/\d+ left/).first()).toBeVisible();
    test.fail(
      true,
      'gap: rounds show as a number, but the sleep bound is not stated before confirm and an unpublished budget has no "unavailable" label',
    );
    await expect(page.getByText(/furthest allowed/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('The round cost and post-call rounds are visible before the send, and the receipt shows the rounds spent with the outcome.', async ({
    page,
  }) => {
    await startFarm(page);
    const chore = page
      .locator('button[data-game-action]:not([disabled])')
      .first();
    await expect(chore, 'the dock offers an open chore').toBeVisible();
    await chore.click();
    const action = page.getByRole('dialog');
    await expect(action.getByText(/Uses 1 round · \d+ left/)).toBeVisible();
    test.fail(
      true,
      'gap: the dialog header shows the round cost and rounds left before sending, but the receipt stage never repeats the rounds spent beside the outcome',
    );
    await expect(action.getByText(/rounds? spent/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('A rejected row keeps its place in the log with its code and plain sentence, and an interaction test drives Night refusal -> advance -> completion.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await expect(
      page.getByRole('region', { name: /Journal turns/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Night refusal -> advance -> completion path cannot be driven from a fresh farm, and no rejected row with a code and plain sentence exists yet',
    );
    await expect(page.getByText(/rejected/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('The day strip and batch dialog are keyboard-complete, 360 px overflow-free, and axe-clean.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Rest…' }).click();
    const sleep = page.getByRole('dialog', { name: 'Sleep' });
    await expect(sleep).toBeVisible();
    await page.keyboard.press('Escape');
    test.fail(
      true,
      'gap: the Sleep dialog does not close on Escape, and the batch dialog does not exist to check at 360 px or with axe',
    );
    await expect(sleep).toBeHidden({ timeout: 1_000 });
  });
});
