import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  openTray,
  stopSession,
  submitTurn,
  type TurnResultView,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Buyer reputation - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Buyer directory card; buyer cards in the
 * Market; a receivable card when a buyer defaults; a blacklist banner.
 *
 * Analysis (Partially supported): the Market desk already publishes buyer
 * cards with band, score, price and payment-terms multipliers, outstanding
 * receivables and blacklist markers, plus a per-buyer net comparison, but
 * payment history and per-delivery outcomes are explicitly unpublished, there
 * is no default-recording flow or blacklist banner in the guided loop, and
 * reputation is not carried as an adjustment line into the sale dialog.
 *
 * Results (prompt_results/agent-sales-readiness-v2/27-buyer-reputation-farmer):
 * works with gaps; findings 4 medium, 3 low - the buyer-default cascade is
 * unreachable (M1), the default hit lands on the farm and blocks its deliveries
 * (M2), counterpartySalePriceCents has no caller (M3), the appeal is always
 * granted (M4), buyerChannelGate is the honey band not the blacklist (L1), the
 * score-band blacklist has no recovery (L2), and loose counter matching drifts
 * the score (L3).
 */
const prompt = loadPrompt('sales-prompts/27-buyer-reputation-farmer.md');

/** The farm office with the Market desk open. */
async function marketDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Market');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** The payload one tool returned, as the dispatcher reports it. */
function detailsOf(result: TurnResultView, index = 0): Record<string, unknown> {
  return result.results[index]?.details ?? {};
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every buyer card shows a reputation score or band and a plain-language meaning.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Buyers & elevator' }),
    ).toBeVisible();
    // Each card publishes its band and its score out of 100.
    await expect(
      office
        .getByText('Band')
        .or(office.getByText('No buyer standing reported.'))
        .first(),
    ).toBeVisible();
    await expect(
      office
        .getByText(/\/100/)
        .or(office.getByText('No buyer standing reported.'))
        .first(),
    ).toBeVisible();
    // Engine authority (stage 2): the graph is real bounded state, one row
    // per counterparty, seeded at neutral.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const read = await submitTurn(page.request, sessionId, [
        { name: 'get_reputation', args: {} },
      ]);
      expect(read.ok, `reputation should read: ${read.code}`).toBe(true);
      const rows = detailsOf(read)['counterparties'] as readonly Record<
        string,
        unknown
      >[];
      expect(rows.length, 'the graph lists counterparties').toBeGreaterThan(0);
      for (const row of rows) {
        const score = Number(row['score']);
        expect(
          score,
          `the ${String(row['id'])} score is bounded 0-100`,
        ).toBeGreaterThanOrEqual(0);
        expect(score).toBeLessThanOrEqual(100);
        expect(
          typeof row['band'],
          `the ${String(row['id'])} band is a word`,
        ).toBe('string');
      }
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the card shows an engine band word and a score, but no plain-language meaning of what the band means for price or terms',
    );
    await expect(office.getByText(/what this band means/i)).toBeVisible();
  });

  test('The sale preview shows the reputation adjustment as a separate line.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Buyers & elevator' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the sale preview has no separate reputation adjustment line beside a headline price - the standing multiplier lives in the estimate and the per-buyer table sits outside the dialog; M3 leaves counterpartySalePriceCents with no caller',
    );
    await expect(office.getByText(/reputation adjustment/i)).toBeVisible();
  });

  test('A buyer default reduces the collection or delays it, and the player sees both effects.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    // The card is honest that payment history is not persisted.
    await expect(
      office
        .getByText(/Payment record: Not published/i)
        .or(office.getByText('No buyer standing reported.'))
        .first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no receivable preview shows a haircut and a delay together - a default marker is a text list with no per-receivable amount; M1 shows the buyer-default cascade has no writer at all',
    );
    await expect(office.getByText(/haircut and delay/i)).toBeVisible();
  });

  test('A defaulted buyer gains a blacklist marker and disappears from new offers.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Buyers & elevator' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no defaulted buyer exists at opening, and no view shows a blacklist marker together with the buyer being removed from offers; M2 lands the default hit on the farm itself and blocks its own deliveries',
    );
    await expect(office.getByText(/removed from offers/i)).toBeVisible();
  });

  test('The blacklist reason and date remain inspectable.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Counterparty');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Counterparties' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a blacklist cause is a short badge qualifier with no date, and the cause enum is the only reason kept; L1 also keeps the honey band separate from the general blacklist',
    );
    await expect(office.getByText(/blacklist reason/i)).toBeVisible();
  });

  test('Terms differences between buyers are comparable side by side.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office
        .getByText('Payment terms')
        .or(office.getByText('No buyer standing reported.'))
        .first(),
    ).toBeVisible();
    await expect(
      office
        .getByText('Price terms')
        .or(office.getByText('No buyer standing reported.'))
        .first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: terms are listed per card, but no side-by-side comparison table renders without a saleable lot; the terms multiplier is applied in scattered cost paths rather than one authority (stage 4)',
    );
    await expect(office.getByText(/side by side/i)).toBeVisible();
  });

  test('The player is never offered a blacklisted buyer without a clear explanation.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Buyers & elevator' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no banner or row explains why a blacklisted buyer is absent from offers - suspension is a badge qualifier only',
    );
    await expect(office.getByText(/why this buyer is suspended/i)).toBeVisible();
  });

  test('The result appears in the journal and inbox and links to the buyer and receivable.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await expect(page.getByText('Farm journal')).toBeVisible();
    test.fail(
      true,
      'gap: no sale or default result is posted with links to both the buyer and its receivable',
    );
    await expect(page.getByText(/links to the buyer/i)).toBeVisible();
  });

  test('No raw buyer id, status code or JSON appears on a buyer card; ids live only in a disclosure.', async ({
    page,
  }) => {
    await startFarm(page);
    await marketDesk(page);
    await plainLanguage(page);
    test.fail(
      true,
      'gap: buyer cards print the raw engine id (e.g. crop_consultant or coop_contract) as their visible title, not inside a disclosure',
    );
    await noEngineIds(page);
  });

  test('Every amount, payment day and distance is unit-labelled; the net preview is shown before commitment and estimates are marked.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office
        .getByText(/\/100/)
        .or(office.getByText('No buyer standing reported.'))
        .first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: payment days and distance are not carried on the buyer card, and there is no net preview before commitment',
    );
    await expect(office.getByText(/net preview/i)).toBeVisible();
  });

  test('The reputation adjustment sits next to the headline on the same screen, so the net is readable before choosing.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    test.fail(
      true,
      'gap: the buyer card shows a price multiplier, not a headline price with the reputation adjustment and net beside it',
    );
    await expect(office.getByText(/headline/i).first()).toBeVisible();
  });

  test('A sale and a default each end on an in-dialog receipt with a next action, and a test names the blacklist behaviour (a blacklisted buyer cannot be contracted).', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Buyers & elevator' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no sale or default receipt exists, and no surface states that a blacklisted buyer cannot be contracted; M4 makes the paid appeal always granted despite its seeded review draw',
    );
    await expect(office.getByText(/cannot be contracted/i)).toBeVisible();
  });

  test('The directory and sale dialog are axe-clean and have no horizontal overflow at 360 px, with focus returning after Escape.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Counterparty');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: the counterparty detail has no Escape handler and no focus return to the row that opened it',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const row = office.getByRole('button', { pressed: false }).first();
    await row.click();
    await page.keyboard.press('Escape');
    await expect(row).toBeFocused();
  });
});
