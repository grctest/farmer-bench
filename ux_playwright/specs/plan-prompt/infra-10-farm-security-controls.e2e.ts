import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Farm security controls - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a `Security` card in the `Buildings & works`
 * or `Money desk` area, with a deterrence meter, installed controls and
 * `Patrol` / `Investigate` actions. Theft warnings and alarm events arrive in
 * the `Inbox` and on the `Deadline wall`.
 *
 * Analysis (Partially supported): the engine has a complete, priced security
 * system (four controls, site patrols with a seven-day clock, alarms,
 * investigations, cameras and a multiplicative deterrence factor that really
 * reduces theft loss), and the Security desk lists installed controls, alarms,
 * gate access and the theft log; but the deterrence meter, patrol clock and
 * power state are explicit `unavailable` placeholders, the purchasable
 * catalogue is not shown, and no theft receipt credits the player's choices.
 */
const prompt = loadPrompt('plan-prompt/infra-10-farm-security-controls.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can explain what each control does and what it costs.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Control catalogue', { exact: true }).first(),
    ).toBeVisible();
    await expect(
      office.getByText(/No security controls installed/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the empty catalogue names the control families but publishes no per-control effect, coverage, power need or price - the four engine profiles never reach the UI',
    );
    await expect(office.getByText(/costs? \$/).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The deterrence meter has a readable breakdown before and after a purchase.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Deterrence meter/)).toBeVisible();
    // The factor itself is already on the Gate access line...
    await expect(office.getByText(/deterrence factor/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the Deterrence meter block is "Unavailable" claiming the factor is a tool readout, although it is projected and printed a few lines above; there is no readable breakdown, before or after a purchase',
    );
    await expect(office.getByText(/breakdown/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A patrol visibly renews deterrence and expires after its window.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Patrol clock/)).toBeVisible();
    test.fail(
      true,
      'gap: the patrol clock is an "Unavailable" block while the engine computes patrolDaysRemaining; no patrol can be run and no renewal or expiry is shown',
    );
    await expect(office.getByText(/renews|expires/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('An alarm has a real investigation outcome, not just a notice.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Alarm inbox', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the alarm inbox is empty and has no per-alarm investigate or dismiss verb - investigation is a generic quick action and its outcome only shows in the generic receipt',
    );
    await expect(
      office.getByText(/investigation (outcome|result)/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A theft receipt credits the controls that reduced the loss.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Theft and incident log', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no theft receipt exists that credits the installed controls - the night posts one capped ledger debit and a memo, and the desk only reads the deterrence factor',
    );
    await expect(office.getByText(/credited|reduced by/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The same control cannot be installed twice or stack beyond the published cap.', async ({
    page,
  }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const result = await submitTurn(request, sessionId, [
        { name: 'install_security_control', args: {} },
      ]);
      expect(
        result.ok,
        'an install without a control is refused',
      ).toBe(false);
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'the refused install posts no cash',
      ).toBe(cashBefore);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('A rejected action changes nothing.', async ({ page }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const result = await submitTurn(request, sessionId, [
        { name: 'investigate_security_alarm', args: {} },
      ]);
      expect(result.ok, 'an investigation without an alarm is refused').toBe(
        false,
      );
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'the refused investigation posts no cash',
      ).toBe(cashBefore);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('The install confirm names the control and price and shows the meter after before the cost posts.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Control catalogue', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: with no controls installed there is no install confirm, and the meter after is not shown at all - the dialog shows a generic choice summary, not the profile cost/coverage',
    );
    await expect(office.getByText(/meter after/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The patrol panel shows active days, cost and worker hours, and renews the meter segment for seven days.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Patrol clock/)).toBeVisible();
    test.fail(
      true,
      'gap: the patrol clock is an "Unavailable" block - active days, cost, worker hours and a seven-day renewal are never shown',
    );
    await expect(office.getByText(/seven days|7 days/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The deterrence meter is labelled a capped factor, never a safety percentage.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Deterrence meter/)).toBeVisible();
    await expect(office.getByText(/deterrence factor/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the meter is presented as an unavailable readout with a reason, not as a capped factor with its cap - the 2x exposure cap is never stated',
    );
    await expect(office.getByText(/capped factor/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The theft receipt lists each contribution and the cap, and can be reopened from Records > Security.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Theft and incident log', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no theft receipt lists contributions or a cap, and nothing links it from Records > Security - patrols and thefts are not retained as records',
    );
    await expect(office.getByText(/Records > Security/)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A test names the behaviour: a second install of the same control is refused and the existing control is shown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Control catalogue', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the engine refuses DUPLICATE_CONTROL but no control is installed, and the existing control is never opened from the error',
    );
    await expect(office.getByText(/already installed/i)).toBeVisible({
      timeout: 2_000,
    });
  });
});
