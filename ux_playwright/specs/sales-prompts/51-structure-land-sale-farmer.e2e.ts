import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Structure and land sale - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Holdings" card with land and structures;
 * a parcel card with a sale action; a blocked-sale card when a crop is
 * growing; the net-worth card.
 *
 * Analysis (Partially supported): `sell_land` already prices an engine quote,
 * posts closing costs, capital gain and net cash, and a growing crop is
 * refused with named `terminate_crop` and `harvest_field` remedies; but the
 * parcel surface has no sale sheet, the block is only discovered after
 * submitting, the receipt truncates the gain and net, structures have only a
 * generic specialist sale form, and nothing states the NAV effect.
 *
 * Results (prompt_results/agent-sales-readiness-v2/51-structure-land-sale-farmer):
 * PASS WITH FINDINGS; findings 0 high, 0 medium, 3 low - the structures slice
 * names a read-only enabling tool instead of `sell_structure` (FB-51-01),
 * `sell_structure` measures gain/loss against its own quote (FB-51-02) and a
 * below-basis land sale leaves unabsorbed basis with no loss posted (FB-51-03);
 * the prompt's "no structure sale tool" premise is stale, the tool exists.
 */
const prompt = loadPrompt('sales-prompts/51-structure-land-sale-farmer.md');

