import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  openTray,
  sessionDetail,
  stopSession,
  submitTurn,
  type TurnResultView,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Stored quality aging - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Storage card on the HUD, bin cards in
 * Holdings, a nightly journal line and a "quality slipping" suggestion.
 *
 * Analysis (Partially supported): the bin and lot passport already shows
 * grade, moisture, temperature, days held and loss fields and the engine ages
 * stored quality every night, but the dashboard shows a snapshot rather than a
 * trend: there is no projection, no sell-or-hold with quality loss (the
 * existing store-or-sell card explicitly excludes storage cost and shrink), no
 * nightly per-bin journal line and no quality alert.
 *
 * Results (prompt_results/agent-sales-readiness-v2/17-stored-quality-aging-farmer):
 * Ready with defects; findings 3 medium, 2 low - drying cannot recover a
 * storage-aged grade (F-17-01), observation hides stored days, loss share and
 * expected degradation (F-17-02), three Night grade writers share no partition
 * invariant (F-17-03), malting/feed regrades skip the value write-down so NAV
 * lags (F-17-04), and no combined hold/dry/sell surface exists (F-17-05).
 */
const prompt = loadPrompt('sales-prompts/17-stored-quality-aging-farmer.md');

/** The farm office with the Storage desk open. */
async function storageDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Storage');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** The farm office with the Market desk open. */
async function marketDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Market');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Expand the first storage structure's detail inside the Storage desk. */
async function structureDetail(page: Page): Promise<Locator> {
  const office = await storageDesk(page);
  await office
    .getByRole('button', { name: /Inspect structure/ })
    .first()
    .click();
  await expect(
    office.getByRole('region', { name: /Structure detail for/ }),
  ).toBeVisible();
  return office;
}

