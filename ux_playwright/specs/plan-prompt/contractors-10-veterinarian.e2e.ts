import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Veterinarian - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Herd/animal card with a health band and "Ask
 * a vet" / "Book a procedure" verbs; Vet clinic panel; pending-consult card
 * with a reply countdown; reply card with a suggestion and "Get a second
 * opinion"; herd health log; welfare alerts.
 *
 * Analysis (Partially supported): the paid vet consult, a generic
 * pending/ready reply card and real vet procedures (visit, pregnancy check,
 * euthanasia, routine care) exist in the engine, but the herd health card has
 * no vet verb, the reply card cannot say whether a reply is advice or a
 * procedure, and the script, healthy-herd and euthanasia gates are reachable
 * only through raw tool forms.
 *
 * Results (prompt_results/entity-readiness/contractors/veterinarian):
 * partially functional; findings 3 medium, 6 low - VET-01 the global 24-consult
 * cap is lifetime and never resets while the per-specialist cap is yearly,
 * VET-02 cancelling a vet consult always forfeits the fee, VET-03 a vet visit
 * effectively costs 16,000c because issue_vet_script charges the same 8,000c
 * again; VET-05 the 25,000c fee is standing-scaled to 23,750-26,250c.
 */
const prompt = loadPrompt('plan-prompt/contractors-10-veterinarian.md');

async function openInfo(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Info');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can get a vet reply and then run a real procedure without confusing the two.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Consult replies')).toBeVisible();
    await expect(office.getByText('Advice reads')).toBeVisible();
    test.fail(
      true,
      'gap: there is no vet clinic splitting "Ask for advice" from "Book a procedure"; consults are generic Info-desk records',
    );
    await expect(office.getByRole('tab', { name: 'Ask for advice' })).toBeVisible();
  });

  test('The reply visibly changes no health by itself, and a procedure visibly does.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Consult replies')).toBeVisible();
    test.fail(
      true,
      'gap: the reply card literally prints "advice or procedure: not published", so no reply states that advice changes no health, and no procedure result shows a health delta',
    );
    await expect(office.getByText(/advice only/)).toBeVisible();
  });

  test('A healthy herd is refused with a helpful next step.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: the healthy-herd refusal and its consult alternative are not rendered anywhere in the clinic flow',
    );
    await expect(office.getByText(/This herd is healthy/)).toBeVisible();
  });

  test('Every procedure shows price, requirements and effect before confirmation.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: there is no procedure sheet listing price, requirements (script, staff, tool) and effect preview - VET-03: a vet visit effectively costs 16,000c because issue_vet_script charges the same 8,000c before the 8,000c visit',
    );
    await expect(office.getByText(/Requires a vet script/)).toBeVisible();
  });

  test('Fees post once and appear in the journal and professional-fee ledger line.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    // Engine authority: a vet consult posts its fee exactly once (25,000c
    // base, standing-scaled to 23,750-26,250c per VET-05).
    const { sessionId } = await createSession(page.request, { seed: '42' });
    try {
      const before = await sessionDetail(page.request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const result = await submitTurn(page.request, sessionId, [
        {
          name: 'manage_consultation',
          args: {
            action: 'request',
            specialistId: 'vet',
            topic: 'health',
            brief: 'One cow coughs and runs a fever; isolate or treat?',
          },
        },
      ]);
      expect(
        result.ok,
        `the vet consult should book: ${result.code}`,
      ).toBe(true);
      const details = result.results[0]?.details as
        | { costCents?: number; arrivalDay?: number }
        | undefined;
      expect(details?.costCents).toBeGreaterThanOrEqual(23750);
      expect(details?.costCents).toBeLessThanOrEqual(26250);
      const after = await sessionDetail(page.request, sessionId);
      expect(
        cashBefore - (after.context?.finance?.cashCents ?? 0),
        'the fee posts exactly once',
      ).toBe(details?.costCents);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: no professional-fee ledger line is shown for a consult; the fee\'s single posting is not inspectable from the desk (VET-01: the global cap is lifetime, VET-02: cancelling forfeits the fee)',
    );
    await expect(office.getByText(/professional fee/i)).toBeVisible();
  });

  test('The pending consult, its reply day and the CONSULT REPLY READY notice are inspectable.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Consult replies')).toBeVisible();
    test.fail(
      true,
      'gap: no pending consult card with a countdown or CONSULT REPLY READY notice is rendered; with no consults the inbox is empty',
    );
    await expect(office.getByText('CONSULT REPLY READY')).toBeVisible();
  });

  test('Budget and script rejections charge nothing and explain the fix.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: budget and script rejections are not surfaced with a zero-charge statement and a fix',
    );
    await expect(office.getByText(/consults with this vet this year/)).toBeVisible();
  });

  test('Euthanasia cannot be triggered by a single casual tap.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: there is no euthanasia action or its deliberate multi-step confirmation in the clinic',
    );
    await expect(office.getByRole('button', { name: /Euthanasia/ })).toBeVisible();
  });

  test('Vet standing is visible and survives the season.', async ({ page }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: no vet standing panel exists; counterparty standing is only a generic record field',
    );
    await expect(office.getByText(/Vet standing/)).toBeVisible();
  });

  test("The brief is bounded (12-4000 characters) with a live counter, and Submit's disabled state names the counter as the reason.", async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: the consult brief composer has no live character counter and no 12-4000 bound shown to the player',
    );
    await expect(office.getByText(/4000 characters/)).toBeVisible();
  });

  test('The consult receipt states the fee, reply day and "no health change"; the procedure receipt shows the health delta and fee; both stay in-dialog until dismissed.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Consult replies')).toBeVisible();
    test.fail(
      true,
      'gap: neither consult nor procedure receipt exists with fee, reply day, "no health change" or health delta',
    );
    await expect(office.getByText(/no health change/)).toBeVisible();
  });

  test('The procedure sheet shows price, requirements and effect before Confirm, and euthanasia cannot be confirmed without naming the animals and total.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: there is no procedure sheet and no euthanasia confirmation naming animals and total',
    );
    await expect(office.getByText(/Health before/)).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, targets meet 44 px, and the clinic tabs are keyboard-operable with Escape and focus return.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await noOverflow360(page, { dialog: true });
    await expect(office.getByRole('tab', { name: 'Inbox' })).toBeVisible();
    test.fail(
      true,
      'gap: there are no clinic tabs to operate with the keyboard; Info uses its own Inbox/Notebook tabs',
    );
    await expect(office.getByRole('tab', { name: 'Book a procedure' })).toBeVisible();
  });

  test('Axe is clean for serious/critical, tab names match visible content, and a test names the advice-does-not-heal rule and the euthanasia double confirmation.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await axeClean(page, { dialog: true });
    await expect(office.getByRole('tab', { name: 'Inbox' })).toBeVisible();
    test.fail(
      true,
      'gap: the advice-does-not-heal rule and the euthanasia double confirmation are not present on screen to be named',
    );
    await expect(office.getByText(/advice does not change health/i)).toBeVisible();
  });
});
