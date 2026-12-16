import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Feed disaster aid - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a disaster notice card in the inbox and plan
 * queue when an event hits; a countdown chip for the 30-day window; a
 * documents checklist; a claim tracker with the payment due date; a
 * pool-remaining bar.
 *
 * Analysis (Partially supported): the Disaster desk already shows the live
 * event, notice deadline, document checklist, aid pool and a recovery ledger,
 * but there is no notice card with a countdown, no claim form that picks a
 * live event, no claim tracker, no pool bar and no payment receipt, so the
 * filing is a raw specialist tool.
 *
 * Results (prompt_results/entity-readiness/programs/feed-disaster-aid):
 * partially ready (Partially functional); findings 1 high, 3 medium, 3 low -
 * FD-01 a second filing replaces the first and launders the notice, FD-02 the
 * 45-day lag is clamped to day 365, FD-03 the cap bucket can be bypassed.
 */
const prompt = loadPrompt('plan-prompt/program-06-feed-disaster-aid.md');

/** Open the Farm Office on the Disaster desk this prompt names. */
async function openDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Disaster');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Disaster recovery')).toBeVisible();
  return office;
}

/** Visible buttons shorter than the 44 px target the prompt promises. */
async function shortTargets(scope: Locator): Promise<number[]> {
  return scope.locator('button:visible').evaluateAll((buttons) =>
    buttons
      .map((button) => Math.round(button.getBoundingClientRect().height))
      .filter((height) => height > 0 && height < 44),
  );
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can find a live event, see the deadline and file a claim without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    // The event board and the aid pool are readable; the pool carries its
    // remaining dollars, acre cap and required documents.
    await expect(office.getByText('Aid pools')).toBeVisible();
    await expect(office.getByText(/Pool remaining \$/).first()).toBeVisible();
    await expect(office.getByText(/Acre cap \d+ ac/).first()).toBeVisible();
    test.fail(
      true,
      'gap: FD-04 (Medium, Observable and recoverable: Partial) - get_disaster_aid_status hides active events until a complete filing exists (disasterAidStatus :278-284), so no notice card can list a live event with its kind and loss day; the 30-day notice deadline is projected only for an event that is already filed (disaster-recovery-view.ts:222-230), and filing is only the unguided claim_disaster_aid specialist tool',
    );
    await expect(
      office.getByRole('button', { name: /start claim|file .*claim/i }).first(),
    ).toBeVisible();
    await expect(office.getByText(/notice window closes day \d+/i)).toBeVisible();
    await expect(office.getByText(/loss day \d+/i).first()).toBeVisible();
  });

  test('The claim amount is always shown as calculated, never entered by the player.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText(/Pool remaining/).first()).toBeVisible();
    // Nothing on the desk asks the player to type an amount.
    expect(
      await office.getByRole('spinbutton').count(),
      'no amount field is offered for typing',
    ).toBe(0);
    test.fail(
      true,
      'gap: stage-05 (Effective: Partial) - no claim form exists, so the state-derived estimate (acres x 12,000c/acre, capped by min(requested, poolRemaining, remainingRecovery), disaster-aid.ts:500-507) is never shown before filing and the desk never says the amount is calculated rather than entered; the published $120/acre rate is rendered nowhere',
    );
    await expect(
      office.getByText(/calculated by the program|not entered by you/i),
    ).toBeVisible();
    await expect(office.getByText(/\$[\d,]+ (estimate|estimated)/i)).toBeVisible();
    await expect(office.getByText(/\$120\s*(\/|per)\s*acre/i)).toBeVisible();
  });

  test('The 30-day notice window, required documents and 45-day lag are visible at the right moments.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    // The required documents are published on the aid row.
    await expect(
      office.getByText(/Documents .*loss_evidence/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: FD-01 (High) and FD-02 (Medium) - the document checklist exists only after filing, and neither the 30-day notice window nor the 45-day payment lag is taught: the notice is measured loss-to-filed from the persisted filing, which a re-filing can rewrite, and dueDay = min(365, reportedDay + 45) shortens the lag near year end; the scheduled grant payment (disaster-aid.ts:302-314) has no due-date surface',
    );
    await expect(office.getByText(/30-day notice/i).first()).toBeVisible();
    await expect(office.getByText(/45[ -]day/i).first()).toBeVisible();
    await expect(office.getByText(/due day \d+/i).first()).toBeVisible();
  });

  test('A duplicate claim is refused with a link to the existing one.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    // The pool row counts the events already filed against it.
    await expect(office.getByText(/filed event/).first()).toBeVisible();
    test.fail(
      true,
      'gap: FD-01 (High) - re-filing the same event/year replaces the first filing (recordAidFiling :89-114), so ALREADY_FILED only guards the claim dedupe key disaster_aid:<kind>:<event>:<field|farm>:<year> (:71-79); there is no claim action to attempt twice and no link to the existing claim - the duplicate copy never names the filing day or its pending status',
    );
    await expect(office.getByText(/already filed on day \d+/i).first()).toBeVisible();
    await expect(
      office.getByRole('link', { name: /existing claim|view claim/i }).first(),
    ).toBeVisible();
  });

  test('The shared pool and recovery cap are visible before and after filing.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText(/Pool remaining/).first()).toBeVisible();
    await expect(office.getByText(/Acre cap /).first()).toBeVisible();
    test.fail(
      true,
      'gap: FD-03 (Medium, Effective: Partial) - the pool and acre cap are shown before filing, but the recovery cap is bucketed by field or the literal farm, so a farm-wide claim and a field claim each carry their own prior-recovery sum and the shared per-event ceiling can be consumed twice; the ceiling is only rendered inside the post-filing Recovery ledger (disaster-desk.tsx:20-64), with no program-terms card and no remaining-eligible sentence',
    );
    await expect(office.getByText(/Ceiling/).first()).toBeVisible();
    await expect(office.getByText(/remaining eligible/i).first()).toBeVisible();
  });

  test('One payment posts as other income, survives the year boundary and appears in the journal/NAV.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Disaster recovery')).toBeVisible();
    test.fail(
      true,
      'gap: FD-02 (Medium) and stage-04 - no disaster claim or payment can be made in the guided UI, so no other-income receipt, journal line or NAV effect exists for aid; when it does settle it is grantReceiptsNight at dueDay = min(365, reportedDay + 45) under the once key settlement:grant:<id>:<year>, so a late-season payment can post before 45 days',
    );
    await expect(office.getByText(/other income/i).first()).toBeVisible();
    await expect(office.getByText(/NAV/i).first()).toBeVisible();
  });

  test('Every rejection has a specific reason and a next valid action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    // The response recap is the only advisory surface on the desk.
    await expect(office.getByText('Response recap')).toBeVisible();
    test.fail(
      true,
      'gap: stage-03 (Observable: Partial) - the desk has no rejection surface; LATE_NOTICE (-> DEADLINE_PASSED with noticeDays), MISSING_DOCUMENT and ALREADY_FILED only come back from the unguided claim tool, NO_LOSS_RECORD stands in for a missing filing, and no next valid action is rendered beside them',
    );
    await expect(office.getByText(/next (step|action)/i).first()).toBeVisible();
    await expect(office.getByText(/notice deadline/i).first()).toBeVisible();
  });

  test('Past claims remain inspectable after the event ends.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText(/filed event/).first()).toBeVisible();
    test.fail(
      true,
      'gap: FD-04 (Medium) - claims are only counted on the aid row: there is no per-event claim history or status table, the event board drops an event when it expires, and get_disaster_aid_status itself omits events without a complete filing',
    );
    await expect(office.getByText(/claim history|past claims/i)).toBeVisible();
  });

  test('No raw tool name, JSON, event id or rejection code appears on a player surface; `ALREADY_FILED` reads as "already filed on day 95 - pending".', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    test.fail(
      true,
      'gap: stage-03 and FD-04 - the desk prints raw tool names ("next read: get_disaster_aid_status", "via file_disaster_aid_documents"), mono document ids and incident ids in the response recap, and the ALREADY_FILED copy never names the filing day or its pending status',
    );
    await expect(office.getByText('get_disaster_aid_status')).toHaveCount(0);
    await expect(office.getByText('file_disaster_aid_documents')).toHaveCount(0);
    await expect(office.getByText(/\bALREADY_FILED\b/)).toHaveCount(0);
    await plainLanguage(page);
  });

  test('The review step shows the event, loss day, acres, documents, calculated estimate and pool remaining before the final confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Aid pools')).toBeVisible();
    test.fail(
      true,
      'gap: FD-01 and FD-06 (Low) - there is no claim form or review step, so none of the event, loss day, acres, documents, estimate or pool lines is restated before a confirm; the filing stores caller acres and the scheduled receipt records the raw caller acres rather than the verified filing acres (:302-314)',
    );
    await expect(office.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(office.getByText(/loss day/i)).toBeVisible();
    await expect(office.getByText(/pool remaining/i).first()).toBeVisible();
  });

  test('Filing and payment each end in a receipt stage with a next step, in one shell with the notice and tracker.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    // The desk is a single shell with the event board and the pool.
    await expect(office.getByText('Disaster recovery')).toBeVisible();
    await expect(office.getByText('Aid pools')).toBeVisible();
    test.fail(
      true,
      'gap: stage-04 - the shell has no filing receipt, no payment receipt and no claim tracker, so there is no next step after filing or payment; the receivable posts at claim and the cash at the due day under settlement:grant:<id>:<year>, neither with a receipt in this shell',
    );
    await expect(office.getByText(/view tracker/i)).toBeVisible();
    await expect(office.getByText(/pool after/i).first()).toBeVisible();
  });

  test('The tracker distinguishes pending from paid and an uncalculated estimate reads "not yet calculated", never $0.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Aid pools')).toBeVisible();
    test.fail(
      true,
      'gap: FD-02 (Medium) and stage-04 - no claim tracker exists, so pending and paid are never distinguished (the due day is min(365, reportedDay + 45) and has no surface), and no estimate label is rendered - an uncalculated estimate cannot read "not yet calculated"',
    );
    await expect(office.getByText(/pending, due day \d+/i)).toBeVisible();
    await expect(office.getByText(/not yet calculated/i)).toBeVisible();
  });

  test('At 360 px the claim form has no horizontal overflow, targets are 44 px, axe is clean, and a test names the duplicate-claim path.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: FD-01 (High) - there is no claim form and no duplicate-claim path to name (a second filing replaces the first instead of being refused), and the desk buttons (tabs, Close) measure below the 44 px target',
    );
    await axeClean(page, { dialog: true });
    await expect(office.getByText(/duplicate claim/i).first()).toBeVisible();
    expect(await shortTargets(office)).toEqual([]);
  });
});
