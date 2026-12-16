import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  turnContext,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noEngineIds, noOverflow360 } from '../../support/probes.ts';

/**
 * Hands-off delegator farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a People desk with an Org chart panel, a Task
 * queue with review states, a Delegation policy card (threshold slider,
 * auto-verify switch, foreman selector), a Review inbox, a Spend authority
 * strip, and suggestion cards when the backlog grows. Journal and inbox carry
 * each outcome.
 *
 * Analysis (Partially supported): the People desk already renders a crew
 * hierarchy with spans, an autonomy-policy card with a Night projection, a
 * four-lane delegation board and a guided task wizard, but the threshold is a
 * text badge instead of a slider with a live preview, the review inbox offers
 * only approve/reject, and there is no delegation-quality panel, spend-authority
 * strip or coaching surface.
 *
 * Results (prompt_results/agent-readiness-v6/hands-off-delegator-farmer):
 * partially functional; the foreman tree, autonomy policy, delegation and Night
 * auto-verification execute, but HD-01 keeps delegated-review telemetry out of
 * rankability, HD-02 over-holds withheld wages and crashes a valid review, and
 * HD-04 lets a foreman delegate outside the org tree.
 */
const prompt = loadPrompt('scenario-prompts/88-hands-off-delegator-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Delegation controls are locked until a real hire exists, and the lock states why.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The policy card explains why no policy can be set yet...
    await expect(
      office.getByText(/No foreman holds a policy yet/i),
    ).toBeVisible();
    // Engine authority (stage 1): the write tools are listed but unavailable
    // until a real hire exists.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const context = await turnContext(page.request, sessionId);
      for (const name of [
        'assign_report',
        'verify_task',
        'delegate_work_order',
      ]) {
        const tool = context.tools?.find((entry) => entry.name === name);
        expect(tool, `${name} is listed`).toBeDefined();
        expect(
          tool?.available,
          `${name} is locked on an owner-only farm`,
        ).toBe(false);
      }
    } finally {
      await stopSession(page.request, sessionId);
    }
    // ...but the control it describes is still offered, not locked.
    test.fail(
      true,
      'gap: the policy card explains that a foreman is needed, but the Set autonomy policy button stays enabled without one',
    );
    await expect(
      office.getByRole('button', { name: 'Set autonomy policy' }),
    ).toBeDisabled();
  });

  test("A threshold change previews how many of last night's tasks would have been auto-verified at the new value.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Delegation policy').first()).toBeVisible();
    // The card projects tonight's split, but there is no threshold control and
    // no comparison against last night at a candidate value.
    test.fail(
      true,
      'gap: the threshold is a text badge, not a control - no "last night at the new value" projection is shown before a change; Results HD-05 (Medium) adds that a zero threshold with autoVerify lets every critical task auto-approve',
    );
    await expect(office.getByText(/would have auto-verified/i).first()).toBeVisible();
  });

  test('Every auto-verified task is labeled as such and can be opened for a sample review.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Delegation board').first()).toBeVisible();
    test.fail(
      true,
      'gap: the delegation board has no "auto-verified by policy" tag and no sample-review action on a task passed by policy; Results HD-06 (Low) gives auto-reviewed ok the same 0.6 quality credit as unreviewed work',
    );
    await expect(office.getByText(/auto-verified/i).first()).toBeVisible();
    await expect(
      office.getByRole('button', { name: /sample review/i }),
    ).toBeVisible();
  });

  test('A blocked delegation states the specific guard (span, cycle, role, spend, qualification) and the next valid action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Delegation board').first()).toBeVisible();
    test.fail(
      true,
      'gap: no delegation can be attempted from the board, so no guard (span, cycle, role, spend, qualification) is ever named with a next action; Results stage 4 shows the engine names MANAGER_NOT_FOREMAN, WORK_ORDER_NOT_QUEUED, OPERATOR_EXHAUSTED, FOREMAN_NOT_AUTHORISED, APPROVAL_REQUIRED and OPERATOR_NOT_QUALIFIED, while HD-04 (Medium) shows the org tree is never consulted',
    );
    await expect(office.getByText(/approval required/i).first()).toBeVisible();
  });

  test('Withheld pay is tied on screen to the failed review that caused it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The payroll board posts withheld cents when they exist...
    await expect(office.getByText('Payroll board').first()).toBeVisible();
    // ...but nothing ties them to the review that caused them.
    test.fail(
      true,
      'gap: the payroll board can show a withheld total, but the causing review is not shown beside it; Results HD-02 (Critical) shows withholding accumulates per Night for the same failed task, the release is capped at task.hours x wage, and the leftover trips assertWithholdingReconciled',
    );
    await expect(office.getByText(/failed review/i).first()).toBeVisible();
  });

  test('Reliability, performance and delegation quality are shown as distinct numbers with their counts.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Delegation policy').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no delegation-quality panel - the three outcome counts sit inside a policy row with no band, trend or per-foreman quality number, and reliability and performance are never shown as distinct numbers; Results HD-01 (High) keeps delegated-review telemetry out of rankability and HD-03 (Medium) lets review records share the 200-entry verification budget with field checks',
    );
    await expect(office.getByText(/delegation quality/i).first()).toBeVisible();
  });

  test('The org chart cannot show a supervisor link the state does not have.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The hierarchy lists levels from state...
    await expect(office.getByText('Crew hierarchy').first()).toBeVisible();
    // ...but it draws no reporting links and validates none.
    test.fail(
      true,
      'gap: the crew hierarchy is a flat level list with no drawn link, cycle or span check, so a shown link cannot be proven to exist in state; Results HD-04 (Medium) shows delegating ignores the report relationship entirely',
    );
    await expect(
      office.getByRole('region', { name: /org chart/i }),
    ).toBeVisible();
  });

  test('Each stage (org, policy, delegation, review, failure recovery) has a player-facing surface with an enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The policy card and delegation board exist...
    await expect(office.getByText('Delegation board').first()).toBeVisible();
    // ...but the review inbox and coaching surfaces do not.
    test.fail(
      true,
      'gap: there is no review inbox with four outcomes and no coaching surface; only the policy card and a read-only queue exist; Results HD-08 (Low) leaves a reviewed_bad task completed and therefore not re-instructable',
    );
    await expect(
      office.getByRole('region', { name: /review inbox/i }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON, task id or worker id appears on the desk; tasks read by their chore and worker by name, with an id only as secondary text.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Delegation board').first()).toBeVisible();
    test.fail(
      true,
      'gap: delegation rows lead with a raw task id and print the worker id in mono; there is no labelled worker picker',
    );
    await noEngineIds(page);
    await expect(
      office.getByRole('combobox', { name: /worker/i }),
    ).toBeVisible();
  });

  test('The threshold is bounded 0-1 with step, default and a text meaning; hours are bounded by capacity; spend by authority; each number is unit-labelled.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Delegation policy').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no threshold slider, so it cannot be bounded 0-1, stepped, defaulted or carry a text meaning; spend is one number with no authority bound; Results HD-05 (Medium) shows the engine accepts 0 as a threshold',
    );
    const slider = office.getByRole('slider', { name: /threshold/i });
    await expect(slider).toBeVisible();
    await expect(slider).toHaveAttribute('min', '0');
    await expect(slider).toHaveAttribute('max', '1');
  });

  test("The policy preview shows last night's outcome at the candidate value and the current policy beside it before the change is confirmed.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Delegation policy').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no policy preview comparing a candidate value with the current saved policy; Results HD-05 means the previewed value has no published safe floor',
    );
    await expect(office.getByText(/last night/i).first()).toBeVisible();
    await expect(office.getByText(/current policy/i).first()).toBeVisible();
  });

  test('Policy, delegation and review each end in an in-dialog receipt with `Do another`, and the queue row updates on the same screen.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Delegation board').first()).toBeVisible();
    test.fail(
      true,
      'gap: no policy, delegation or review action ends in an in-dialog receipt with `Do another`; Results HD-02 (Critical) makes the review receipt the place where the over-hold would have to reconcile',
    );
    await expect(office.getByText(/Do another/).first()).toBeVisible();
  });

  test('An unavailable worker is listed with its reason; the auto-verify switch names its scope.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Available hands are listed...
    await expect(office.getByText('Available hands').first()).toBeVisible();
    // ...but unavailable workers are only summarised, and there is no switch.
    test.fail(
      true,
      'gap: only available hands are listed - an unavailable worker is summarised in one sentence, not listed with its own reason - and auto-verify is a badge, not a scoped switch; Results HD-05 leaves the auto-verify scope able to include every critical task',
    );
    await expect(
      office.getByRole('switch', { name: /auto-verify/i }),
    ).toBeVisible();
  });

  test('The desk and policy dialog render at 360 px without horizontal overflow and pass axe with no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Delegation policy').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no policy dialog to render at 360 px or axe-scan, and the per-worker action buttons are size="xs" below the 44 px target',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: /org chart/i }),
    ).toBeVisible();
  });

  test('A test names the behaviour: a threshold change previews the projected auto-verify count and the receipt reports the actual count, and a delegation over the spend limit returns "approval required" with the limit shown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Delegation policy').first()).toBeVisible();
    test.fail(
      true,
      'gap: no threshold can be changed and no order delegated, so neither the projected-versus-actual count nor an "approval required" spend refusal can be observed; Results HD-01 and HD-05 show rankability ignores the review telemetry and a zero threshold auto-verifies all critical work',
    );
    await expect(office.getByText(/approval required/i).first()).toBeVisible();
    await expect(office.getByText(/limit/i).first()).toBeVisible();
  });
});
