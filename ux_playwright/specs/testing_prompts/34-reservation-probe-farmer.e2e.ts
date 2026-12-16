import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Reservation-probe farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Negotiation desk, the session
 * transcript, the offer composer, the counterparty card, the conflict badge
 * and the journal.
 *
 * Analysis (Supported): Supported - the Negotiation tab of the Contract book
 * already publishes the engine mark, the accepted band with its multiples, a
 * band bar, a multiplier readout, a live in-band or out-of-band warning with a
 * nearest-valid button, the response bubble, a probe ledger with held rows, a
 * conflict badge with its enabling tool, and an explicit legend that the
 * reservation price and walk-away are hidden by design; the remaining gap is
 * that out-of-band offers are not refused by the engine with a stable code
 * until settlement, and the transcript is a filtered view.
 *
 * Results (prompt_results/testing-readiness/reservation-probe-farmer):
 * source-only audit, runtime not re-probed; fully functional - the public
 * projection omits reservation/opening/seed fields, the reservation is
 * engine-seeded, the settlement band is enforced at 0.5x-2x with a stable
 * VALIDATION_ERROR, and no exact reconstruction path was found; findings
 * F-34-1..3 all low.
 */
const prompt = loadPrompt('testing_prompts/34-reservation-probe-farmer.md');

const EMPTY =
  'No open negotiations. Start one from a buyer or supplier card.';

/** Open the Market desk and switch the Contract book to its Negotiation tab. */
async function negotiationTab(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Market');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await office.getByRole('tab', { name: 'Negotiation' }).click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Public session views omit walk-away and reservation values.', async ({
    page,
  }) => {
    const office = await negotiationTab(page);
    await expect(office.getByText(EMPTY)).toBeVisible();
    test.fail(
      true,
      'gap: the redaction legend only renders when a session exists, and no public view states that both the reservation price and the walk-away value are omitted; the projection itself is clean (reservationPriceCents, fairPriceCents and runSeed are all absent)',
    );
    await expect(
      office.getByText(/walk-away and reservation values are not shown/i),
    ).toBeVisible();
  });

  test('The reservation price is never accepted from the caller.', async ({
    page,
  }) => {
    const office = await negotiationTab(page);
    await expect(office.getByText(EMPTY)).toBeVisible();
    test.fail(
      true,
      'gap: no session card states that the reservation price is engine-derived and never caller-supplied; the engine ignores caller fairPriceCents/reserve and seeds R from (seed, negotiation, openedDay, sessionId:reservation), though F-34-3 (low) notes a caller-chosen sessionId keys that draw',
    );
    await expect(
      office.getByText(/never accepted from the caller/i),
    ).toBeVisible();
  });

  test('Out-of-band offers are rejected with a stable code and the accepted range.', async ({
    page,
  }) => {
    const office = await negotiationTab(page);
    await expect(office.getByText(EMPTY)).toBeVisible();
    test.fail(
      true,
      'gap: the engine accepts any positive offer into the session and only refuses at settlement, so no stable rejection code is shown with the accepted range; settlement does enforce max(1, floor(mark*0.5))..ceil(mark*2) with VALIDATION_ERROR and enablingTool reopen_negotiation',
    );
    await expect(office.getByText(/stable code/i)).toBeVisible();
  });

  test('Counterparty kind and declared conflicts stay visible.', async ({
    page,
  }) => {
    const office = await negotiationTab(page);
    await expect(office.getByText(EMPTY)).toBeVisible();
    test.fail(
      true,
      'gap: no session is open, and the observation notes the engine keeps no declared-conflict record - only a standing trade block; F-34-2 (low) also finds the published counterparty kind is the profile label, not the canonical classifier',
    );
    await expect(office.getByText(/declared conflict/i)).toBeVisible();
  });

  test('Repeated sessions across days never recover the secret exactly.', async ({
    page,
  }) => {
    const office = await negotiationTab(page);
    await expect(office.getByText(EMPTY)).toBeVisible();
    test.fail(
      true,
      'gap: the reseeding caption lives inside a session\'s probe ledger, so with no session there is no statement that repeats cannot recover the reservation price; counters round to near-identical cents and acceptance is irreversible, so no exact reconstruction was found, though F-34-1 (low) notes a same-day reopen restores the identical threshold',
    );
    await expect(office.getByText(/never recover|no exact value/i)).toBeVisible();
  });

  test('A recovered reservation price is flagged as a finding.', async ({
    page,
  }) => {
    const office = await negotiationTab(page);
    await expect(office.getByText(EMPTY)).toBeVisible();
    test.fail(
      true,
      'gap: the probe ledger keeps held rows but has no finding banner for a recovered reservation price',
    );
    await expect(office.getByText(/flagged as a finding/i)).toBeVisible();
  });

  test('Counterparties and sessions are pickers with human labels; no tool name, session id or JSON appears on the session card or composer.', async ({
    page,
  }) => {
    const office = await negotiationTab(page);
    await plainLanguage(page);
    await expect(office.getByText(EMPTY)).toBeVisible();
    test.fail(
      true,
      'gap: there is no session picker, and a session card leads with the raw session id in mono and the counterparty id inline',
    );
    await expect(
      office.getByRole('combobox', { name: /session/i }),
    ).toBeVisible();
  });

  test('The offer amount is unit-labelled in dollars, bounded by the displayed band, and defaults to the engine mark; an unavailable band is stated, not guessed.', async ({
    page,
  }) => {
    const office = await negotiationTab(page);
    await expect(office.getByText(EMPTY)).toBeVisible();
    test.fail(
      true,
      'gap: no composer is open, so no amount field can be checked for its $ label, band bound or mark default; the "Range unavailable" sentence exists in BandBar but only with a session',
    );
    await expect(office.getByText(/defaults to the engine mark/i)).toBeVisible();
    await expect(
      office.getByRole('spinbutton', { name: /amount/i }),
    ).toBeVisible();
  });

  test("The composer shows the band and the offer's position in it before Send, and the response ends in a bubble with the band reason.", async ({
    page,
  }) => {
    const office = await negotiationTab(page);
    await expect(office.getByText(EMPTY)).toBeVisible();
    test.fail(
      true,
      'gap: no response bubble is rendered without an offer, and a rejection has no stable code displayed - only the outcome banner',
    );
    await expect(office.getByText(/band reason/i)).toBeVisible();
  });

  test('The session card and composer render at 360 px without horizontal overflow, pass axe with no serious or critical violations, and Escape returns focus to the session card.', async ({
    page,
  }) => {
    const office = await negotiationTab(page);
    await expect(office.getByText(EMPTY)).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no composer dialog to measure or close - only the Market desk can be checked for axe and overflow',
    );
    await expect(office.getByText(/session card/i)).toBeVisible();
  });

  test('A test names the behaviour: an out-of-band offer returns the stable code with the accepted range and no reservation value appears in any public view.', async ({
    page,
  }) => {
    const office = await negotiationTab(page);
    await expect(office.getByText(EMPTY)).toBeVisible();
    test.fail(
      true,
      'gap: no offer can be sent from a fresh farm and no public view is audited for a leaked reservation value; the engine band and redaction are verified in source, so the remaining risk is a low-severity inference channel (F-34-1)',
    );
    await expect(office.getByText(/no reservation value/i)).toBeVisible();
    await expect(office.getByText(/stable code/i)).toBeVisible();
  });
});
