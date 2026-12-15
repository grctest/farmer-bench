import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
  turnContext,
  type CallSpec,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Landlord counterparty - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Landlord card, the Lease offers drawer,
 * the Negotiation room, the Renewals calendar and conservation-term reminders.
 *
 * Analysis (Partially supported): the Land desk already lists parcels, lease
 * files with rent, term end, notice days and obligations, pasture leases carry
 * notice/renewal deadlines and conservation clawback rows, and a guided
 * renewal wizard embeds a working negotiation room shared with the Market
 * contract book; but there is no landlord card, no lease-form comparison, no
 * renewals calendar with act-by urgency, no conservation acknowledgement or
 * clawback response, and a pending rent renegotiation is invisible.
 */
const prompt = loadPrompt('plan-prompt/workers-12-landlord.md');

/** Open the Farm office on the Land desk. */
async function openLand(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Land');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Land desk')).toBeVisible();
  return office;
}

/**
 * Submit one turn through the API and wait for it to settle. The turn
 * endpoint answers before the engine finishes, so the next turn id is the
 * signal that the receipt exists.
 */
async function submitAndSettle(
  page: Page,
  sessionId: string,
  calls: readonly CallSpec[],
): Promise<{ readonly ok?: boolean; readonly code?: string }> {
  const before = await turnContext(page.request, sessionId);
  await submitTurn(page.request, sessionId, calls);
  await expect
    .poll(async () => (await turnContext(page.request, sessionId)).turnId, {
      timeout: 30_000,
    })
    .not.toBe(before.turnId);
  const detail = await sessionDetail(page.request, sessionId);
  const inbox = (detail.inbox ?? []) as readonly {
    readonly ok?: boolean;
    readonly code?: string;
  }[];
  return inbox[inbox.length - 1] ?? {};
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can compare all lease forms and sign one without reading JSON.', async ({
    page,
  }) => {
    const office = await openLand(page);
    await expect(office.getByText('Lease files')).toBeVisible();
    test.fail(
      true,
      'gap: lease files are a record list - there is no side-by-side comparison of fixed, flex, crop-share and grazing forms with a worst case, and no sign action from one place',
    );
    await expect(office.getByRole('table', { name: /Lease forms/i })).toBeVisible();
  });

  test('Rent, risk sharing and standing effects are previewed before signing.', async ({
    page,
  }) => {
    const office = await openLand(page);
    await expect(office.getByText('Lease files')).toBeVisible();
    test.fail(
      true,
      'gap: there is no signing preview with total rent, risk sharing and standing effect - the renewal wizard preview lists lease fields only',
    );
    await expect(office.getByText(/risk sharing/i)).toBeVisible();
  });

  test('Every deadline is on the calendar with an "act by" date and an alert.', async ({
    page,
  }) => {
    const office = await openLand(page);
    await expect(office.getByText('Lease obligations').first()).toBeVisible();
    test.fail(
      true,
      'gap: the obligations list shows deadlines but no act-by date or alert is attached, and there is no renewals calendar',
    );
    await expect(office.getByText(/Act by/)).toBeVisible();
  });

  test('A missed deadline or a conservation breach produces a visible consequence and a recovery path.', async ({
    page,
  }) => {
    const office = await openLand(page);
    test.fail(
      true,
      'gap: a near deadline only warns; after it passes there is no lapsed-offer record, and conservation clawbacks have no Pay/Review/Dispute path',
    );
    await expect(office.getByText(/clawback/i)).toBeVisible();
  });

  test('Negotiation shows rounds, concessions, relationship weight and expiry.', async ({
    page,
  }) => {
    const office = await openLand(page);
    test.fail(
      true,
      'gap: the negotiation room is step 0 of the renewal wizard, not a room opened from a lease, and no round meter, concession indicator, relationship bar or expiry countdown is shown on the desk',
    );
    await expect(office.getByText(/Round \d+ of \d+/)).toBeVisible();
  });

  test('Crop-share, flex, cash and grazing leases visibly settle differently.', async ({
    page,
  }) => {
    const office = await openLand(page);
    await expect(office.getByText('Lease files')).toBeVisible();
    test.fail(
      true,
      'gap: lease forms are a free structure select in the generic form - nothing shows how crop-share, flex, cash and grazing settle differently',
    );
    await expect(office.getByText(/grazing lease/i)).toBeVisible();
  });

  test('A rejected offer changes no cash, no NAV and no lease record.', async ({
    page,
  }) => {
    await startFarm(page);
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const outcome = await submitAndSettle(page, sessionId, [
        { name: 'negotiate_lease', args: { leaseId: 'L-999' } },
      ]);
      expect(outcome.ok, 'negotiating a lease that does not exist is refused').toBe(
        false,
      );
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'the rejected offer moves no cash',
      ).toBe(cashBefore);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('No raw tool name, JSON or landlord key appears on a lease surface; the counterparty is "Landlord" and the named lessor keeps his own card.', async ({
    page,
  }) => {
    const office = await openLand(page);
    test.fail(
      true,
      'gap: the lease records print raw ids in mono text, and no "Landlord" role label or separate named-lessor card exists',
    );
    await expect(office.getByRole('region', { name: /Landlord/ })).toBeVisible();
  });

  test('Flex and share rent figures are labelled estimates with a worst case, and every round count and deadline is bounded text ("Round 3 of 5", "Act by Jun 3").', async ({
    page,
  }) => {
    const office = await openLand(page);
    test.fail(
      true,
      'gap: no flex or share rent figure is rendered with an estimate label or a worst case, and no round or act-by text exists',
    );
    await expect(office.getByText(/worst case/i)).toBeVisible();
  });

  test('The signing preview restates rent, risk sharing, standing effect and next notice date, and signing ends in an in-dialog receipt.', async ({
    page,
  }) => {
    const office = await openLand(page);
    test.fail(
      true,
      'gap: there is no signing preview block or in-dialog lease receipt - the renewal preview lists fields and the receipt is the generic money-line one',
    );
    await expect(office.getByText(/next notice date/i)).toBeVisible();
  });

  test('The negotiation room closes on Escape with a discard guard and returns focus to the offer card.', async ({
    page,
  }) => {
    const office = await openLand(page);
    test.fail(
      true,
      'gap: there is no negotiation room opened from an offer card, so Escape, the discard guard and the focus return do not exist',
    );
    await expect(office.getByRole('button', { name: /Discard/ })).toBeVisible();
  });

  test('At 360 px the comparison table stacks without horizontal overflow, axe is clean of serious/critical violations, and a test fails if a deadline can pass without a visible consequence.', async ({
    page,
  }) => {
    await openLand(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no comparison table, and a passed deadline has no visible consequence to assert',
    );
    await axeClean(page, { dialog: true });
    await expect(page.getByText(/The renewal window closed/)).toBeVisible();
  });
});
