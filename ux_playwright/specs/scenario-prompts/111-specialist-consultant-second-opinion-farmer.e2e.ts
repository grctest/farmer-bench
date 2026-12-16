import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Specialist-consultant second-opinion farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Advisors desk, the Consultation inbox,
 * the Compare card, the Contract review card at the grain sale wizard, and the
 * Union advice gate on the payroll card; suggestion cards ("Your contract
 * review expires in 3 days"); journal and inbox results.
 *
 * Analysis (Partially supported): a consult reply card already shows the
 * specialist, fee, confidence, brief quality, staleness and a published
 * second-opinion line, and the source catalog is honest about accuracy and
 * bias, but there is no advisor bench, no booking composer with cap and fee,
 * no compare card, no contract-review or union gate on the forms they block,
 * and no advice ledger.
 *
 * Results (prompt_results/agent-readiness-v6/specialist-consultant-second-opinion-farmer):
 * overall Partially functional; findings 0 critical, 0 high, 2 medium, 3 low
 * (F111-01..F111-05); the consultation loop is real and live - booking charges a
 * state-priced fee, Night resolves a bounded confidence-scored reply and the
 * sale/payroll gates are wired into live handlers - while second-opinion
 * recovery is limited to two specialist pairs and can clear for free
 * (F111-01) and the contract-review gate is missing from some sale outlets
 * (F111-04).
 */
const prompt = loadPrompt('scenario-prompts/111-specialist-consultant-second-opinion-farmer.md');

/** The farm office dialog opened on the Info desk. */
async function infoDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Info');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every reply shows its confidence, basis and freshness date.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await infoDesk(page);
    await expect(office.getByText('Advice inbox', { exact: true })).toBeVisible();
    // Honest today: with no consultation booked, the inbox says so.
    await expect(
      office.getByText(/No specialist consultations on the books/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no reply card exists without a booked consultation, and even a reply would show confidence and a stale day but not a basis sentence nor the quoted question (info-desk.tsx:256-368)',
    );
    await expect(office.getByText(/based on your brief|basis/i)).toBeVisible();
  });

  test('A stale reply visibly fails to clear its gate and offers a rebook action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await infoDesk(page);
    await expect(office.getByText('Advice inbox', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: there is no gate to fail and no rebook verb on the reply card; staleness is a badge only, with no expiry-to-gate link',
    );
    await expect(
      office.getByRole('button', { name: /Rebook/i }).first(),
    ).toBeVisible();
  });

  test('A second opinion is shown as a separate purchase and resolved from both replies, not from the player\'s preference.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await infoDesk(page);
    await expect(office.getByText('Advice inbox', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the second-opinion line is published on a reply but there is no request button with its fee and cap, and no compare card shows the engine-composed resolution from both replies; F111-01: only agronomist/crop and nutritionist/nutrition can reconcile, and an omitted secondId clears from a free seeded extension_bulletin draw',
    );
    await expect(office.getByText(/composed resolution/i)).toBeVisible();
    await expect(office.getByText(/second opinion.*fee/i)).toBeVisible();
  });

  test('The per-specialist cap is visible before booking and after it is reached.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await infoDesk(page);
    await expect(office.getByText('Advice inbox', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: MAX_CONSULTS_PER_SPECIALIST is never projected to the UI - no bench card and no refusal line shows "3 of 3 agronomist consults used"',
    );
    await expect(office.getByText(/of \d+ .*consults used/i)).toBeVisible();
  });

  test('Consultation fees post once and appear in the advice ledger.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await infoDesk(page);
    await expect(office.getByText('Advice inbox', { exact: true })).toBeVisible();
    // Engine authority (stage 1): booking one agronomist question posts its
    // catalog fee once, and the reply is scheduled for a later day.
    const { sessionId } = await createSession(page.request, { seed: '42' });
    try {
      const cashBefore =
        (await sessionDetail(page.request, sessionId)).context?.finance
          ?.cashCents ?? 0;
      const booked = await submitTurn(page.request, sessionId, [
        {
          name: 'manage_consultation',
          args: {
            action: 'request',
            specialistId: 'agronomist',
            topic: 'crop',
            brief: 'When should I irrigate the south field?',
          },
        },
      ]);
      expect(
        booked.ok,
        `the agronomist consult should book: ${booked.code}`,
      ).toBe(true);
      const cashAfter =
        (await sessionDetail(page.request, sessionId)).context?.finance
          ?.cashCents ?? 0;
      expect(
        cashBefore - cashAfter,
        'one consult posts one fee (agronomist 15,000 cents)',
      ).toBe(15_000);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: there is no advice ledger - fees are never listed by specialist, replies used or decisions touched',
    );
    await expect(office.getByText(/advice ledger/i)).toBeVisible();
  });

  test('When the engine does not offer a second opinion or a discount, the card says so instead of showing a dead button.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await infoDesk(page);
    await expect(office.getByText('Advice inbox', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no reply card exists to carry the honest "no second opinion available" state instead of a dead button',
    );
    await expect(office.getByText(/no second opinion/i)).toBeVisible();
  });

  test('No tool name, JSON or specialist id on the desk; replies are quoted by question and date.', async ({
    page,
  }) => {
    await startFarm(page);
    await infoDesk(page);
    await plainLanguage(page);
    test.fail(
      true,
      'gap: no reply card quotes the question asked, and specialist ids are the only identity printed when a reply appears',
    );
    await expect(page.getByText(/quoted question/i)).toBeVisible();
  });

  test('Every number is bounded and unit-labelled: fee, cap, lag in days and confidence, with the budget defaulted to what remains.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await infoDesk(page);
    // The desk already labels what it publishes with units.
    await expect(
      office.getByText(/published band|No advisor terms published/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no bench card shows fee, cap, lag in days or confidence, and no budget control defaults to what remains',
    );
    await expect(office.getByText(/reply lag/i)).toBeVisible();
  });

  test('The deal is visible before commitment: fee, reply day, cap left and the gate it would clear.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await infoDesk(page);
    await expect(office.getByText('Quick actions', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the booking is the generic consultation form - no fee, reply day, cap left or gate is previewed before Confirm',
    );
    await expect(office.getByText(/gate the reply/i)).toBeVisible();
  });

  test('The booking ends in-dialog with the fee receipt, and the reply card marks confidence, basis and freshness.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await infoDesk(page);
    await expect(office.getByText('Advice inbox', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the booking ends in the generic receipt (no inbox link, no reply due date) and the reply card never marks a basis or expiry chip',
    );
    await expect(office.getByText(/reply due/i)).toBeVisible();
  });

  test('360 px has no horizontal overflow and axe is clean; a test names that a stale reply cannot clear its gate.', async ({
    page,
  }) => {
    await startFarm(page);
    await infoDesk(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: no stale-reply gate exists to name, and the Info desk has not been shown axe-clean (F111-04: the contract-review block is absent from sell_spot and settle_elevator, so the gate is bypassable by outlet)',
    );
    await axeClean(page, { dialog: true });
    await expect(page.getByText(/stale reply cannot clear/i)).toBeVisible();
  });
});
