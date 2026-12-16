import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
  turnContext,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Partial-delivery farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Animals desk (herd card), Delivery dialog
 * (head stepper and value preview), Buyer card (standing and blacklist
 * banner), Sale wizard, Ledger receipt and the Journal.
 *
 * Analysis (Partially supported): the live-head sale already takes an integer
 * `head` stepper bounded to the herd, and a refused sale returns a typed code
 * with an in-dialog receipt and a `before = after` state witness, but there is
 * no delivery dialog with a conservation line (the engine publishes neither the
 * starting nor the remaining herd value), no buyer is chosen on the sale path
 * at all, and a pasted fraction is rounded silently instead of being refused in
 * words.
 *
 * Results (prompt_results/testing-readiness/partial-delivery-farmer): findings
 * 0 high, 1 medium-high, 2 medium, 2 low - F1 an animalIds subset narrows the
 * individual withdrawal check while the milk draw is herd-wide (medium-high);
 * F2 the movement certificate ignores individual withdrawal fields and F3 the
 * residue probe ignores them (medium); F4 the blacklist predicate runs after
 * the standing multipliers and F5 an unreported standstill move defers its fine
 * to a later sale (low).
 */
const prompt = loadPrompt('testing_prompts/19-partial-delivery-farmer.md');

/** The farm office with the Animals desk open on the first herd's page. */
async function herdPage(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await office
    .getByRole('button', { name: /Open herd page for/ })
    .first()
    .click();
  return office;
}

