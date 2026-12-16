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
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Baler + hay equipment - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Hay is ready?" card with a moisture gauge
 * and a bale-now/wait verdict, a Baling Planner, a combustion-risk alert, a
 * contractor compare card and a bale-lot quality card.
 *
 * Analysis (Partially supported): the Forage planner is one of the strongest
 * machinery surfaces in the dashboard (windrow moisture and quality gauges,
 * rain risk, cure advice, bale-window estimate, lot quality and value), but the
 * moisture bands are undrawn, storage capacity is not projected, and a heating
 * lot has only a badge - no alert with open/move/discard actions - so the
 * combustion lesson has no recovery path in the UI.
 *
 * Results (prompt_results/entity-readiness/equipment/baler-hay-equipment):
 * partially functional; the bale-to-feed loop is source-verified end to end
 * and economics are not established; findings 4 medium (BALER-CAL-DUPLICATE,
 * WET-WINDROW-FUEL, COLD-EXPOSURE-CAP, USED-BASIS) and 2 low
 * (BALE-SETTINGS-ABSENT, COLD-WEAR-VALUE).
 */
const prompt = loadPrompt('plan-prompt/equipment-20-baler-hay-equipment.md');

/** The Equipment desk, where the forage planner and lots live. */
async function desk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Equipment');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can bale a field and understand the moisture verdict without reading JSON or a tool name.', async ({
    page,
  }) => {
    const office = await desk(page);
    await plainLanguage(page);
    // The forage planner is real, with its honest no-windrow state.
    await expect(
      office.getByRole('region', { name: 'Forage planner' }),
    ).toBeVisible();
    await expect(
      office.getByText(
        'No windrows curing. Mow alfalfa or a cover mix to start one.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the moisture bands and moistureBandReason are projected but never rendered - only cure advice and a single safe-moisture target are drawn',
    );
    await expect(office.getByText(/15-18%/)).toBeVisible();
  });

  test('The safe band (15-18%) and the harvest range (20-30%) are explained in the UI.', async ({
    page,
  }) => {
    const office = await desk(page);
    test.fail(
      true,
      'gap: the harvest range is never shown beside the bale band - the projection carries targetMoisturePct, safeMoistureMinPct, safeMoistureMaxPct and the band reason, and none of them is rendered',
    );
    await expect(office.getByText(/20-30%/)).toBeVisible();
  });

  test('Baling above the safe band previews a quality drop and a combustion risk.', async ({
    page,
  }) => {
    const office = await desk(page);
    test.fail(
      true,
      'gap: the bale form takes only machine and operator - the preview carries no quality drop and no combustion-risk badge',
    );
    await expect(
      office.getByRole('region', { name: 'Bale preview' }),
    ).toBeVisible();
    await expect(office.getByText(/combustion risk/i)).toBeVisible();
  });

  test('A wet lot produces a visible Night consequence with recovery actions.', async ({
    page,
  }) => {
    const office = await desk(page);
    test.fail(
      true,
      'gap: a heating lot has only a badge - manage_forage has no UI, so there is no alert with open, move or discard and their costs; the Night burn itself is real (seeded forage.combustion roll, kg burned, loss posted), and WET-WINDROW-FUEL lets a curing windrow burn diesel before the completion refusal',
    );
    await expect(
      office.getByRole('region', { name: 'Combustion alert' }),
    ).toBeVisible();
    await expect(office.getByRole('button', { name: 'Open' })).toBeVisible();
    await expect(office.getByRole('button', { name: 'Discard' })).toBeVisible();
  });

  test('The contractor alternative shows its fee and the costs it avoids.', async ({
    page,
  }) => {
    const office = await desk(page);
    test.fail(
      true,
      'gap: the contractor baling quote lives in the booking wizard with no own-cost (diesel, hours, wear) beside it - no compare card exists',
    );
    await expect(
      office.getByRole('region', { name: 'Contractor compare' }),
    ).toBeVisible();
  });

  test('Bales, quality, storage and cash each change exactly once.', async ({
    page,
  }) => {
    const office = await desk(page);
    // Engine authority (stage 1): the baler is 3,500,000 c with a 7-day lead
    // and both bale operations, and a second purchase is refused with no cash.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const first = await submitTurn(request, sessionId, [
        { name: 'buy_machine', args: { equipmentId: 'baler_hay_equipment' } },
      ]);
      expect(first.ok, `the baler should be orderable: ${first.code}`).toBe(
        true,
      );
      expect(first.results[0]?.details?.['purchasePriceCents']).toBe(3_500_000);
      expect(first.results[0]?.details?.['leadTimeDays']).toBe(7);
      const afterFirst = await sessionDetail(request, sessionId);
      const cashAfterFirst = afterFirst.context?.finance?.cashCents ?? 0;
      expect(cashBefore - cashAfterFirst).toBe(3_500_000);
      const second = await submitTurn(request, sessionId, [
        { name: 'buy_machine', args: { equipmentId: 'baler_hay_equipment' } },
      ]);
      expect(second.ok, 'a second baler is refused').toBe(false);
      expect(second.code).toBe('DUPLICATE_EQUIPMENT');
      const afterSecond = await sessionDetail(request, sessionId);
      expect(
        afterSecond.context?.finance?.cashCents ?? 0,
        'the refused retry posts no cash',
      ).toBe(cashAfterFirst);
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: no bale receipt shows bales, quality, storage and cash settling exactly once',
    );
    await expect(
      office.getByRole('region', { name: 'Bale receipt' }),
    ).toBeVisible();
  });

  test('Full storage blocks the job with a clear next step.', async ({
    page,
  }) => {
    const office = await desk(page);
    test.fail(
      true,
      'gap: ForageLotView carries no storage id or capacity, so a full barn cannot be seen before a failed job and no clear/sell next step is offered',
    );
    await expect(office.getByText(/Clear storage|Sell bales/)).toBeVisible();
  });

  test('The bale log is inspectable per field and lot.', async ({ page }) => {
    const office = await desk(page);
    test.fail(
      true,
      'gap: lots are a current list, not a history - no bale log by field and lot exists',
    );
    await expect(office.getByRole('region', { name: 'Bale log' })).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on the baling surface; the moisture gauge shows the safe bale band and the harvest range as distinct labelled bands.', async ({
    page,
  }) => {
    const office = await desk(page);
    await expect(
      office.getByRole('region', { name: 'Forage planner' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the fleet list prints raw machine ids, and the gauge draws one target with no labelled safe band or harvest range',
    );
    await noEngineIds(page);
    await expect(
      office.getByRole('meter', { name: /safe bale band/i }),
    ).toBeVisible();
  });

  test('An untested windrow cannot read as safe: it shows "moisture unknown - test first" and Bale stays amber.', async ({
    page,
  }) => {
    const office = await desk(page);
    test.fail(
      true,
      'gap: there is no moisture test verb, and a missing reading has no "moisture unknown" state - the row is simply absent',
    );
    await expect(office.getByText(/moisture unknown/i)).toBeVisible();
  });

  test('The deal (bales, acres, moisture verdict, diesel, hours, cost, expected grade, risk badge) is visible before Bale, and the receipt keeps the lot grade and risk.', async ({
    page,
  }) => {
    const office = await desk(page);
    test.fail(
      true,
      'gap: no bale deal is previewed and no receipt keeps a grade or risk badge',
    );
    await expect(office.getByRole('region', { name: 'Bale deal' })).toBeVisible();
  });

  test('At 360 px the planner and storage table have no horizontal overflow and axe is clean with the combustion alert open.', async ({
    page,
  }) => {
    const office = await desk(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the combustion alert and storage table do not exist; only the Equipment desk can be measured at 360 px',
    );
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: 'Combustion alert' }),
    ).toBeVisible();
  });

  test('A test names the wet-baling path: baling above the band previews the quality drop and risk, and the resulting lot carries the badge.', async ({
    page,
  }) => {
    const office = await desk(page);
    test.fail(
      true,
      'gap: baling above the band is not a priced choice with a face - no preview shows the quality drop or the risk, so no lot can carry the badge',
    );
    await expect(
      office.getByText(/above the safe band/i),
    ).toBeVisible();
  });
});
