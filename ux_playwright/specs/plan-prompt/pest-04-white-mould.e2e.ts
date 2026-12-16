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
 * White mould - gameplay UX prompt
 *
 * Where it appears (Guided Farm): soybean field health card "White mould"
 * chip; canopy-closure and humidity banner; Inbox "Cool wet spell - white
 * mould risk"; Plan-queue "Scout soybeans" / "Fungicide pass"; harvest card
 * "White mould found at harvest"; suggestion "This canopy is dense - consider
 * a pass"; journal.
 *
 * Analysis (Partially supported): the white mould profile, its $28/acre cost,
 * 55% efficacy, 22% maximum loss and the honest efficacy sentence are
 * projected in the Pest desk, but the harvest inspection that the prompt
 * treats as the ending does not exist for soybean, an uninspected lot reads as
 * an ordinary lot, and the canopy/wetness driver is only a threshold
 * sentence.
 *
 * Results (prompt_results/entity-readiness/pests/white-mould): partially
 * functional; findings 0 critical, 0 high, 3 medium, 5 low - M1 no soybean
 * fungicide window, M2 infection pressure is last-tick (zeroed at maturity) so
 * harvest can book no disease loss, M3 harvest can fall back to the 0.25
 * default instead of white mould's 0.22 max loss.
 */
const prompt = loadPrompt('plan-prompt/pest-04-white-mould.md');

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

/** Open the Pests desk, where the canopy risk card and fungicide pass live. */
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
  test('A student understands that a $28/acre spray is only 55% effective.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    await expect(pestsDesk.getByText(NO_PROFILE)).toBeVisible();
    test.fail(
      true,
      'gap: the efficacy honesty sentence only renders in the Compare view, which needs a standing crop, and it never states "about 55 of 100 pressure points controlled" in words',
    );
    await expect(pestsDesk.getByText(/about 55 of 100/i)).toBeVisible();
  });

  test('Cool wet canopy conditions visibly raise risk.', async ({ page }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    // Results layer (stages 02 and 09): the engine derives the white-mould
    // infection pressure from wetness, canopy and 380 degree-days and persists
    // it with the wetness hours on the stand; the status publishes both keys.
    await engineSession(page, async (sessionId) => {
      const status = await submitTurn(page.request, sessionId, [
        { name: 'get_field_status' },
      ]);
      expect(status.ok).toBe(true);
      const text = JSON.stringify(status);
      expect(text, 'field status publishes wetness hours').toContain(
        'leafWetnessHours',
      );
      expect(text, 'field status publishes infection pressure').toContain(
        'infectionPressure',
      );
    });
    test.fail(
      true,
      'gap: the canopy driver is prose only - no canopy density is projected anywhere and wetness hours are never shown, so "cool, wet canopy - white mould risk is rising" has no surface; scouting also records a generic max-of-guilds scalar, not the persisted white-mould pressure (WLD-WM-M2), and the pressure is a one-day closed form (WLD-WM-L5)',
    );
    await expect(
      pestsDesk.getByText(/canopy (risk|density)|wetness hours/i).first(),
    ).toBeVisible();
    await plainLanguage(page);
  });

  test('The preview shows cost, window, PHI and resistance.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    await expect(pestsDesk.getByText(NO_PROFILE)).toBeVisible();
    test.fail(
      true,
      'gap: no fungicide preview exists without a standing crop - no cost x acres line, no window, PHI or resistance before confirmation, and there is no soybean spray-window rule (WLD-WM-M1); the 2,800c/acre profile cost is advisory, not the ledger charge (WLD-WM-L3)',
    );
    await expect(
      pestsDesk.getByText(/\$\d+\s*\/\s*acre\s*[x×]\s*\d+/i),
    ).toBeVisible();
    await expect(pestsDesk.getByText(/\bPHI\b/).first()).toBeVisible();
  });

  test('Harvest-time disease is visible and reaches grade and sale.', async ({
    page,
  }) => {
    await startFarm(page);
    await pests(page);
    test.fail(
      true,
      'gap: the harvest inspection is missing - no soybean harvest path grades sclerotinia timing (only dry bean and sunflower do), so no "found / not found" card exists and no sale price carries the grade loss; WLD-WM-M2 zeroes the persisted pressure at maturity so harvest can book no disease factor at all, and WLD-WM-M3 can fall back to the 0.25 default instead of 0.22',
    );
    await expect(page.getByText(/white mould (reduced|found)/i)).toBeVisible();
  });

  test('The advisory band is never money.', async ({ page }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no 380-degree-day band is drawn - the advisory box depends on a record carrying a GDD field and no ghost segment or text summary exists',
    );
    const advisory = pestsDesk.getByRole('region', {
      name: 'Degree-day advisory',
    });
    await expect(advisory).toBeVisible();
    await expect(advisory.getByText(/\$/)).toHaveCount(0);
  });

  test('Resistance is visible.', async ({ page }) => {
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
      'gap: the persisted resistance factor is not shown beside the spray decision - the history panel is empty and no meter reads before the next pass',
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

  test('The AI cockpit attributes loss to white mould at harvest.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('link', { name: 'AI', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'Mission control' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the AI cockpit only configures model runs; there is no white-mould harvest attribution in the Guided Farm and producing one needs a model run',
    );
    await expect(
      page.getByRole('region', { name: /harvest attribution/i }),
    ).toBeVisible();
  });

  test('No tool name, JSON or raw resistance value appears on the canopy card, honesty panel or receipt; efficacy is stated in words ("about 55 of 100").', async ({
    page,
  }) => {
    await startFarm(page);
    await pests(page);
    test.fail(
      true,
      'gap: the canopy card, honesty panel and receipt do not exist without a standing crop, and efficacy is only ever printed as a percentage badge',
    );
    await expect(page.getByText(/about 55 of 100/i)).toBeVisible();
    await noEngineIds(page);
  });

  test('Acres is bounded and defaults to the field; cost, PHI and day units are labelled at every step.', async ({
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

  test('The Review step shows the price beside the honest control range, and the receipt repeats it rather than claiming safety.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no spray action can be opened, so Review shows no price beside a control range and no receipt repeats a residual-risk line',
    );
    await expect(pestsDesk.getByText(/residual risk remains/i)).toBeVisible();
  });

  test('An uninspected lot is "not inspected", not clean; a disabled mode names its block in text.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: an uninspected lot reads "ungraded" like an ordinary lot, and no mode chip exists to name a block in text',
    );
    await expect(pestsDesk.getByText(/not inspected/i).first()).toBeVisible();
  });

  test('At 360 px no horizontal overflow, axe clean with the drawer open; a test names the "treated - residual risk remains" copy.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no drawer opens without a standing crop, and the "treated - residual risk remains" copy does not exist in Review or the receipt',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(pestsDesk.getByText(/residual risk remains/i)).toBeVisible();
  });
});
