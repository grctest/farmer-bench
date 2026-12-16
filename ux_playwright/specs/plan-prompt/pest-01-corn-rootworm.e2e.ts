import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  openTray,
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
 * Corn rootworm - gameplay UX prompt
 *
 * Where it appears (Guided Farm): corn field health card with a "Rootworm"
 * problem chip; pest detail drawer; Inbox alert "Rootworm pressure crossing
 * threshold"; Plan-queue chore "Scout corn field" / "Spray for rootworm";
 * suggestion card "Treat now or lose an estimated X bu?"; season journal.
 *
 * Analysis (Partially supported): the rootworm profile, its $26/acre cost, 75%
 * efficacy and pressure-vs-threshold read-out are projected and rendered in
 * the Pest desk's Crop protection drawer, but the economic-threshold decision,
 * the 550-degree-day band, the resistance delta before a spray and the
 * harvest-loss attribution the prompt is built around are not visible to the
 * player.
 *
 * Results (prompt_results/entity-readiness/crops/corn): partially functional;
 * 8 active findings (0 critical, 0 high, 1 medium, 7 low); green snap is dead
 * (CG-01), while harvest grading, storage and sale outlets are fully
 * functional on one price authority, settledLotPriceCents.
 */
const prompt = loadPrompt('plan-prompt/pest-01-corn-rootworm.md');

/** One engine session for authority checks; always stopped. */
async function engineSession(
  page: Page,
  run: (sessionId: string) => Promise<void>,
): Promise<void> {
  const { sessionId } = await createSession(page.request);
  try {
    await run(sessionId);
  } finally {
    await stopSession(page.request, sessionId);
  }
}

/** Open the Pests desk, where the rootworm drawer and treatment live. */
async function pests(page: Page) {
  await openOffice(page, 'Pests');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Crop protection', exact: true }),
  ).toBeVisible();
  return office;
}

