import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Price spike event - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an Event card in the journal Alerts tab, a
 * spike badge on the Price board, the Market desk banner and the sell dialog.
 *
 * Analysis (Partially supported): the engine already applies a seeded, capped
 * price-spike multiplier to the market close and keeps the unshocked base
 * beside it, and the dashboard shows a spike badge, the pre-spike close on the
 * price board and an active-event list with days left, but there is no event
 * card, stage ladder, duration band, affected-lot readout, spike line in the
 * sale dialog or event history.
 *
 * Results (prompt_results/agent-sales-readiness-v2/price-spike-event-farmer):
 * partially functional; findings 0 high, 2 medium, 2 low; F04-2 leaves the spike
 * an unpersisted overlay that outlives the event, F04-3 fixes the reachable
 * magnitude at 1.32x of the 1.5 ceiling and F04-5 leaks the overlay into the
 * recorded close history.
 */
const prompt = loadPrompt('sales-prompts/04-price-spike-event-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("The spike's magnitude, age and remaining typical duration are visible before selling.", async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Price board shows a spike multiplier badge, but no magnitude, age or typical duration is shown anywhere; the real window is 4 ticks (one day), so the "typically 3-6" band would be fiction, and the reachable magnitude is a fixed 1.32x of the 1.5 ceiling (F04-3).',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Price board')).toBeVisible();
    await expect(office.getByText(/day \d+ of typically/i).first()).toBeVisible();
    // Engine authority (stage 1/4): the current and unshocked closes are
    // published together, so the spike can be separated from the base price.
    const { sessionId } = await createSession(page.request);
    try {
      const turn = await submitTurn(page.request, sessionId, [
        { name: 'get_market_prices', args: {} },
      ]);
      expect(turn.ok).toBe(true);
      const details = turn.results[0]?.details as
        | {
            pricesCents?: Record<string, number>;
            basePricesCents?: Record<string, number>;
            spikeMultiplier?: number;
          }
        | undefined;
      expect(details?.pricesCents).toBeDefined();
      expect(details?.basePricesCents, 'the unshocked close is kept').toBeDefined();
      const multiplier = details?.spikeMultiplier ?? 1;
      expect(
        typeof multiplier,
        'the applied multiplier is disclosed',
      ).toBe('number');
      if (multiplier === 1) {
        expect(details?.pricesCents).toEqual(details?.basePricesCents);
      }
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('The settlement ticket separates the spike adjustment from the base price.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the sale estimate has no spike line; only the Price board badge shows the multiplier, and the spike is an overlay on pricesCents rather than a persisted close (F04-2).',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided sale' }).click();
    await expect(office.getByText(/spike adjustment/i).first()).toBeVisible();
  });

  test('The UI never claims a spike price is guaranteed to last.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no reversion caution with a duration on any spike surface; the badge alone carries no caveat, and the PRICE_SPIKE_END notice claims prices return immediately although the bumped quote persists (PS-04, F04-2)',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/may not last/i).first()).toBeVisible();
  });

  test('The event appears and resolves without relying on color or motion.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no event card with a stage ladder, so appearance and resolution in text cannot be verified',
    );
    await startFarm(page);
    await page.getByRole('tab', { name: /^Journal/ }).click();
    await page.getByRole('button', { name: /^alerts/ }).click();
    await expect(page.getByText(/spike (active|resolved)/i).first()).toBeVisible();
  });

  test('The same seed produces the same event and the same bumped close.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no event record or replay is exposed, so the same-seed event cannot be compared; the overlaid close is also written into the history forecasts are scored against (F04-5).',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/event history/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or event id appears on the event card or sell dialog; the event reads by commodity and magnitude.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no event card, and the shock/spike readouts print engine ids rather than commodity plus magnitude; one market-wide multiplier lifts every quote, so a per-row spike badge implies a per-commodity event that does not exist.',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/corn \+9%/i).first()).toBeVisible();
  });

  test('The sell dialog shows the base price, the spike line, the net and the reversion caution together before commitment.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the sell dialog has no spike line, no base-plus-spike arithmetic and no reversion caution; the spike overlay outlives the event, so the caution could not honestly name an end day (F04-2).',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided sale' }).click();
    await expect(office.getByText(/base price .* \+ spike/i).first()).toBeVisible();
  });

  test('Quantity and limit price are bounded and unit-labelled, and a lot that cannot be sold is disabled with its reason on the face.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: quantity is bounded and unit-labelled, but there is no limit price and no per-lot disabled reason for unsellable lots.',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided sale' }).click();
    await expect(office.getByLabel(/limit price/i).first()).toBeVisible();
  });

  test('A sale during a spike ends in an in-dialog receipt that separates the spike from the base price and records the event stage.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no spike-aware receipt or event stage record exists; the generic receipt does not mention the spike, and the end notice misstates when the bump is gone (PS-04).',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/sold on day \d+ of/i).first()).toBeVisible();
  });

  test('At 360 px the event card and dialog have no horizontal overflow and axe is clean for serious/critical.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no event card, and the dialog has no 360 px guarantee.',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('region', { name: /event card/i })).toBeVisible();
  });
});
