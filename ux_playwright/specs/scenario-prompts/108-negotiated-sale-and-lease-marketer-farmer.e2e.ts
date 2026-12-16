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
 * Negotiated-sale-and-lease marketer farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Negotiation table on the farmstead map
 * with buyer and landlord tabs, a round timeline, a range bar that never
 * reveals the reservation, a relationship chip, an expiry meter and an accept
 * or walk-away footer; a signed-lease card and a sale receipt; suggestion
 * cards when a session is about to expire.
 *
 * Analysis (Partially supported): a real negotiation room exists with rounds,
 * offers, an engine-mark band, a probe ledger and a response bubble for both
 * buyer and landlord sessions, and the hidden reservation is correctly
 * withheld, but there is no accept-counter verb, no expiry meter, no
 * relationship chip labelled fixed or live, no fee-and-net deal block before
 * acceptance, and no in-dialog sale receipt or signed-lease card.
 *
 * Results (prompt_results/agent-readiness-v6/negotiated-sale-and-lease-marketer-farmer):
 * overall Partially functional; findings 0 critical, 1 high, 0 medium, 1 low
 * (NEG-01, NEG-02); sessions, redaction, bounded counterquotes, in-session
 * relationship updates, the expiry sweep and the negotiated crop sale are
 * implemented, but the negotiated lease loop cannot be entered (NEG-01) and an
 * accepted session never goes stale before settlement (NEG-02).
 */
const prompt = loadPrompt('scenario-prompts/108-negotiated-sale-and-lease-marketer-farmer.md');

/** The farm office dialog opened on the Market desk, then one book tab. */
async function marketTab(page: Page, tab: string): Promise<Locator> {
  await openOffice(page, 'Market');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await office.getByRole('tab', { name: tab, exact: true }).click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The hidden reservation is never displayed or inferable from a single counter.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketTab(page, 'Negotiation');
    await expect(office.getByText(/No open negotiations/)).toBeVisible();
    // No reservation figure is ever put on the table.
    await expect(office.getByText(/reservation/i)).toHaveCount(0);
  });

  test('An expired session cannot settle a sale or set a lease rent.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketTab(page, 'Negotiation');
    await expect(office.getByText(/No open negotiations/)).toBeVisible();
    test.fail(
      true,
      'gap: the engine refuses a settled expired session, but the footer never explains it - there is no expiry meter and no "Session expired - start a fresh table" with the expiry time; NEG-02: the Night sweep only expires open sessions, so an accepted quote from an earlier season still settles (the sale is band-checked, the lease is not)',
    );
    await expect(
      office.getByText(/Session expired - start a fresh table/i),
    ).toBeVisible();
  });

  test('The relationship factor is labelled as fixed or live for the current session.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketTab(page, 'Negotiation');
    await expect(office.getByText(/No open negotiations/)).toBeVisible();
    test.fail(
      true,
      'gap: only a relationship score "{n}/100" is printed; relationshipFactor and whether it is fixed for the session are never shown (stage 3: conceded rounds do update relationshipScore/relationshipFactor, so the factor is live, not fixed)',
    );
    await expect(office.getByText(/fixed for this session/i)).toBeVisible();
  });

  test('An accepted sale posts one receipt, and a signed lease has notices and a unique id.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketTab(page, 'Contracts');
    await expect(
      office.getByText(/No forward, basis, HTA or min-price contracts/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: settlement ends in the generic action receipt; there is no sale receipt kept beside the session and no signed-lease card with notices and a unique lease id; NEG-01 (High): no lease branch exists in the subject-mark resolver, so a parcel subject is rejected at open_negotiation and the lease half of the strategy is dead even though binding, band clamp, identity gate and notices are implemented',
    );
    await expect(office.getByText(/lease id/i)).toBeVisible();
    await expect(office.getByText(/notice/i).first()).toBeVisible();
  });

  test('Walking away is available at every round and its consequence is shown.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketTab(page, 'Negotiation');
    await expect(office.getByText(/No open negotiations/)).toBeVisible();
    test.fail(
      true,
      'gap: the walk-away verb exists only with an open session, and the consequence ("the buyer may remember") is never shown - there is no relationship chip to carry the result',
    );
    await expect(office.getByText(/buyer may remember|standing/i)).toBeVisible();
  });

  test('Any number the engine does not publish shows "unavailable", never a guess.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketTab(page, 'Contracts');
    // The book marks what the engine does not publish instead of inventing it.
    await expect(
      office.getByText(/the engine does not publish a live quote/),
    ).toBeVisible();
  });

  test('No tool name, JSON or session id on the table; a lease is identified by parcel and term.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketTab(page, 'Negotiation');
    await plainLanguage(page);
    await expect(office.getByText(/No open negotiations/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no negotiation table to check, and a lease is never identified by parcel and term on this surface',
    );
    await expect(office.getByText(/parcel/i).first()).toBeVisible();
    await expect(office.getByText(/term/i).first()).toBeVisible();
  });

  test('Every number is bounded and unit-labelled: the offer within its published bounds, $/bu and $/acre/year, with fees and net separated from the headline.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketTab(page, 'Contracts');
    // Market money is unit-labelled on the price board.
    await expect(office.getByText(/\$\d[\d,.]*\//).first()).toBeVisible();
    test.fail(
      true,
      'gap: the offer field is an unbounded number (min 0) with band warnings after typing; there is no stepper bounded by the published band and no $/acre/year rent unit or fee/net split',
    );
    await expect(office.getByText(/\/acre\/year/).first()).toBeVisible();
    await expect(office.getByText(/net after fees/i)).toBeVisible();
  });

  test('The deal is visible before commitment: headline, fees, net - and for a lease the notices - before Accept.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketTab(page, 'Negotiation');
    await expect(office.getByText(/No open negotiations/)).toBeVisible();
    test.fail(
      true,
      'gap: the footer has no deal block - fees, net received, rent plus notices taken on and what settles are absent before acceptance',
    );
    await expect(office.getByText(/fees/i).first()).toBeVisible();
    await expect(office.getByText(/net/i).first()).toBeVisible();
  });

  test('Acceptance ends in the sale receipt or lease card in-dialog, and the hidden reservation is never displayed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketTab(page, 'Negotiation');
    await expect(office.getByText(/No open negotiations/)).toBeVisible();
    test.fail(
      true,
      'gap: acceptance has no in-dialog receipt or lease card with "Start another table"; the settlement opens the generic action shell instead',
    );
    await expect(
      office.getByRole('button', { name: /Start another table/i }),
    ).toBeVisible();
    await expect(office.getByText(/reservation/i)).toHaveCount(0);
  });

  test('360 px has no horizontal overflow and axe is clean; a test names that an expired session cannot settle.', async ({
    page,
  }) => {
    await startFarm(page);
    await marketTab(page, 'Negotiation');
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the table has no expired-session state to name (no expiry meter, no footer reason), and the Market desk has not been shown axe-clean',
    );
    await axeClean(page, { dialog: true });
    await expect(page.getByText(/expired/i).first()).toBeVisible();
  });
});