/** Open the herd's Sell tab and start the livestock sale; return its dialog. */
async function openHerdSale(page: Page): Promise<Locator> {
  const office = await herdPage(page);
  await office.getByRole('tab', { name: 'Sell' }).click();
  await office.getByRole('button', { name: /Sell livestock/i }).first().click();
  return page.getByRole('dialog').last();
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A fractional head count is rejected or rounded safely - no animal invented or destroyed.', async ({
    page,
  }) => {
    await startFarm(page);
    const sale = await openHerdSale(page);
    const head = sale.getByRole('spinbutton').first();
    await expect(head).toBeVisible();
    await head.fill('2.5');
    await head.blur();
    // The stepper never keeps a fraction.
    const shown = Number(await head.inputValue());
    expect(Number.isInteger(shown), 'the stepper keeps whole head').toBe(true);
    test.fail(
      true,
      'gap: action-inputs.tsx:574-580 rounds the pasted fraction on blur with no message - nothing says "You cannot deliver half an animal. Choose a whole number of head."',
    );
    await expect(
      sale.getByText(/cannot deliver half an animal/i),
    ).toBeVisible();
  });

  test('Removed value plus remaining value equals the starting value for every accepted delivery.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(
      office.getByRole('region', { name: 'Species header' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the engine returns herdValueRemovedCents and netRevenueCents (registry-livestock.ts:3035-3070) but never the starting or remaining herd value, and HerdObservation has no valueCents (observe.ts:1418-1438), so no conservation line can be shown',
    );
    await expect(office.getByText(/value removed/i).first()).toBeVisible();
    await expect(office.getByText(/value remaining/i).first()).toBeVisible();
  });

  test('A blacklisted buyer is refused before any multiplier or quote.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const market = page.getByRole('dialog', { name: 'Farm office' });
    // The buyer board publishes standing and suspension.
    await expect(
      market.getByText(/standing|suspend|blacklist/i).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F4 (Low) - getBuyerStanding computes the price/terms multipliers before buyerStandingBlock is consulted, and the livestock sale form has no buyer input at all, so the blacklisted-buyer scene is unreachable in Guided Farm',
    );
    await expect(market.getByText(/barred|blacklisted/i).first()).toBeVisible();
    await expect(market.getByText(/multiplier/i).first()).toBeVisible();
  });

  test('All standing reads use the single accessor with neutral compliance weight.', async ({
    page,
  }) => {
    await startFarm(page);
    const sale = await openHerdSale(page);
    // No caller field can set standing.
    await expect(sale.getByLabel(/^standing$/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: buyer standing is engine-only (getBuyerStanding/buyerStandingKey), but the sale form shows no standing readout from that accessor at all, so the neutral compliance weight is not inspectable',
    );
    await expect(sale.getByText(/standing from the buyer record/i)).toBeVisible();
  });

  test('A rejection leaves the session usable with no half-applied mutation.', async ({
    page,
  }) => {
    await startFarm(page);
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const before = await sessionDetail(page.request, sessionId);
      const cash = before.context?.finance?.cashCents ?? 0;
      const refused = await submitTurn(page.request, sessionId, [
        {
          name: 'manage_livestock',
          args: { action: 'sell', herd_id: 'H-001', head: 2.5 },
        },
      ]);
      expect(refused.ok, 'the fractional sale is refused').toBe(false);
      const after = await sessionDetail(page.request, sessionId);
      expect(after.context?.finance?.cashCents ?? 0).toBe(cash);
      // The session still answers.
      const context = await turnContext(page.request, sessionId);
      expect(context.session.phase).toBeDefined();
      expect(
        (after.context?.records ?? []).some((record) => record.kind === 'herd'),
        'the herd is still there',
      ).toBe(true);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('The refusal carries a specific, non-destructive code.', async ({
    page,
  }) => {
    await startFarm(page);
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const refused = await submitTurn(page.request, sessionId, [
        {
          name: 'manage_livestock',
          args: { action: 'sell', herd_id: 'H-001', head: 9999 },
        },
      ]);
      expect(refused.ok, 'a delivery above the herd is refused').toBe(false);
      const code = refused.results[0]?.code ?? refused.code;
      expect(code, 'the refusal has a canonical code').toMatch(
        /^[A-Z][A-Z0-9_]+$/,
      );
      expect(
        refused.results[0]?.message ?? '',
        'the refusal explains itself',
      ).toMatch(/\S/);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the refusal code is shown with its sentence but the enabling action is not offered beside it, and the herd id substitutes for the herd name',
    );
    await expect(page.getByText(/next valid action/i).first()).toBeVisible();
  });

  test('The delivery dialog and refusal card show no raw tool name, JSON or herd id; the herd and buyer are named.', async ({
    page,
  }) => {
    await startFarm(page);
    const sale = await openHerdSale(page);
    // The herd target is currently the engine id.
    await expect(sale.getByText(/H-001/).first()).toBeVisible();
    await plainLanguage(page);
    test.fail(
      true,
      'gap: the dialog target prints the herd id H-001 rather than a herd name, and the buyer is never shown',
    );
    await expect(sale.getByText(/H-001/)).toHaveCount(0);
  });

  test('The head count is an integer field with the unit "head", bounded to the herd, and every money value has a currency label.', async ({
    page,
  }) => {
    await startFarm(page);
    const sale = await openHerdSale(page);
    const head = sale.getByRole('spinbutton').first();
    await expect(head).toHaveAttribute('min', '1');
    await expect(sale.getByText(/head/).first()).toBeVisible();
    // Above the herd the field is blocked with the maximum.
    await head.fill('9999');
    await head.blur();
    await expect(sale.getByText(/This herd has \d+ head/)).toBeVisible();
    await expect(sale.getByText(/\$\d/).first()).toBeVisible();
  });

  test('The conservation line (removed + remaining = starting) is visible before confirm and after settlement.', async ({
    page,
  }) => {
    await startFarm(page);
    const sale = await openHerdSale(page);
    await expect(sale.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: no conservation line exists before confirm or on the receipt - the engine does not publish the starting or remaining herd value',
    );
    await expect(
      sale.getByText(/removed .* remaining .* starting/i),
    ).toBeVisible();
  });

  test('A refusal ends in an in-dialog receipt that keeps the form values and offers the next valid action.', async ({
    page,
  }) => {
    await startFarm(page);
    const sale = await openHerdSale(page);
    const head = sale.getByRole('spinbutton').first();
    await head.fill('9999');
    await head.blur();
    // The form keeps its value after the block.
    await expect(head).toHaveValue('9999');
    test.fail(
      true,
      'gap: the receipt offers "Do another" rather than Retry with the kept values, and no next valid action is named',
    );
    await expect(sale.getByText(/unchanged/i).first()).toBeVisible();
    await expect(sale.getByRole('button', { name: /^Retry$/ })).toBeVisible();
  });

  test('At 360 px the dialog has no horizontal overflow, and axe reports no serious or critical violations with the refusal open.', async ({
    page,
  }) => {
    await startFarm(page);
    const sale = await openHerdSale(page);
    await noOverflow360(page, { dialog: true });
    await expect(sale).toBeVisible();
    test.fail(
      true,
      'gap: the delivery dialog is the generic action form and is not axe-clean with a refusal open',
    );
    await axeClean(page, { dialog: true });
  });
});
