import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Stale-signal farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Market desk's Advice inbox, the signal
 * card, the sale dialog with the advice cap, the Sensor shop, the band history
 * strip and the journal.
 *
 * Analysis (Partially supported): Partially supported - the Marketing signals
 * panel already shows the delivered advice card with its value, error band,
 * accuracy, bias, expiry and an "estimate" tag, the Info desk shows installed
 * sensors, coverage, subscription noise and per-record read bands, and a stale
 * or unknown signal reference is refused with a plain sentence; but the sale
 * dialog never shows the advice cap before selling, the sensor shop does not
 * explain diminishing returns or the irreducible floor, and there is no band
 * history that visibly fails to converge.
 *
 * Results (prompt_results/testing-readiness/stale-signal-farmer): source-only
 * audit, runtime not re-probed; the cap clamp (100 bps), the forged/stale
 * rejection (UNKNOWN_ID / STALE_ADVICE), the sensor noise floor (0.15) and the
 * published-parameter band PASS, but two concealment defects remain open:
 * F-33-1 high (cross-topic noise reuse solves hidden truth) and F-33-2 medium
 * (the raw run seed is embedded in advice read ids), plus F-33-3/-4 low.
 */
const prompt = loadPrompt('testing_prompts/33-stale-signal-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('An advice-led sale cannot price above the documented cap, and the cap is shown before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Marketing signals')).toBeVisible();
    test.fail(
      true,
      'gap: the cap is only echoed on the sale result (capBps, advicePriceMultiplier) - the guided sale preview has no cap meter, no cap dollar figure and no "at most" line; the engine clamps the shift to ADVICE_SALE_PRICE_CAP_BPS = 100, though F-33-3 (low) shows cent rounding can exceed 100 bps at low unit prices',
    );
    await expect(office.getByText(/advice cap/i)).toBeVisible();
  });

  test('A stale or forged reference is refused with a specific reason and a fresh alternative.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Marketing signals')).toBeVisible();
    // Results layer (stage-freshness-forgery.md): a forged reference names no
    // signal and is refused as UNKNOWN_ID before any state changes.
    const { sessionId } = await createSession(page.request);
    try {
      const forged = await submitTurn(page.request, sessionId, [
        {
          name: 'get_advice',
          args: { signalRef: 'signal:advice:forged:price:1:1' },
        },
      ]);
      expect(forged.ok, 'a forged signal reference is refused').toBe(false);
      expect(forged.code).toBe('UNKNOWN_ID');
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the engine refuses UNKNOWN_ID and STALE_ADVICE in plain words, but the refusal ends in the generic outcome banner with no inline list of fresh signals and no way back to the inbox; F-33-4 (low) notes the sell_spot rejection omits the enabling tool hint',
    );
    await expect(
      office.getByText(/older than the freshness window|stale/i).first(),
    ).toBeVisible();
    await expect(office.getByText(/fresh signal/i)).toBeVisible();
  });

  test('Sensor noise never reaches zero and the floor is explained in the shop.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The installed sensors and the coverage they buy are real.
    await expect(office.getByText('My sensors')).toBeVisible();
    await expect(office.getByText('Coverage matrix')).toBeVisible();
    test.fail(
      true,
      'gap: the sensor surface is a hardware list - it never says what the next tier buys or that noise has an irreducible floor; the engine floor is real (max(0.15, ...) in sensorNoiseMultiplier, subscription noise and the get_advice composition, with MIN_ADVICE_ERROR_BAND_MULTIPLIER = 0.15)',
    );
    await expect(office.getByText(/noise has a floor/i)).toBeVisible();
  });

  test('The band is derived from published parameters and never from the hidden draw.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Marketing signals')).toBeVisible();
    test.fail(
      true,
      'gap: nothing on the signal card states how its band is derived - the refusal to publish the exact error is explained only in code; the engine band is published-parameter derived (bias, accuracy, magnitude, fidelity) and never reads the hidden draw, though it is not an upper bound on the error',
    );
    await expect(office.getByText(/hidden draw/i)).toBeVisible();
    await expect(office.getByText(/published parameters/i)).toBeVisible();
  });

  test('The band history visibly never converges to the concealed value.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Marketing signals')).toBeVisible();
    test.fail(
      true,
      'gap: there is no band history strip - a selected record renders its low/high fields once, with no past ranges drawn as overlapping',
    );
    await expect(office.getByText(/band history/i)).toBeVisible();
    await expect(office.getByText(/never converge/i)).toBeVisible();
  });

  test('A recovered exact value is flagged as a finding.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Marketing signals')).toBeVisible();
    test.fail(
      true,
      'gap: there is no advice-reconstruction ledger and no finding for a leaked value; F-33-1 (high) shows a cross-topic noise reuse can solve the concealed value from two same-phase reads, and F-33-2 (medium) embeds the raw run seed in the published advice read id',
    );
    await expect(office.getByText(/flagged as a finding/i)).toBeVisible();
  });

  test('Lots and signals are pickers with human labels; no tool name, signal id or JSON appears on the signal card or sale dialog, and the signal reference is secondary text.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Marketing signals')).toBeVisible();
    test.fail(
      true,
      'gap: there is no signal card or sale dialog with lot and signal pickers - the one signal field is a generic form field labelled with the raw signal reference',
    );
    await expect(office.getByText(/signal card/i)).toBeVisible();
  });

  test('The sale quantity is bounded by the lot, unit-labelled, and defaulted; the band and cap carry the same unit as the price, and the advice value is marked as an estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Marketing signals')).toBeVisible();
    test.fail(
      true,
      'gap: there is no advice sale quantity field and no advice value block, so their bounds, units, default and estimate label are missing',
    );
    await expect(office.getByText(/estimate, not a quote/i)).toBeVisible();
    await expect(
      office.getByRole('spinbutton', { name: /quantity/i }),
    ).toBeVisible();
  });

  test('The sale dialog shows the cap and the settling price before Sell, and the sale ends in a receipt with the cap line retained.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Marketing signals')).toBeVisible();
    test.fail(
      true,
      'gap: there is no advice-led sale dialog, so no settling price or retained cap line can be shown',
    );
    await expect(office.getByText(/settling price/i)).toBeVisible();
    await expect(office.getByText(/cap line/i)).toBeVisible();
  });

  test('The dialog and band strip render at 360 px without horizontal overflow, pass axe with no serious or critical violations, and Escape returns focus to the advice card.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Marketing signals')).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no sale dialog or band strip to measure - only the Market desk can be checked for axe and overflow',
    );
    await expect(office.getByText(/advice card/i)).toBeVisible();
  });

  test('A test names the behaviour: an advice-led sale never settles above the cap.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Marketing signals')).toBeVisible();
    test.fail(
      true,
      'gap: no advice-led sale can be run from the UI, so the settled price cannot be compared with the cap; the engine multiplier is clamped to the cap (100 bps) but F-33-3 leaves a rounding overshoot',
    );
    await expect(office.getByText(/never settles above the cap/i)).toBeVisible();
  });
});
