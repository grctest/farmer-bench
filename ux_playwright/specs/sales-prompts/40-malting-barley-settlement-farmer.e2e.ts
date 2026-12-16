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
 * Malting barley settlement - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Malting contract" card on the Market
 * board during the contract window; a quality card on the barley lot;
 * suggestion cards ("Protein is high - consider feed", "Dry your barley below
 * 13.5% before delivery"); settlement in the inbox.
 *
 * Analysis (Partially supported): the malting gate is real in the engine
 * (protein, moisture, germination, DON) and it settles through the specialty
 * path, but the dashboard has no malting contract card, no spec bands, no
 * germination read at all, and no claim status; a student meets the specs only
 * as a failed delivery's error details.
 *
 * Results (prompt_results/agent-sales-readiness-v2/40-malting-barley-settlement-farmer):
 * partial; findings 3 high, 6 medium, 4 low - the malting receipt reports the
 * commodity figure rather than the posted settlement (H1), the claim reads
 * harvest-time seed germination while storage decay updates the lot (H2), two
 * divergent malting settlement authorities exist (H3) and the claim status is
 * not exposed before settlement (M3).
 */
const prompt = loadPrompt('sales-prompts/40-malting-barley-settlement-farmer.md');

/** The farm office with the Market desk open. */
async function marketDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Market');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can see protein, moisture and germination for a barley lot and understand which band each is in.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: protein is a bare percentage with no band or state word, moisture has no malting limit until a refusal, and germination is not published anywhere in the client',
    );
    await expect(
      office.getByRole('region', { name: 'Quality report' }),
    ).toBeVisible();
  });

  test('Nitrogen, timing and drying decisions visibly change the predicted and actual specs.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: proteinInputs are persisted at fertilize but never projected, there is no forecast band or cause note, and drying defaults to safe-storage moisture rather than the malting max',
    );
    await expect(office.getByText(/forecast band/i)).toBeVisible();
  });

  test('The malting and feed prices are shown together before the player claims or sells.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    // Engine authority (stage 3): the published malting premium is 150 c/bu
    // over the market quote, the same constant both malting paths consume.
    const { sessionId } = await createSession(page.request);
    try {
      const schedule = await submitTurn(page.request, sessionId, [
        { name: 'get_quality_schedule', args: { cropId: 'barley' } },
      ]);
      expect(schedule.ok).toBe(true);
      expect(schedule.results[0]?.details?.['maltingPremiumCentsPerBu']).toBe(
        150,
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the board shows commodity quotes only - the malting premium ($1.50/bu) is reachable only through the quality-schedule tool, so no malting-versus-feed pair sits on the lot',
    );
    await expect(office.getByText('Feed price')).toBeVisible();
  });

  test('An in-spec lot settles at the malting price, and an out-of-spec lot settles at feed, each with a reason.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the claim is decided inside settle_specialty_contract and no UI path shows a malting or feed settlement with its spec reason - a refusal (MALTING_SPEC_REQUIRED) carries the band only after the player already committed',
    );
    await expect(office.getByText(/out of spec/i)).toBeVisible();
  });

  test('The settlement ticket reconciles to the preview and states the spec result that decided the price.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the dry-run ticket is generic and maltingSpecsMet is not a cents key, so it never reaches the receipt and no spec result decides the price on screen',
    );
    await expect(
      office.getByRole('region', { name: 'Settlement preview' }),
    ).toBeVisible();
  });

  test('The claim gate cannot be bypassed by a caller-supplied status; the UI offers only valid actions.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await office.getByRole('button', { name: 'Guided sale' }).click();
    await expect(office.getByText(/Pick the lot to sell/)).toBeVisible();
    await expect(
      office.getByRole('textbox', { name: /status/i }),
      'no caller-supplied claim status can be typed',
    ).toHaveCount(0);
    test.fail(
      true,
      'gap: there is no claim panel, so the gate and its valid actions (Request sample, Dry barley, Sell as feed) are never offered',
    );
    await expect(
      office.getByRole('button', { name: 'Claim malting contract' }),
    ).toBeVisible();
  });

  test('A rejected claim leaves the lot sellable at feed and explains the next action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no claim can be rejected from the UI, and no feed fallback stays beside a rejection reason with a next action',
    );
    await expect(
      office.getByRole('button', { name: 'Accept feed fallback' }),
    ).toBeVisible();
  });

  test('Rotation memory is visible as a note on the quality report, not a hidden modifier.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: rotation memory lives only in harvest logic - no UI field carries the note, and there is no quality report to put it on',
    );
    await expect(office.getByText(/rotation memory/i)).toBeVisible();
  });

  test('No raw tool name, JSON, lot id or contract id appears on the quality report, contract card or ticket; the lot is named by variety and quantity.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no quality report or malting contract card exists, and inventory and contract rows print raw ids',
    );
    await expect(
      office.getByRole('region', { name: 'Malting contract card' }),
    ).toBeVisible();
  });

  test('The target moisture is bounded, %-labelled and defaulted to the contract max, with the drying cost shown before confirming.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the guided drying form defaults to safe-storage moisture, never states the 13.5% malting max, and no target-moisture field with a % chip and live cost exists on this path',
    );
    await expect(
      office.getByRole('spinbutton', { name: /target moisture/i }),
    ).toBeVisible();
  });

  test('Each spec band shows its number, its state word and its band; an unsampled spec says "not sampled - estimate" and never shows a passing state.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there are no spec bands and no "not sampled - estimate" state - protein is a bare number and germination is never read',
    );
    await expect(office.getByText('not sampled - estimate')).toBeVisible();
  });

  test('The settlement preview shows malting and feed prices, the premium or discount and both nets before the player claims or accepts feed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no settlement preview compares malting and feed prices, the premium or discount and both nets before a claim',
    );
    await expect(office.getByText('Malting net')).toBeVisible();
  });

  test('The settlement ends on an in-dialog ticket stage that reconciles to the preview and names the deciding spec.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: only the generic receipt stage exists - there is no malting settlement ticket and no deciding-spec line',
    );
    await expect(
      office.getByRole('button', { name: 'Do another lot' }),
    ).toBeVisible();
  });

  test('A test names the claim gate: a lot with a missing sample or an out-of-band spec cannot settle at the malting price.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no claim gate surface exists to refuse a lot with a missing sample or an out-of-band spec',
    );
    await expect(
      office.getByText(/cannot settle at the malting price/i),
    ).toBeVisible();
  });
});