/** The Land desk in the Farm office. */
async function landDesk(page: Page) {
  await openOffice(page, 'Land');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can open a parcel and see its value, gain, costs and net before selling.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await landDesk(page);
    // The parcel table is real: acres, tenure, soil, rent, owner, expiry.
    const parcels = office.getByRole('table').first();
    await expect(parcels.getByRole('columnheader', { name: 'Acres' })).toBeVisible();
    await expect(parcels.getByRole('columnheader', { name: 'Tenure' })).toBeVisible();
    await expect(parcels.getByRole('columnheader', { name: 'Soil' })).toBeVisible();
    // But no sale sheet: no value, gain, closing costs or net on the card.
    await expect(office.getByText(/closing costs/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the parcel surface has no sale sheet - quote, basis, closing costs and net exist only after the sale, so the only path is select -> Sell -> submit -> read receipt',
    );
    await expect(office.getByText(/closing costs/i)).toBeVisible();
    await expect(office.getByText(/net proceeds/i)).toBeVisible();
  });

  test('A parcel under a growing crop is blocked with the reason and at least one way forward.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await landDesk(page);
    // The parcel rows carry no crop stand, so the block cannot be seen first.
    await expect(
      office.getByRole('table').first().getByRole('columnheader', { name: 'Acres' }),
    ).toBeVisible();
    await expect(office.getByText(/growing crop|harvest day/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the block is discovered only after clicking Sell - parcel records carry no crop stand, Sell stays enabled, and there is no block card with Harvest, Abandon or Wait',
    );
    await expect(office.getByText(/growing crop|harvest day/i)).toBeVisible();
  });

  test('Selling posts cash, removes the parcel and updates net worth.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'sell-land');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    // A receipt posts the settlement lines, but no NAV statement follows.
    await expect(action.getByText(/Receipt/)).toBeVisible();
    test.fail(
      true,
      'gap: the receipt posts cash lines but states no net-worth effect, and the land bucket is a generic ledger table with no statement or link',
    );
    await expect(action.getByText(/net worth/i)).toBeVisible();
  });

  test('No button is offered for an action that cannot happen; unsellable structures say so.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await landDesk(page);
    // Structures are only a raw asset-sales slice; no held-asset copy.
    await expect(office.getByRole('heading', { name: 'Easements' })).toBeVisible();
    await expect(office.getByText(/held asset|no sale available/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: no structure card states "held asset - contributes to net worth, no sale available"; sell_structure is reachable only as a generic specialist form, so the button either exists without context or not at all',
    );
    await expect(office.getByText(/held asset|no sale available/i)).toBeVisible();
  });

  test('The settlement ticket reconciles to the preview.', async ({ page }) => {
    await startFarm(page);
    const action = await openAction(page, 'sell-land');
    await action.getByRole('button', { name: 'Review' }).click();
    // The preview is a generic dry-run, not an itemized ticket.
    await expect(action.getByRole('button', { name: /^(Do it|Run check)$/ })).toBeVisible();
    test.fail(
      true,
      'gap: there is no settlement ticket to reconcile to a preview - the four-line receipt cap cannot keep salePrice, basis, gain, closing costs, net and payoff together',
    );
    await expect(action.getByText(/settlement/i)).toBeVisible();
  });

  test('The capital gain and closing costs are visible line items.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'sell-land');
    // Neither is visible before submission.
    await expect(action.getByText(/capital gain/i)).toHaveCount(0);
    await expect(action.getByText(/closing costs/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: capital gain and closing costs appear only in the post-sale result details, never as visible line items on the parcel card or in the dialog before the call',
    );
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(action.getByText(/capital gain/i)).toBeVisible();
    await expect(action.getByText(/closing costs/i)).toBeVisible();
  });

  test('A blocked sale leaves the farm unchanged.', async ({ page }) => {
    await startFarm(page);
    const action = await openAction(page, 'sell-land');
    await action.getByRole('button', { name: 'Review' }).click();
    // The engine refusal returns the state unchanged and is worded.
    await expect(
      action.getByText(/That did not go through|That is done|growing crop/i),
    ).toBeVisible();
    // Engine authority (results stages 2-4): both outlets refuse an unknown
    // asset explicitly and post nothing.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const cashBefore =
        (await sessionDetail(request, sessionId)).context?.finance
          ?.cashCents ?? 0;
      const land = await submitTurn(request, sessionId, [
        { name: 'sell_land', args: { parcelId: 'ux-no-such-parcel' } },
      ]);
      expect(land.ok, 'an unknown parcel is refused').toBe(false);
      expect(land.code).toBe('UNKNOWN_PARCEL');
      const structure = await submitTurn(request, sessionId, [
        { name: 'sell_structure', args: { structureId: 'ux-no-such-structure' } },
      ]);
      expect(structure.ok, 'an unknown structure is refused').toBe(false);
      expect(structure.code).toBe('UNKNOWN_STRUCTURE');
      expect(
        (await sessionDetail(request, sessionId)).context?.finance
          ?.cashCents ?? 0,
        'a blocked sale moves no cash',
      ).toBe(cashBefore);
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: the block is a one-shot outcome banner, not a persistent card state - nothing on the receipt states the farm is unchanged',
    );
    await expect(action.getByText(/nothing changed|no sale was made/i)).toBeVisible();
  });

  test('No parcel id, tool name or JSON appears on the parcel card or sale sheet; the parcel and buyer are chosen from pickers.', async ({
    page,
  }) => {
    await startFarm(page);
    await landDesk(page);
    // Parcel rows lead with the raw record id in mono.
    await expect(page.getByText(/^P-\d+/).first()).toBeVisible();
    test.fail(
      true,
      'gap: parcel records print raw ids in monospace, and there is no buyer picker on the sale sheet at all',
    );
    await noEngineIds(page);
    await plainLanguage(page);
  });

  test('The disabled Sell button carries its reason in visible text, and a missing gain or value is labelled, never shown as zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'sell-land');
    // The Sell path cannot be disabled with a reason: there is no block card.
    await expect(action.getByText(/basis missing|gain not available/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: there is no disabled Sell with an aria-described reason, and a missing basis is a VALIDATION_ERROR rather than a labelled "gain not available - basis missing" line',
    );
    await expect(action.getByText(/basis missing|gain not available/i)).toBeVisible();
  });

  test('The sale sheet shows net proceeds, lost annual income and any structures lost before confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'sell-land');
    await action.getByRole('button', { name: 'Review' }).click();
    // None of the three appears on the Review.
    await expect(action.getByText(/annual income/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the Review shows no lost annual income and no structures-lost warning beside net proceeds - the keep-versus-sell comparison has no data on the sheet',
    );
    await expect(action.getByText(/annual income/i)).toBeVisible();
    await expect(action.getByText(/structures? lost/i)).toBeVisible();
  });

  test('The settlement is an in-dialog receipt that reconciles gross, costs, gain and net with the preview.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'sell-land');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    await expect(action.getByText(/Receipt/)).toBeVisible();
    test.fail(
      true,
      'gap: the receipt is the generic outcome line with at most four cents rows - gross, costs, gain and net cannot all survive, so it cannot reconcile to a preview',
    );
    await expect(action.getByText(/gross/i)).toBeVisible();
    await expect(action.getByText(/net/i)).toBeVisible();
  });

  test('The parcel-to-sale path is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    await startFarm(page);
    await landDesk(page);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