/** The sentence the Crop protection drawer shows when no crop is standing. */
const NO_PROFILE =
  'No standing crop has a pest profile yet. Plant a crop, then scout to start the pressure record.';

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can scout a corn field, read the rootworm pressure and threshold, and decide without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    // The drawer is honest about having nothing to scout yet.
    await expect(pestsDesk.getByText(NO_PROFILE)).toBeVisible();
    test.fail(
      true,
      'gap: the opening field carries no corn, so no Rootworm chip or pressure is projected, and the economic threshold is not on screen - the Decide view shows the action threshold and admits the economic one "is only in the scout result" (pest-desk.tsx:1528-1533)',
    );
    await expect(
      pestsDesk.getByRole('button', { name: /Rootworm/ }).first(),
    ).toBeVisible();
    await expect(pestsDesk.getByText(/economic threshold \d/i)).toBeVisible();
    await plainLanguage(page);
  });

  test('The treatment preview shows $26/acre x acres, the window, PHI and resistance risk before confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    await expect(pestsDesk.getByText(NO_PROFILE)).toBeVisible();
    test.fail(
      true,
      'gap: no treatment preview exists without a standing crop - the spray form is the generic tool dialog with rate, water volume and nozzle only, and carries no "$26/acre x acres" line, window, PHI or resistance delta beside the product picker',
    );
    await expect(
      pestsDesk.getByText(/\$\d+\s*\/\s*acre\s*[x×]\s*\d+/i),
    ).toBeVisible();
    await expect(pestsDesk.getByText(/\bPHI\b/).first()).toBeVisible();
    await expect(pestsDesk.getByText(/resistance \+\d/i).first()).toBeVisible();
  });

  test('The degree-day forecast is visibly advisory and never shown as money lost.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no 550-degree-day band is shown - the advisory box only appears when a pest record happens to carry a GDD field (pest-desk.tsx:287, 444-461), and there is no accrued-vs-550 bar or projected maturity date',
    );
    const advisory = pestsDesk.getByRole('region', {
      name: 'Degree-day advisory',
    });
    await expect(advisory).toBeVisible();
    await expect(advisory.getByText(/550 degree-days/i)).toBeVisible();
    // Advisory means never money: the band carries a degree-day total, no $.
    await expect(advisory.getByText(/\$/)).toHaveCount(0);
  });

  test('Beneficial release visibly suppresses the same pressure and does not raise resistance.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    await expect(
      pestsDesk.getByRole('heading', { name: 'Beneficial releases' }),
    ).toBeVisible();
    await expect(
      pestsDesk.getByText('No beneficial release records reported.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: beneficial releases are history rows only - nothing applies suppression to a pressure reading, the release card is detached from the species it names, and no "no resistance cost" is stated',
    );
    await expect(pestsDesk.getByText(/suppression/i).first()).toBeVisible();
    await expect(pestsDesk.getByText(/no resistance cost/i).first()).toBeVisible();
  });

  test("An untreated outbreak lowers harvested grade or bushels, and the lot's sale price reflects it at every outlet.", async ({
    page,
  }) => {
    await startFarm(page);
    await pests(page);
    // Results layer (stages 01, 09-12): corn's guide publishes the real GDD
    // target, a harvested lot carries moisture and grade to every outlet, and
    // every outlet settles through the one settledLotPriceCents authority -
    // the loss can reach the price; only the attribution surface is missing.
    await engineSession(page, async (sessionId) => {
      const guide = await submitTurn(page.request, sessionId, [
        { name: 'get_crop_guide' },
      ]);
      expect(guide.ok).toBe(true);
      expect(
        JSON.stringify(guide),
        'the corn guide publishes its 1,425 C-day maturity target',
      ).toContain('"toMaturityGDays":1425');
    });
    test.fail(
      true,
      'gap: the harvest attribution names causes rather than a final loss (pest-desk.tsx:463-591) and its lot table omits grade, so no settled grade or outlet price reflects a rootworm loss - even though corn harvest writes grade/moisture to the lot and every outlet reads the same settledLotPriceCents authority (stage 10); CG-01 also leaves green snap dead, so V8-V12 wind damage cannot reach the stand at all',
    );
    await expect(
      page.getByText(/rootworm cost you \d+ bu|cut this lot by \d+ bu/i),
    ).toBeVisible();
  });

  test('Repeated same-mode sprays raise a visible resistance penalty.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    await expect(
      pestsDesk.getByRole('heading', { name: 'Resistance history' }),
    ).toBeVisible();
    await expect(
      pestsDesk.getByText(
        'No spray or treatment records reported, so there is no resistance history yet.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: resistance has no preview before a spray - the persisted same-mode factor appears only after the fact in Review and History, with no delta and no bands from the engine',
    );
    await expect(
      pestsDesk.getByRole('meter', { name: /resistance/i }).first(),
    ).toBeVisible();
  });

  test('Every rejection is specific, non-destructive and suggests the next valid action.', async ({
    page,
  }) => {
    await startFarm(page);
    await pests(page);
    test.fail(
      true,
      'gap: no rootworm treatment can be attempted on the opening farm, and the generic action refusal is a code sentence with no next valid action offered',
    );
    await expect(page.getByText(/next valid (action|step)|try instead/i)).toBeVisible();
  });

  test('The season journal and Inbox record every pest event and can be replayed.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    await pestsDesk.getByRole('button', { name: 'Close' }).click();
    await openTray(page, 'Journal');
    // Both journal tabs the criterion names are real.
    await expect(page.getByRole('region', { name: 'Journal turns' })).toBeVisible();
    await expect(page.getByRole('button', { name: /^inbox \(/ })).toBeVisible();
    test.fail(
      true,
      'gap: the journal lists turn receipts but keeps no pest-event history and offers no replay control',
    );
    await expect(
      page.getByRole('region', { name: 'Journal turns' }).getByRole('button', { name: /replay/i }),
    ).toBeVisible();
  });

  test('The AI cockpit can explain why a treatment was or was not worth it.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('link', { name: 'AI', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'Mission control' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the AI cockpit only configures model runs; there is no pest treatment trace in the Guided Farm and producing one needs a model run',
    );
    await expect(
      page.getByRole('region', { name: /decision trace/i }),
    ).toBeVisible();
  });

  test('No tool name, JSON or raw internal value (`scout_field`, resistance factor, degree-day total) appears on the drawer, compare or receipt; the degree-day figure is marked advisory in words, not only by colour.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: the rootworm drawer, compare and receipt do not exist without a standing crop, so their raw internal values and advisory wording cannot be checked there',
    );
    await expect(
      pestsDesk.getByText(/advisory forecast - not a loss estimate/i),
    ).toBeVisible();
    await noEngineIds(page);
  });

  test('Acres is a bounded whole number (1 to field acres) defaulting to the whole field, and the cost reads "$26 x acres" with the unit at every step.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no acre control exists for a rootworm spray - the generic form has no field-acre cap and no cost line multiplies $26 by acres',
    );
    await expect(
      pestsDesk.getByRole('spinbutton', { name: /acres/i }).first(),
    ).toBeVisible();
    await expect(
      pestsDesk.getByText(/\$\d+\s*\/\s*acre\s*[x×]/i),
    ).toBeVisible();
  });

  test('The Review control restates cost, round and window ("Spray 40 acres - $1,040 - window open 6 days"), and the deal block is visible before it is pressed.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no spray action can be opened, so Review has no cost/round/window restatement and no deal block is shown before it',
    );
    await expect(pestsDesk.getByText(/window open \d+ days?/i)).toBeVisible();
  });

  test('The spray ends in an in-dialog receipt with the settled pressure, cash line and resistance delta, and "Do another field" returns to a clean form.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no spray receipt exists; the generic action receipt has no settled pressure or resistance delta and its button reads "Do another", not "Do another field"',
    );
    await expect(
      pestsDesk.getByRole('button', { name: 'Do another field' }),
    ).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow and axe is clean with the drawer open; a test names the blocked-stage message and the receipt stage.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no drawer opens without a standing crop, and neither the blocked-stage message nor the receipt stage exists to name',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(
      pestsDesk.getByText(/dormant at this stage/i),
    ).toBeVisible();
  });
});
