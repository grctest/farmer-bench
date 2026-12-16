import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Macro coupling - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Margin card, the Shop quote drawer's
 * "linked to markets" line, a "Why did this cost change?" coach card and the
 * journal Alerts tab.
 *
 * Analysis (Partially supported): the Market desk's new "Input price split"
 * lists each input's catalog base price and honestly says the beta and adjusted
 * quote are not published, but the per-product decomposition of
 * get_input_market lives in a nested products array that the flat inbox
 * projection cannot carry, so no player surface shows the coupling sentence,
 * Why card, margin compass, link alert or hide toggle.
 *
 * Results (prompt_results/agent-sales-readiness-v2/macro-coupling-farmer):
 * partially functional; findings 1 high, 2 medium, 2 low; MC-1 leaves the
 * energy leg multiplying a hard-coded zero, MC-2 drives every input index from
 * corn and MC-3 folds seasonality into the "commodity move".
 */
const prompt = loadPrompt('sales-prompts/06-macro-coupling-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every adjusted quote shows its reference commodity, move, beta and final price.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Input price split shows base, market move, beta and quote only as a compact list when a tool readout exists; there is no per-input quote detail with sources, and the reference is corn for every index (MC-2) with seasonality folded into the reported move (MC-3).',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Input price split')).toBeVisible();
    await expect(
      office.getByRole('region', { name: /input quote detail/i }),
    ).toBeVisible();
  });

  test('An unlinked input (such as the energy leg) is labeled honestly, never filled with a fake zero-move claim.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Engine authority (stage 2): the published energy betas are real, but
    // every caller omits the energy move, so the leg is inert by construction.
    const { sessionId } = await createSession(page.request);
    try {
      const turn = await submitTurn(page.request, sessionId, [
        { name: 'get_input_market', args: {} },
      ]);
      expect(turn.ok).toBe(true);
      const products =
        (turn.results[0]?.details as
          | {
              products?: readonly {
                priceIndexId?: string;
                betaEnergy?: number;
                energyMovePct?: number;
              }[];
            }
          | undefined)?.products ?? [];
      const energyExposed = products.filter(
        (quote) => typeof quote.betaEnergy === 'number' && quote.betaEnergy > 0,
      );
      expect(
        energyExposed.length,
        'some inputs publish an energy beta',
      ).toBeGreaterThan(0);
      for (const quote of energyExposed) {
        expect(
          quote.energyMovePct,
          `the energy leg is a hard-coded zero for ${quote.priceIndexId ?? 'an input'}`,
        ).toBe(0);
      }
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: there is no per-input unlinked note - the quote reports a bare energyMovePct 0 beside a real energy beta (diesel 0.6, fertilizer 0.25), which is indistinguishable from a genuine zero move (MC-1, MC-4).',
    );
    await expect(
      office.getByText(/not linked to an energy index/i).first(),
    ).toBeVisible();
  });

  test('The margin card shows the two-sided effect of a commodity move.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no Margin card with revenue and input-cost effects at a commodity move; the coupling reference is corn-only (MC-2) and includes deterministic seasonality (MC-3).',
    );
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(/raised revenue .* cost/i).first(),
    ).toBeVisible();
  });

  test('Hiding the coupling explanation never changes the price the player pays.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no "hide coupling" display toggle, so the price-invariance promise does not exist; the applied price is the macro-adjusted supplier quote, so a toggle must never change it.',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('switch', { name: /hide coupling/i }),
    ).toBeVisible();
  });

  test('The same seed produces the same reference moves and the same adjusted quotes.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no link history or replay surface to compare reference moves and adjusted quotes; the reported move blends seeded noise with the deterministic seasonal factor (MC-3).',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/link history/i).first()).toBeVisible();
  });

  test('No raw tool id, JSON or product id appears on the Shop card or dialog; each input reads by its name and unit.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: input rows print the raw productId in monospace, with the plain name only as an optional secondary label.',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Input prices').first()).toBeVisible();
    await expect(office.getByText(/Catalog list price/)).toBeVisible();
    await expect(
      office.getByRole('region', { name: /shop card/i }),
    ).toBeVisible();
  });

  test('The order preview shows base, reference move, beta and final price together, and the receipt repeats the exact lines.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the order dialog has no coupled-price lines and its receipt does not repeat base, move, beta and final price; the energy beta contributes nothing (MC-1) and every index reads the corn move (MC-2).',
    );
    await startFarm(page);
    const action = await openAction(page, 'order-input');
    await expect(action.getByText(/reference move/i).first()).toBeVisible();
  });

  test('An unlinked input is labeled honestly with no fabricated zero move, and hiding the coupling visibly leaves the price unchanged.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no unlinked label and no hide-coupling toggle with a pinned final price; the energy leg reads a bare 0 rather than an honest not-linked state (MC-1, MC-4).',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/not linked to an energy index/i).first()).toBeVisible();
    await expect(office.getByText(/price unchanged/i).first()).toBeVisible();
  });

  test('Quantity and alert thresholds are bounded and unit-labelled, and the Why card is reachable from the order dialog.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no link alert or Why card exists, so its bounded threshold and reachability from the order dialog cannot be checked.',
    );
    await startFarm(page);
    const action = await openAction(page, 'order-input');
    await expect(action.getByRole('button', { name: /^why/i }).first()).toBeVisible();
    await expect(action.getByText(/link alert/i).first()).toBeVisible();
  });

  test('At 360 px the quote breakdown and margin list have no horizontal overflow and axe is clean for serious/critical.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no quote breakdown or margin list; only the Market desk as a whole is checked here.',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/quote breakdown/i).first()).toBeVisible();
  });
});
