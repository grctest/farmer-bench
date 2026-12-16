import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Paid-consultation farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the More Tools specialist directory, the
 * request letter dialog, the pending-replies inbox card and the reply letter
 * with its scope stamp.
 *
 * Analysis (Partially supported): Specialist replies appear in the Advice inbox
 * with fee, confidence, brief quality, conflict disclosure and an action
 * button, but there is no specialist directory, no cap meter, no scope stamp,
 * and a request is made through a generic tool form where the specialist id and
 * the sub-action are typed by hand.
 *
 * Results (prompt_results/agent-extra-readiness/information/paid-consultation-farmer):
 * 8 stages audited, 7 work, 1 partial (the A/B run was not re-probed);
 * findings 2 medium (PC-01 per-specialist counters are lifetime while the cap
 * is per year, PC-02 the reliability draw is seed-recomputable), 3 low
 * (PC-03 id collision after cancel, PC-04 the 24-record cap is never pruned,
 * PC-05 the vet's effective fee differs from the menu price). Fee, latency,
 * scope, suggestion vocabulary and the cap are enforced in code.
 */
const prompt = loadPrompt('extra-prompts/information/06-paid-consultation-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every specialist card shows the fee, the reply time and the cap left.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Consult replies')).toBeVisible();
    await expect(
      office.getByText(/No specialist consultations on the books|Fee/).first(),
      'the inbox shows a reply with its fee rows or an honest empty state',
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no specialist directory - specialists appear only as reply rows, so fee, reply nights and cap left are never shown together; PC-05 adds that the vet\'s effective fee can differ from the published menu price',
    );
    await expect(office.getByText(/consultations left/i)).toBeVisible();
  });

  test('A reply arrives only after the promised nights and carries a scope stamp.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Consult replies')).toBeVisible();
    await expect(
      office
        .getByText(/No specialist consultations on the books|reply (due|in|was due)|reply day not published/)
        .first(),
      'a reply publishes its timing or the desk says there is none',
    ).toBeVisible();
    test.fail(
      true,
      'gap: a consult reply shows its reply timing and confidence, but no promised-nights countdown before arrival and no scope stamp on the reply',
    );
    await expect(office.getByText(/within .*domain/i)).toBeVisible();
  });

  test('The per-specialist cap visibly blocks a request with a plain reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Consult replies')).toBeVisible();
    test.fail(
      true,
      'gap: no cap meter is rendered and no request control exists to block - the cap is not part of this desk at all, and PC-01 shows the published per-specialist counters count lifetime requests while enforcement counts the current year',
    );
    await expect(office.getByText(/no consultations left/i)).toBeVisible();
  });

  test('A reply suggestion is applied only through a normal action preview.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Consult replies')).toBeVisible();
    test.fail(
      true,
      'gap: a suggestion is one badge with no apply control and no receipt records an applied suggestion; "Act on this" only opens the enabling action',
    );
    await expect(
      office.getByRole('button', { name: /apply suggestion/i }).first(),
    ).toBeVisible();
  });

  test('No specialist id, field id or raw tool name appears in the directory, letter or reply; the scope stamp is words.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Consult replies')).toBeVisible();
    test.fail(
      true,
      'gap: the reply card falls back to the raw specialist id as its name and prints the raw enabling tool as "Next: <tool_name>", and the second-opinion row joins raw source ids; PC-03 shows ids can also collide after a cancellation',
    );
    await expect(office.getByText(/within .*domain/i)).toBeVisible();
  });

  test('The fee and reply day are shown with units and the cap left is visible before Confirm; the question is bounded with a domain hint.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Consult replies')).toBeVisible();
    test.fail(
      true,
      'gap: no request letter dialog exists with a bounded question, domain hint, reply day and cap left before Confirm',
    );
    await expect(office.getByText(/reply (expected )?day \d+/i)).toBeVisible();
  });

  test("The sent letter's receipt repeats fee, cash after and reply day, and the cap meter loses one stamp.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Consult replies')).toBeVisible();
    test.fail(
      true,
      'gap: a consult reply is read-only - there is no sent-letter receipt with fee, cash after and reply day, and no cap meter to lose a stamp',
    );
    await expect(office.getByText(/cash after/i).first()).toBeVisible();
  });

  test('An out-of-domain or capped request is refused with a plain reason before any fee is charged.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Consult replies')).toBeVisible();
    test.fail(
      true,
      'gap: there is no request form to refuse - no domain check and no cap check runs before a fee',
    );
    await expect(office.getByText(/outside .*domain/i)).toBeVisible();
  });

  test('At 360 px the directory and letter have no horizontal overflow, targets are 44 px, and axe is clean with the dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    test.fail(
      true,
      'gap: Farm office buttons are 26-32 px tall, below the 44 px target, and no specialist directory or letter dialog exists',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    const shortTargets = await page
      .getByRole('dialog', { name: 'Farm office' })
      .locator('button:visible')
      .evaluateAll((buttons) =>
        buttons
          .filter((button) => button.getBoundingClientRect().height < 44)
          .map((button) => (button.textContent ?? '').trim().slice(0, 40)),
      );
    expect(shortTargets, 'every target is at least 44 px tall').toEqual([]);
  });
});
