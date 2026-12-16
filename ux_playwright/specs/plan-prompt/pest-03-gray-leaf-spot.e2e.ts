import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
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
 * Gray leaf spot - gameplay UX prompt
 *
 * Where it appears (Guided Farm): corn field health card "Gray leaf spot"
 * chip; humid-weather banner; Inbox alert "Wet canopy - disease risk rising";
 * Plan-queue "Scout corn" / "Fungicide pass"; suggestion "The forecast window
 * closes in 2 days"; journal.
 *
 * Analysis (Partially supported): the gray leaf spot profile, $30/acre cost,
 * 65% efficacy, 18% maximum loss and 12-hour leaf-wetness threshold are
 * projected and readable in the Pest desk, but the wetness-driven risk that
 * the prompt is about is never shown as hours, there is no fungicide window
 * for corn anywhere in the UI or the engine's window rules, and the
 * mode-rotation and harvest-grade consequences are absent.
 *
 * Results (prompt_results/entity-readiness/pests/gray-leaf-spot): partially
 * functional; findings 0 critical, 0 high, 1 medium, 5 low - M1 harvest loss
 * can be priced with the wrong profile (0.25 default instead of 0.18), L3 no
 * corn fungicide window, L1 alert collapses guilds; the pressure model,
 * resistance and failure paths are fully functional.
 */
const prompt = loadPrompt('plan-prompt/pest-03-gray-leaf-spot.md');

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

