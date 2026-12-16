import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Negotiated sale - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Private buyer" card in the Market board
 * when a buyer is interested; an offer card in the inbox; a negotiation room
 * screen; settlement in the journal.
 *
 * Analysis (Partially supported): the negotiation engine and the Contract
 * book's Negotiation tab already hide the reservation, publish an accepted
 * band around the engine mark, warn on out-of-band offers, show counters,
 * allow a walk-away and settle an accepted sale, but there is no
 * buyer-interest card or guided open flow, no accept- or hold-firm verb, no
 * deal summary with delivery day and payment terms, and the settlement is a
 * generic tool receipt without a market reference.
 *
 * Results (prompt_results/agent-sales-readiness-v2/44-negotiated-sale-farmer):
 * partial; findings 1 high, 5 medium, 4 low - the hidden reservation can be
 * probed across free same-day reopens (H1), the counter schedule drifts from
 * the acceptance threshold (M1), an accepted deal can be unsettleable (M2) and
 * the agreed price is the farmer's ask, not a cleared quote (M3).
 */
const prompt = loadPrompt('sales-prompts/44-negotiated-sale-farmer.md');

/** The farm office with the Market desk open on the Negotiation tab. */
async function negotiationTab(page: Page): Promise<Locator> {
  await openOffice(page, 'Market');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await office.getByRole('tab', { name: 'Negotiation' }).click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can negotiate a sale from opening offer to settlement without JSON or tool names.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await negotiationTab(page);
    await expect(
      office.getByText(/No open negotiations. Start one from a buyer or supplier card/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no negotiation can be opened from the buyer card - the only entry is a generic open_negotiation form with counterpartyKind and subjectKind inputs',
    );
    await expect(
      office.getByRole('region', { name: 'Negotiation room' }),
    ).toBeVisible();
  });

  test("The buyer's exact reservation is never shown, but a plausible range and clear counter behavior are.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await negotiationTab(page);
    // The reservation is redacted everywhere; no screen prints it.
    await expect(office.getByText(/reservation price/i)).toHaveCount(0);
    await expect(
      office.getByText(/No open negotiations. Start one from a buyer or supplier card/),
    ).toBeVisible();
    // Engine authority (stages 1-2): a caller reserve and fair price are
    // ignored, and the public session exposes a band but never the reservation.
    const { sessionId } = await createSession(page.request);
    try {
      const opened = await submitTurn(page.request, sessionId, [
        {
          name: 'open_negotiation',
          args: {
            counterpartyKind: 'buyer',
            subjectKind: 'output',
            subjectId: 'corn',
            reserve: 1,
            fairPriceCents: 1,
          },
        },
      ]);
      expect(opened.ok, `the negotiation opens: ${opened.code}`).toBe(true);
      expect(
        opened.results[0]?.ignoredArgs,
        'caller reserve and fair price are ignored',
      ).toEqual(['fairPriceCents', 'reserve']);
      expect(opened.results[0]?.details?.['fairPriceCents']).toEqual(
        expect.any(Number),
      );
      expect(opened.results[0]?.details?.['standingSource']).toBe(
        'buyer_standing',
      );
      expect(
        JSON.stringify(opened),
        'the reservation price is redacted from every session view',
      ).not.toContain('reservationPriceCents');
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: with no session there is no accepted band and no counter to read - the hidden-reservation note and BandBar render only inside an open session, three layers deep in the Market desk',
    );
    await expect(office.getByText('Accepted range')).toBeVisible();
  });

  test('The player cannot type an agreed price; settlement pays only the engine-derived agreed price.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await negotiationTab(page);
    await expect(
      office.getByRole('textbox', { name: /agreed price/i }),
      'the agreed price is never an editable control',
    ).toHaveCount(0);
    await expect(
      office.getByRole('spinbutton', { name: /agreed price/i }),
      'the agreed price is never an editable control',
    ).toHaveCount(0);
    test.fail(
      true,
      'gap: there is no settlement step and no screen states that only the engine-derived agreed price is paid',
    );
    await expect(office.getByText(/engine-derived agreed price/i)).toBeVisible();
  });

  test('An out-of-band offer is rejected with a nearby valid range and no session loss.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await negotiationTab(page);
    await expect(
      office.getByText(/No open negotiations. Start one from a buyer or supplier card/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the offer composer (with its below/above-band warnings and nearest-valid button) only exists inside an open session, so no out-of-band rejection can be exercised',
    );
    await expect(
      office.getByRole('button', { name: /Use nearest valid amount/ }),
    ).toBeVisible();
  });

  test("Concessions visibly shrink over rounds so the player can read the buyer's resolve.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await negotiationTab(page);
    await expect(
      office.getByText(/No open negotiations. Start one from a buyer or supplier card/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: concessions are computed per round in the engine, but no delta or hint is shown - the UI renders only the latest counter',
    );
    await expect(office.getByText(/barely moving/i)).toBeVisible();
  });

  test('Payment terms (cash versus receivable) are shown before the deal is confirmed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await negotiationTab(page);
    await expect(
      office.getByText(/No open negotiations. Start one from a buyer or supplier card/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no deal summary with cash versus receivable terms - settlement posts cash immediately and collects no delivery day or terms',
    );
    await expect(
      office.getByRole('region', { name: 'Deal summary' }),
    ).toBeVisible();
  });

  test('A walk-away ends the session cleanly and leaves the buyer available later.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await negotiationTab(page);
    await expect(
      office.getByText(/No open negotiations. Start one from a buyer or supplier card/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: withdraw_negotiation keeps the session and relationship in the engine, but no walk-away state shows the session closed and the buyer still available',
    );
    await expect(
      office.getByText(/remains available for a future lot/i),
    ).toBeVisible();
  });

  test('The settlement ticket reconciles to the deal summary.', async ({ page }) => {
    await startFarm(page);
    const office = await negotiationTab(page);
    await expect(
      office.getByText(/No open negotiations. Start one from a buyer or supplier card/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: revenueCents is not a net key, so the settlement ticket never renders - only the generic receipt\'s four-row money list survives, with no deal summary to reconcile against',
    );
    await expect(
      office.getByRole('region', { name: 'Settlement ticket' }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or buyer id appears on the buyer card, negotiation room or ticket; the buyer is named and the lot is named by product and quantity.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Buyers & elevator' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: buyer cards print the raw counterparty id and read as an internal ledger, and no buyer card names the buyer or the lot by product and quantity',
    );
    await expect(
      office.getByRole('region', { name: 'Buyer card' }),
    ).toBeVisible();
  });

  test('The offer field is bounded, unit-labelled and defaulted inside the range, and shows the effective total beside the per-unit price.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await negotiationTab(page);
    await expect(
      office.getByText(/No open negotiations. Start one from a buyer or supplier card/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the offer composer only exists inside an open session, its field has min=0 and step=0.01 but no unit chip, engine ceiling or effective-total readout',
    );
    await expect(office.getByText(/effective total/i)).toBeVisible();
  });

  test('The range is labelled "typical range", and no screen ever shows the buyer\'s exact reservation.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await negotiationTab(page);
    await expect(office.getByText(/reservation price/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the band is labelled "Accepted range around the engine mark, not the counterparty minimum" - never "typical range for this lot" - and it only renders inside a session',
    );
    await expect(office.getByText(/typical range/i)).toBeVisible();
  });

  test('The deal summary shows price, quantity, total, delivery day and payment terms before Settle is enabled.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await negotiationTab(page);
    await expect(
      office.getByText(/No open negotiations. Start one from a buyer or supplier card/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no deal summary and no Settle button gated on both sides agreeing - only an "Agreed price" line exists on a session',
    );
    await expect(office.getByText('Deal summary')).toBeVisible();
  });

  test('The settlement ends on an in-dialog ticket that reconciles to the agreed price and shows the market reference.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await negotiationTab(page);
    await expect(
      office.getByText(/No open negotiations. Start one from a buyer or supplier card/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: settlement opens the generic action form, and no ticket shows the agreed price against the market reference even though the mark is computed at settlement',
    );
    await expect(
      office.getByRole('button', { name: 'Negotiate another' }),
    ).toBeVisible();
  });

  test('A test names the no-typed-price rule: settlement posts only the engine-derived agreed price, never a player-entered value.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await negotiationTab(page);
    await expect(
      office.getByText(/No open negotiations. Start one from a buyer or supplier card/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no surface states or proves that settlement posts only the engine-derived agreed price - a caller price is merely echoed as ignored in the result',
    );
    await expect(
      office.getByText(/never a player-entered value/i),
    ).toBeVisible();
  });
});
