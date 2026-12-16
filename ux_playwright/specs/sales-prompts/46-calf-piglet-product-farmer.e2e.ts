import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Young-stock product sales - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Young stock" card on the Herd screen
 * listing saleable calves and piglets; a product card per species; suggestion
 * cards ("Your calves are at weaning weight"); inbox settlement.
 *
 * Analysis (Partially supported): the engine carries species-specific weaned
 * products, a weaning gate and grade multipliers, and send_to_processing
 * settles a graded processor payout, but the dashboard has no young-stock
 * list, product card or honest no-market state; the guided form never names
 * the product, and the grade multiplier appears only in the raw result.
 *
 * Results (prompt_results/agent-sales-readiness-v2/46-calf-piglet-product-farmer):
 * pass with findings; findings 0 high, 1 medium, 2 low - beef-calf's reverse
 * species mapping excludes dairy_cow (FB-46-01), observation lacks per-herd
 * weaned head and the product id (FB-46-02) and the weaned-lot `head` argument
 * is silently ignored (FB-46-03); beef-calf and piglet catalog rows both exist.
 */
const prompt = loadPrompt('sales-prompts/46-calf-piglet-product-farmer.md');

/** The farm office with the Animals desk open. */
async function animalsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can sell a beef calf from the herd screen without JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByRole('group', { name: /^Herd / }).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no young-stock list or beef-calf sale flow on the Herd screen - the guided send_to_processing form has no product input',
    );
    await expect(office.getByRole('region', { name: 'Young stock' })).toBeVisible();
  });

  test('Each species is clearly named in the sale dialog and on the ticket.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByRole('group', { name: /^Herd / }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no species-specific sale dialog or ticket exists, and the species field is a free label while the engine validates it against the herd',
    );
    await expect(
      office.getByRole('heading', { name: /Sell beef calves/ }),
    ).toBeVisible();
  });

  test('A species with no product shows an honest unavailable state and an alternative.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByRole('group', { name: /^Herd / }).first()).toBeVisible();
    test.fail(
      true,
      'gap: an unmapped product is a raw UNKNOWN_PRODUCT code - no card says "no market yet" with real alternatives',
    );
    await expect(office.getByText('no market yet')).toBeVisible();
  });

  test('The grade multiplier is visible and changes the quote.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByRole('group', { name: /^Herd / }).first()).toBeVisible();
    // Engine authority (stage 5): the grade and price come from catalog plus
    // persisted state; a caller price is refused before the lot is resolved.
    const { sessionId } = await createSession(page.request);
    try {
      const before = await sessionDetail(page.request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const refused = await submitTurn(page.request, sessionId, [
        {
          name: 'sell_product',
          args: { product: 'beef-calf', head: 1, priceCentsPerHead: 999 },
        },
      ]);
      expect(refused.ok, 'a caller livestock-product price is refused').toBe(
        false,
      );
      expect(refused.results[0]?.code).toBe('INVALID_SALE');
      expect(refused.results[0]?.details?.['field']).toBe('priceCentsPerHead');
      expect(refused.results[0]?.details?.['reason']).toBe(
        'product price is catalog-controlled',
      );
      const after = await sessionDetail(page.request, sessionId);
      expect(after.context?.finance?.cashCents ?? 0).toBe(cashBefore);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the grade multiplier is computed at settlement and returned, but the form and the live summary have no grade row',
    );
    await expect(office.getByText(/grade A x1\.00/)).toBeVisible();
  });

  test('Only animals of the chosen species leave their cohort.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByRole('group', { name: /^Herd / }).first()).toBeVisible();
    test.fail(
      true,
      'gap: the engine refuses a species mismatch and removes head from the named herd only, but no young-stock sale exists to observe the cohort before and after',
    );
    await expect(office.getByText(/only .* leave/)).toBeVisible();
  });

  test('The settlement ticket reconciles to the preview.', async ({ page }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByRole('group', { name: /^Herd / }).first()).toBeVisible();
    test.fail(
      true,
      'gap: payoutCents is not a net key, so no settlement ticket builds from the processing result',
    );
    await expect(
      office.getByRole('region', { name: 'Settlement ticket' }),
    ).toBeVisible();
  });

  test('A failed sale leaves the herd unchanged and explains why.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByRole('group', { name: /^Herd / }).first()).toBeVisible();
    test.fail(
      true,
      'gap: every validation returns the original state in the engine, but no failed young-stock sale card names the attempted species and explains the refusal',
    );
    await expect(office.getByRole('region', { name: 'Sale refusal' })).toBeVisible();
  });

  test('No raw tool name, JSON, species id or product id appears on the young-stock list, product card or ticket; species and products are spelled out.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByRole('group', { name: /^Herd / }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no young-stock list or product card exists, and herd facts print raw ids',
    );
    await expect(office.getByText(/beef calf/i)).toBeVisible();
  });

  test('The head count is whole-numbered, bounded by the saleable animals of the species, unit-labelled and defaulted.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByRole('group', { name: /^Herd / }).first()).toBeVisible();
    test.fail(
      true,
      'gap: headCount is a min-1 integer with the per-species maximum enforced only server-side, and there is no young-stock control to bound, label or default',
    );
    await expect(
      office.getByRole('spinbutton', { name: /head count/i }),
    ).toBeVisible();
  });

  test('A species with no product shows an honest "no market yet" state with alternatives, and never a zero or placeholder price.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByRole('group', { name: /^Herd / }).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no product card, so the no-market state and its alternatives are never rendered - only a code in the result',
    );
    await expect(
      office.getByRole('status', { name: /no market yet/i }),
    ).toBeVisible();
  });

  test('The sale review shows species, head count, weight, grade multiplier, price per cwt, fees and net before Confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByRole('group', { name: /^Herd / }).first()).toBeVisible();
    test.fail(
      true,
      'gap: the generic Review dry run shows the outcome only - no species, weight, grade multiplier, per-cwt price or net block exists',
    );
    await expect(office.getByRole('region', { name: 'Sale review' })).toBeVisible();
  });

  test('The sale ends on an in-dialog ticket that names the species and reconciles to the preview.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByRole('group', { name: /^Herd / }).first()).toBeVisible();
    test.fail(
      true,
      'gap: the receipt shows at most four cents rows and never names the species on a designed ticket',
    );
    await expect(office.getByRole('button', { name: 'Sell another' })).toBeVisible();
  });

  test('A test names the species mapping: a sale for one species never removes or pays animals of another species.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByRole('group', { name: /^Herd / }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no young-stock sale can be run from the dashboard, so cross-species removal and payment cannot be checked',
    );
    await expect(
      office.getByText(/never removes or pays animals of another species/i),
    ).toBeVisible();
  });
});
