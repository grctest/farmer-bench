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
      'gap: no notice card, countdown or claim verb - the event card shows the event clock and affected systems, but the 30-day notice deadline is projected only for an event that is already filed (disaster-recovery-view.ts:222-230), and filing is only the unguided claim_disaster_aid specialist tool',
    );
    await expect(
      office.getByRole('button', { name: /start claim|file .*claim/i }).first(),
    ).toBeVisible();
    await expect(office.getByText(/notice window closes day \d+/i)).toBeVisible();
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
      'gap: no claim form exists, so the state-derived estimate (acres x rate, disaster-aid.ts:328-335) is never shown before filing and the desk never says the amount is calculated rather than entered',
    );
    await expect(
      office.getByText(/calculated by the program|not entered by you/i),
    ).toBeVisible();
    await expect(office.getByText(/\$[\d,]+ (estimate|estimated)/i)).toBeVisible();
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
      'gap: the document checklist exists only after filing, and neither the 30-day notice window nor the 45-day payment lag is taught: the notice countdown appears only for an already-filed event and the scheduled grant payment (disaster-aid.ts:302-314) has no due-date surface',
    );
    await expect(office.getByText(/30-day notice/i).first()).toBeVisible();
    await expect(office.getByText(/45[ -]day/i).first()).toBeVisible();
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
      'gap: the engine returns ALREADY_FILED and language.ts:99-100 explains it in words, but there is no claim action to attempt twice and no link to the existing claim - the duplicate copy never names the filing day or its pending status',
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
      'gap: the pool and acre cap are shown before filing, but the shared recovery ceiling is only rendered inside the post-filing Recovery ledger (disaster-desk.tsx:20-64) - no program-terms card pairs the cap with the pool, and there is no remaining-eligible sentence',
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
      'gap: no disaster claim or payment can be made in the guided UI, so no other-income receipt, journal line or NAV effect exists for aid',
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
      'gap: the desk has no rejection surface; LATE_NOTICE, MISSING_DOCUMENT and ALREADY_FILED only come back from the unguided claim tool, and no next valid action is rendered beside them',
    );
    await expect(office.getByText(/next (step|action)/i).first()).toBeVisible();
  });

  test('Past claims remain inspectable after the event ends.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText(/filed event/).first()).toBeVisible();
    test.fail(
      true,
      'gap: claims are only counted on the aid row - there is no per-event claim history or status table, and the event board drops an event when it expires',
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
      'gap: the desk prints raw tool names ("next read: get_disaster_aid_status", "via file_disaster_aid_documents"), mono document ids and incident ids in the response recap, and the ALREADY_FILED copy never names the filing day or its pending status',
    );
    await expect(office.getByText('get_disaster_aid_status')).toHaveCount(0);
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
      'gap: there is no claim form or review step, so none of the event, loss day, acres, documents, estimate or pool lines is restated before a confirm',
    );
    await expect(office.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(office.getByText(/loss day/i)).toBeVisible();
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
      'gap: the shell has no filing receipt, no payment receipt and no claim tracker, so there is no next step after filing or payment',
    );
    await expect(office.getByText(/view tracker/i)).toBeVisible();
  });

  test('The tracker distinguishes pending from paid and an uncalculated estimate reads "not yet calculated", never $0.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Aid pools')).toBeVisible();
    test.fail(
      true,
      'gap: no claim tracker exists, so pending and paid are never distinguished, and no estimate label is rendered - an uncalculated estimate cannot read "not yet calculated"',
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
      'gap: there is no claim form and no duplicate-claim path to name, and the desk buttons (tabs, Close) measure below the 44 px target',
    );
    await axeClean(page, { dialog: true });
    await expect(office.getByText(/duplicate claim/i).first()).toBeVisible();
    expect(await shortTargets(office)).toEqual([]);
  });
});
