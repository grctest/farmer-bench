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
 * Crop consultant / agronomist - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Crop health card with scouting findings and
 * "Ask an agronomist"; consultant panel; brief composer; reply card with a
 * "sells inputs" ribbon; action plan card linking to spray or fertilize;
 * second-opinion flow; spray-day panel with PHI/REI.
 *
 * Analysis (Partially supported): the paid crop consult, the conflict-disclosed
 * reply and the gated spray/fertilize actions all exist, but there is no
 * crop-health entry point for the agronomist, no action plan, and the two
 * surfaces that publish her price disagree on her reply lag.
 *
 * Results (prompt_results/entity-readiness/contractors/crop-consultant-agronomist):
 * partially functional; findings 3 medium, 5 low - AGR-01 the global 24-consult
 * cap is lifetime, AGR-02 cancelling always forfeits the 15,000c fee, AGR-03 a
 * declared conflict does not always force verification (only treat/change_plan,
 * and the hold covers spraying only); AGR-04 the same expert has a 3-day
 * specialist lag but a 1-day information-source lag.
 */
const prompt = loadPrompt('plan-prompt/contractors-11-crop-consultant-agronomist.md');

async function openInfo(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Info');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can scout, consult and then either treat or decline, with the reason recorded.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Consult replies')).toBeVisible();
    test.fail(
      true,
      'gap: there is no reply card with Act / Second opinion / Dismiss and no recorded no-action decision',
    );
    await expect(office.getByRole('button', { name: 'No action' })).toBeVisible();
  });

  test('The reply never changes crop state, and the conflict of interest is visible before acting.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice reads')).toBeVisible();
    test.fail(
      true,
      'gap: with no consult on the desk no advice-only banner or conflict ribbon is rendered; the conflict is never shown before an action - AGR-03: the declared conflict only forces verification for treat/change_plan, and the hold covers spraying only',
    );
    await expect(office.getByText(/Advisor may profit from this\./)).toBeVisible();
  });

  test('A low-confidence or conflicted reply steers to a second opinion.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Consult replies')).toBeVisible();
    test.fail(
      true,
      'gap: no reply UI exists to make "Second opinion" the primary action for a low-confidence or conflicted reply',
    );
    await expect(office.getByRole('button', { name: 'Second opinion' })).toBeVisible();
  });

  test('Spray/fertilize shows label, PHI/REI, cost and a confirmation before applying.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: the Info desk has no spray-day panel; label, PHI/REI, cost and confirmation are not shown together before an application',
    );
    await expect(office.getByText(/Earliest harvest day/)).toBeVisible();
  });

  test('The fee posts once, and the treatment cost posts separately.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    // Engine authority: the crop consult posts its exact 15,000c fee once and
    // carries the three-day reply lag.
    const { sessionId } = await createSession(page.request, { seed: '42' });
    try {
      const before = await sessionDetail(page.request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const day = before.context?.session.day ?? 0;
      const result = await submitTurn(page.request, sessionId, [
        {
          name: 'manage_consultation',
          args: {
            action: 'request',
            specialistId: 'agronomist',
            topic: 'crop',
            brief: 'Corn leaves are yellowing in patches; what should I check first?',
          },
        },
      ]);
      expect(
        result.ok,
        `the agronomist consult should book: ${result.code}`,
      ).toBe(true);
      const details = result.results[0]?.details as
        | { costCents?: number; arrivalDay?: number }
        | undefined;
      expect(details?.costCents).toBe(15000);
      expect(details?.arrivalDay, 'a three-day reply lag').toBe(day + 3);
      const after = await sessionDetail(page.request, sessionId);
      expect(
        cashBefore - (after.context?.finance?.cashCents ?? 0),
        'the fee posts exactly once',
      ).toBe(15000);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: no consult fee or treatment cost lines are inspectable on the desk, so single and separate posting cannot be seen (AGR-01: the global cap is lifetime, AGR-02: cancelling forfeits the fee)',
    );
    await expect(office.getByText(/treatment cost/i)).toBeVisible();
  });

  test('The specialist and information-source surfaces show consistent price and bias.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    const sourcesTab = office.getByRole('tab', { name: /Sources & plans/ });
    await expect(sourcesTab).toBeVisible();
    await sourcesTab.click();
    const row = office.getByRole('row', { name: /Crop Consultant/ });
    await expect(row).toBeVisible();
    await expect(row).toContainText('$150.00');
    await expect(row).toContainText('sells what it recommends');
    await expect(row).toContainText('↑ optimistic +0.12');
    test.fail(
      true,
      'gap: the two published surfaces disagree on reply lag - the source table says 1 d while SPECIALISTS.agronomist says 3 days (info-network.ts:76-84 vs consultation.ts:44-51) - and the consultant panel shows no price or bias before booking',
    );
    await expect(row).toContainText('3 d');
    await expect(office.getByText(/May profit from recommendations/)).toBeVisible();
  });

  test('Out-of-scope and budget rejections charge nothing and name the right specialist.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: no rejection copy names the vet or nutritionist and states that nothing was charged',
    );
    await expect(
      office.getByText(/The agronomist covers crop questions/),
    ).toBeVisible();
  });

  test('The pending consult and its due day are inspectable.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Consult replies')).toBeVisible();
    test.fail(
      true,
      'gap: no pending consult card with a due day is rendered; the inbox is empty and has no tracker',
    );
    await expect(office.getByText(/due day/i)).toBeVisible();
  });

  test('The brief is bounded with a live counter, crop and field are pickers named by visible state, and the fee is beside Submit.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: the brief composer has no live counter, no crop/field pickers and no fee beside Submit',
    );
    await expect(office.getByText(/4000 characters/)).toBeVisible();
  });

  test('The advice receipt says the crop did not change; the treatment receipt lists cost and PHI/REI; both stay in-dialog until dismissed.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Consult replies')).toBeVisible();
    test.fail(
      true,
      'gap: neither an advice receipt nor a treatment receipt exists with those lines',
    );
    await expect(office.getByText(/your crop has not changed/)).toBeVisible();
  });

  test('The spray-day panel shows rate x acres, total and PHI/REI dates before Confirm, and a block names the first legal date.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: there is no spray-day panel, no rate x acres total and no PHI/REI block naming the first legal date',
    );
    await expect(office.getByText(/first legal date/)).toBeVisible();
  });

  test('An unmeasured nutrient or unstated confidence reads "not tested"/"not stated", never 0 or neutral.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice reads')).toBeVisible();
    test.fail(
      true,
      'gap: no nutrient or confidence readout exists that distinguishes "not tested"/"not stated" from zero or neutral',
    );
    await expect(office.getByText(/not tested/)).toBeVisible();
  });

  test('At 360 px there is no overflow, targets meet 44 px, the reply-to-spray path is keyboard-complete with Escape and focus return, and axe is clean for serious/critical.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(office.getByRole('tab', { name: 'Inbox' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no reply-to-spray path to walk with the keyboard; the spray-day panel does not exist',
    );
    await expect(office.getByText(/spray-day panel/i)).toBeVisible();
  });
});