/** Open the Pests desk, where the disease drawer and fungicide pass live. */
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
  test('A student can see why the weather raises risk and decide without JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    await expect(pestsDesk.getByText(NO_PROFILE)).toBeVisible();
    // Results layer (stages 02 and 09): the engine really derives a bounded
    // infection pressure from the 480 degree-day and 12-hour wetness inputs
    // and publishes it, with the wetness hours, on every field status - only
    // the Guided surface that would explain it is missing.
    await engineSession(page, async (sessionId) => {
      const status = await submitTurn(page.request, sessionId, [
        { name: 'get_field_status' },
      ]);
      expect(status.ok).toBe(true);
      const text = JSON.stringify(status);
      expect(
        text,
        'field status publishes leaf-wetness hours',
      ).toContain('leafWetnessHours');
      expect(
        text,
        'field status publishes the persisted infection pressure',
      ).toContain('infectionPressure');
    });
    test.fail(
      true,
      'gap: the wetness that drives infection is described but never measured on screen - the UI shows only the 12-hour threshold sentence and a general 7-day outlook, so "9 wet hours yesterday" can never appear; the store is also a one-day closed form (WLD-GLS-L5) and the alert collapses every guild to one scalar (WLD-GLS-L1)',
    );
    await expect(
      pestsDesk.getByText(/\d+ wet hours|wetness hours/i).first(),
    ).toBeVisible();
    await plainLanguage(page);
  });

  test('The preview shows $30/acre, window, PHI and resistance.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    await expect(pestsDesk.getByText(NO_PROFILE)).toBeVisible();
    test.fail(
      true,
      'gap: no fungicide preview exists without a standing crop - no "$30/acre x acres" line, and no corn spray window exists at all: CROP_SPRAY_WINDOWS has dry bean, barley and potato only (WLD-GLS-L3), so the strip has no data source; the 3,000c/acre profile cost is also advisory and does not reconcile to the spray ledger charge (WLD-GLS-L4)',
    );
    await expect(
      pestsDesk.getByText(/\$\d+\s*\/\s*acre\s*[x×]\s*\d+/i),
    ).toBeVisible();
    await expect(pestsDesk.getByText(/window (open|closing|closed)/i)).toBeVisible();
  });

  test('A spray outside the window has an honest, visible outcome.', async ({
    page,
  }) => {
    await startFarm(page);
    await pests(page);
    test.fail(
      true,
      'gap: no spray can be made on the opening farm, the receipt carries no window verdict, and the "mistimed spray" chain stops before settlement because corn has no leaf-disease timing gate - there is no corn entry in CROP_SPRAY_WINDOWS (WLD-GLS-L3)',
    );
    await expect(page.getByText(/outside the infection window/i)).toBeVisible();
  });

  test('The advisory band is never shown as money.', async ({ page }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no 480-degree-day band is drawn - the advisory box depends on a record carrying a GDD field and the gauge has no hatched ghost segment',
    );
    const advisory = pestsDesk.getByRole('region', {
      name: 'Degree-day advisory',
    });
    await expect(advisory).toBeVisible();
    await expect(advisory.getByText(/\$/)).toHaveCount(0);
  });

  test('Infection reaches lot grade/yield and every sale outlet.', async ({
    page,
  }) => {
    await startFarm(page);
    await pests(page);
    test.fail(
      true,
      'gap: no infection state exists on the opening farm, and no lot grade or outlet price carries an attributed gray-leaf-spot loss - and when the loss is settled, WLD-GLS-M1 can price it with the 0.25 default instead of gray leaf spot\'s 0.18 max loss (a 39% over-price) because a persisted insect profile id suppresses the disease profile',
    );
    await expect(
      page.getByText(/gray leaf spot cost this lot \d+ bu/i),
    ).toBeVisible();
  });

  test('Resistance is visible before the next same-mode spray.', async ({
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
      'gap: no resistance delta is previewed before a spray, and no rotation option is offered - the compare lists one Spray card and the form lists products without a "different mode from last time" flag; the resistance mechanism itself is live (stage 07), but projectResistanceTrajectory has no caller so the projection stays advisory-only',
    );
    await expect(
      pestsDesk.getByRole('meter', { name: /resistance/i }).first(),
    ).toBeVisible();
  });

  test('Rejections are specific and recoverable.', async ({ page }) => {
    await startFarm(page);
    await pests(page);
    test.fail(
      true,
      'gap: no fungicide action can be attempted on the opening farm, and the generic refusal is a code sentence with no recovery step',
    );
    await expect(
      page.getByText(/past the vulnerable stage|try instead/i),
    ).toBeVisible();
  });

  test('The AI cockpit shows wetness, pressure and the decision.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('link', { name: 'AI', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'Mission control' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the AI cockpit only configures model runs; there is no gray leaf spot decision trace in the Guided Farm and producing one needs a model run',
    );
    await expect(
      page.getByRole('region', { name: /decision trace/i }),
    ).toBeVisible();
  });

  test('No tool name, JSON or raw threshold constant appears on the weather strip, window badge or receipt; the advisory ghost is labelled in words.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: the weather strip, window badge and receipt do not exist without a standing crop, so their raw constants and advisory wording cannot be checked',
    );
    await expect(pestsDesk.getByText(/advisory/i).first()).toBeVisible();
    await noEngineIds(page);
  });

  test('Acres is bounded and defaults to the field; hours, $/acre, $ and days each carry units at every appearance.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no acre control exists for a fungicide pass, and no cost line multiplies $/acre by acres',
    );
    await expect(
      pestsDesk.getByRole('spinbutton', { name: /acres/i }).first(),
    ).toBeVisible();
    await expect(pestsDesk.getByText(/\$\d+\s*\/\s*acre\s*[x×]/i)).toBeVisible();
  });

  test('The window state (open / closing / closed) sits next to the Review control before commitment, and the receipt repeats it with the settled pressure.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no spray action can be opened, so no window state sits beside Review and no receipt repeats it with a settled pressure',
    );
    await expect(
      pestsDesk.getByText(/window (open|closing|closed)/i),
    ).toBeVisible();
  });

  test('A stale or missing wetness value reads "not reported", never as dry hours; a disabled spray explains itself in text.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no wetness value is shown at all, so a stale one has no "not reported" state, and no spray control carries a blocking explanation',
    );
    await expect(pestsDesk.getByText(/wetness not reported/i)).toBeVisible();
  });

  test('At 360 px no horizontal overflow, axe clean with the drawer open; a test names the mistimed-spray outcome.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no drawer opens without a standing crop, and the mistimed-spray outcome does not exist to name',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(pestsDesk.getByText(/little effect/i)).toBeVisible();
  });
});