/** The payload one tool returned, as the dispatcher reports it. */
function detailsOf(result: TurnResultView, index = 0): Record<string, unknown> {
  return result.results[index]?.details ?? {};
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every bin shows grade, moisture, temperature, days held and estimated value.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await structureDetail(page);
    // The detail publishes capacity, condition and a lot line with held days.
    await expect(office.getByText(/Capacity used/).first()).toBeVisible();
    await expect(
      office.getByText(/held \d+ d|No lots stored in this structure\./),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a bin row shows free capacity and condition only - grade, temperature, days held and estimated value are not on the bin card, and the lot line publishes moisture but no value; F-17-02 leaves stored days, loss share and projected grade out of the observation',
    );
    await expect(office.getByText(/estimated value/i)).toBeVisible();
  });

  test('The nightly quality change appears in the journal with a reason and a value effect.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await expect(page.getByText('Farm journal')).toBeVisible();
    await page.getByRole('button', { name: /^notices/ }).click();
    await expect(
      page.getByRole('region', { name: 'Journal notices' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no per-bin nightly line posts a moisture, grade or value change with a cause - only special wet-holding and root-frost notices exist; F-17-03 has three Night grade writers with no partition invariant and no persisted lastGradeAge record to audit',
    );
    await expect(page.getByText(/nightly quality/i)).toBeVisible();
  });

  test('The sell-or-hold projector includes quality loss, not just price drift.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    // The only projector is futures carry, and it says what it omits.
    await expect(
      office.getByRole('heading', { name: 'Store or sell?' }),
    ).toBeVisible();
    await expect(
      office.getByText(
        /Not included: storage cost, basis, elevator fees, shrink, interest\./,
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the one sell-or-hold surface is price-only and openly excludes storage cost, shrink and fees - the exact costs this feature is about; F-17-05 finds no combined hold/dry/sell decision surface anywhere',
    );
    await expect(office.getByText(/sell or hold/i)).toBeVisible();
  });

  test('Drying shows cost and expected grade recovery before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storageDesk(page);
    await office.getByRole('button', { name: 'More tools' }).click();
    const index = page.getByRole('dialog', { name: 'All farm tools' });
    await index
      .getByRole('textbox', { name: 'Search tools' })
      .fill('Dry stored grain');
    await index.getByRole('button', { name: /Dry stored grain/ }).first().click();
    const action = page
      .getByRole('dialog')
      .filter({ has: page.getByRole('button', { name: 'Review' }) });
    await expect(action).toBeVisible();
    // Engine authority (stage 4, stage 5): the estimate prices the batch, but
    // it publishes no post-dry grade - drying only regrades high-moisture lots.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const estimate = await submitTurn(page.request, sessionId, [
        {
          name: 'manage_storage',
          args: {
            action: 'estimate',
            cropId: 'corn',
            bushels: 1000,
            moisturePct: 20,
          },
        },
      ]);
      const priced = detailsOf(estimate);
      expect(
        priced['dryingCostCents'],
        'the drying estimate prices the batch',
      ).toBe(6000);
      expect(
        priced['projectedGradeAfterDrying'],
        'the estimate states the expected post-dry grade',
      ).toBeDefined();
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the dry form is a generic target-moisture number - the engine reconditions grade and restarts the clock, but no cost or expected grade recovery is shown before or after the call; F-17-01 shows grainGradeAfterDrying only handles high moisture, so an aged lot pays the fee and fuel and recovers no grade',
    );
    await expect(action.getByText(/grade recovery/i)).toBeVisible();
  });

  test('The settlement uses the regraded value, and the ticket shows it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the ticket shows a merged Discount row, not the regraded value or the original-versus-applied grade pair; F-17-04 also leaves the booked NAV at the pre-aging value for malting/feed lots',
    );
    await expect(office.getByText(/regraded value/i)).toBeVisible();
  });

  test('The same seed produces the same nightly quality path and the same settlement.', async ({
    page,
  }) => {
    const fingerprint = async (sessionId: string): Promise<string> => {
      const detail = await sessionDetail(page.request, sessionId);
      const context = detail.context as unknown as Record<string, unknown>;
      return JSON.stringify({
        finance: context['finance'],
        desks: context['desks'],
        crops: context['crops'],
      });
    };
    const first = await createSession(page.request, {
      seed: 'ux-stored-quality',
    });
    const second = await createSession(page.request, {
      seed: 'ux-stored-quality',
    });
    try {
      expect(
        await fingerprint(second.sessionId),
        'the same seed rebuilds the same stored-quality inputs',
      ).toBe(await fingerprint(first.sessionId));
    } finally {
      await stopSession(page.request, first.sessionId);
      await stopSession(page.request, second.sessionId);
    }
  });

  test('Every bin number is unit-labelled (°C, %, bu, $) and stamped with the day it was measured; a missing measurement reads "not tested".', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await structureDetail(page);
    // Units are published on the row: capacity in its unit, condition in %.
    await expect(office.getByText(/free$/).first()).toBeVisible();
    await expect(office.getByText(/Condition \d+%/).first()).toBeVisible();
    test.fail(
      true,
      'gap: bin readouts carry no measurement day stamp and a missing value prints as 0 ("0d") rather than "not tested" - the risk table defaults elapsed holding days to 0',
    );
    await expect(office.getByText(/not tested/i)).toBeVisible();
  });

  test('The sell-or-hold projector labels price drift and quality loss as estimates with their assumptions, and the sale receipt shows the regraded value it applied.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(office.getByText(/not a promise/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no projector with estimate-labelled price drift and quality loss, and no sale receipt with a regraded value',
    );
    await expect(office.getByText(/price drift/i)).toBeVisible();
  });

  test('A night with no change reads "no change posted", never −$0, and a bin that was never sampled shows no grade.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await expect(page.getByText('Farm journal')).toBeVisible();
    test.fail(
      true,
      'gap: the journal has no nightly bin line at all, so it can neither say "no change posted" nor distinguish an unmeasured bin from a zero change',
    );
    await expect(page.getByText(/no change posted/i)).toBeVisible();
  });

  test('At 360 px the chart reflows to the text summary and table with no horizontal overflow, actions are 44 px, and axe is clean with the bin detail open.', async ({
    page,
  }) => {
    await startFarm(page);
    await structureDetail(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });

  test('A test names that settlement uses the regraded value, not the harvest grade.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no ticket compares a regraded value with the harvest grade',
    );
    await expect(office.getByText(/not the harvest grade/i)).toBeVisible();
  });
});
