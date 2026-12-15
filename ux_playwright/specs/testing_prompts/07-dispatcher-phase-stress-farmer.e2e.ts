import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { advancePhase, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  batchRollsBack,
  idempotencyConflict,
  noOverflow360,
  phaseLockRefusal,
} from '../../support/probes.ts';

/**
 * Dispatcher / phase-budget stress farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Farm summary's day strip (phase, rounds
 * left), the Journal's call log, the Work orders queue, and the Day recap. The
 * phase lock banner appears wherever a Night action is attempted.
 *
 * Analysis (Partially supported): the round budget, the current phase and a
 * Night refusal are visible, and the dispatcher already reports failure locks
 * with their clearing phase, clamps a multi-day sleep to the horizon and
 * dedupes call ids; but the Guided Farm has no always-visible day strip, no
 * lock banner listing what still works, no low-budget warning that names
 * blocked work, no surviving batch ticket, no call log and no idempotency
 * surface, so a busy day is honest only after the fact in the journal.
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
    // The rounds meter is always on the HUD, as a number with its pips.
    const meter = page.getByRole('img', {
      name: /\d+ of \d+ actions left this phase/,
    });
    await expect(meter).toBeVisible();
    await expect(meter).toContainText(/\d+\/\d+/);
    test.fail(
      true,
      "gap: the rounds meter shows, but a lock's clearing phase is only printed by the guard strip inside Run details when an identical-failure lock exists, and nothing shows it in the phase it applies",
    );
    await expect(
      page.getByText(/clears (Morning|Midday|Evening|Night)/).first(),
    ).toBeVisible();
  });

  test('A Night mutation is refused with the phase reason, and what still works is listed.', async ({
    page,
  }) => {
    await startFarm(page);
    // The engine refuses a Night mutation and names the phase.
    await phaseLockRefusal(page);
    test.fail(
      true,
      'gap: the refusal names the locked phase, but the Guided Farm lists nothing that still works at Night - reads, previews and advancing are not named on any banner',
    );
    await expect(
      page.getByText(/reads.*previews.*advanc|still work/i).first(),
    ).toBeVisible();
  });

  test('A reused call id with different arguments is a conflict, never a stale replay or a double post.', async ({
    page,
  }) => {
    await startFarm(page);
    // The dispatcher refuses the reused id and names the conflict.
    await idempotencyConflict(page);
  });

  test('A failed batch leaves no applied row and its ticket shows each row.', async ({
    page,
  }) => {
    await startFarm(page);
    // The dispatcher rolls the batch back: no applied row survives.
    await batchRollsBack(page);
    await openTray(page, 'Journal');
    await expect(page.getByRole('region', { name: /Journal turns/ })).toBeVisible();
    test.fail(
      true,
      'gap: rollback is proven through the API, but the Guided Farm has no batch composer and no batch ticket that shows each row queued, applied or rolled back - calls apply independently and only an individual tool can roll itself back',
    );
    await expect(page.getByText(/batch ticket/i).first()).toBeVisible();
  });

  test('A sleep request is clamped with the limit shown and the stop day reported.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Rest…' }).click();
    const sleep = page.getByRole('dialog', { name: 'Sleep' });
    await expect(sleep).toBeVisible();
    await expect(
      sleep.getByText(/wake on day \d+/),
      'the stop day is reported before confirm',
    ).toBeVisible();
    const more = sleep.getByRole('button', { name: 'One day more' });
    for (let step = 0; step < 32 && (await more.isEnabled()); step += 1) {
      await more.click();
    }
    await expect(more, 'the sleep length is bounded').toBeDisabled();
    test.fail(
      true,
      'gap: the + control stops at the engine bound (30 days or the season end), but the limit itself is never written under the stepper unless the season end pins it, and the receipt says only "Slept up to N days" without the requested or simulated days',
    );
    await expect(
      sleep.getByText(/furthest allowed|clamped to|Pinned to the season end/i).first(),
    ).toBeVisible();
  });

  test('Every phase commits a snapshot and transcript even under heavy call volume.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByText('Run details').click();
    const stamp = page.locator('[aria-label="Day phases"] [aria-current="step"]');
    const before = await stamp.innerText();
    await advancePhase(page);
    await expect(stamp).not.toHaveText(before);
    await openTray(page, 'Journal');
    await expect(
      page.getByRole('region', { name: /Journal turns/ }),
    ).toBeVisible();
    await page.getByRole('tab', { name: /^Home/ }).click();
    await page.getByRole('button', { name: 'Office', exact: true }).click();
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'History', exact: true }).click();
    await expect(
      office.getByRole('tablist', { name: 'History sections' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the phase advance reports no snapshot or transcript commit in the recap, and heavy call volume is not exercised; the History desk only lists committed snapshots when the integrity view loads',
    );
    await expect(
      office.getByText(/snapshot committed|transcript committed/i).first(),
    ).toBeVisible();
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
      'gap: the journal keeps only the last receipt and the last ten turn entries grouped by day, with raw tool names and no per-call row in farm words, no status chip, no round cost and no receipt link; there is no call log and no batch composer',
    );
    await expect(page.getByRole('tab', { name: /Call log/ })).toBeVisible();
  });

  test('The rounds meter is a number, the sleep bound is stated before confirm, and an unpublished budget reads "unavailable", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(
      page.getByRole('img', { name: /\d+ of \d+ actions left this phase/ }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Rest…' }).click();
    const sleep = page.getByRole('dialog', { name: 'Sleep' });
    await expect(sleep.getByText(/wake on day \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: rounds show as a number and the wake day is shown, but the sleep bound is not stated before confirm and an unpublished budget has no "unavailable" label - an absent roundBudget.left falls back to the session count',
    );
    await expect(sleep.getByText(/furthest allowed|limit/i).first()).toBeVisible();
    await expect(page.getByText(/rounds unavailable|unavailable/i).first()).toBeVisible();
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
    // The dialog header prices the call before it is sent.
    await expect(action.getByText(/Uses 1 round · \d+ left/)).toBeVisible();
    test.fail(
      true,
      'gap: the header shows the round cost and rounds left before sending, but the receipt stage never repeats the rounds spent beside the outcome',
    );
    await expect(action.getByText(/rounds? spent/i).first()).toBeVisible();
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
      'gap: the Night refusal -> advance -> completion path cannot be driven from a fresh farm, and no rejected row with a code and plain sentence is kept in a call log',
    );
    await expect(page.getByText(/rejected/i).first()).toBeVisible();
  });

  test('The day strip and batch dialog are keyboard-complete, 360 px overflow-free, and axe-clean.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Rest…' }).click();
    const sleep = page.getByRole('dialog', { name: 'Sleep' });
    await expect(sleep).toBeVisible();
    test.fail(
      true,
      'gap: the Sleep dialog does not close on Escape, and the four-chip day strip is buried in Run details while no batch dialog exists to check at 360 px or with axe',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await page.keyboard.press('Escape');
    await expect(sleep).toBeHidden({ timeout: 1_000 });
  });
});
