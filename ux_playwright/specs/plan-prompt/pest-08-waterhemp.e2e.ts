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
 * Waterhemp - gameplay UX prompt
 *
 * Where it appears (Guided Farm): field weed map with patches; "Waterhemp"
 * chip; Inbox "Waterhemp escapes spotted"; Plan-queue "Cultivate field" /
 * "Herbicide pass"; suggestion "Resistance is rising - rotate your tool";
 * plant-back warning when choosing next crop; journal.
 *
 * Analysis (Partially supported): the engine already carries waterhemp cost,
 * efficacy, seedbank, resistance, carryover and plant-back, and the Weed
 * screen exposes most of them as a table, but there is no tool ladder, no
 * patch map, no plant-back dialog at planting time, and no player-facing
 * receipt that joins this year's spend to next year's constraint.
 *
 * Results (prompt_results/entity-readiness/pests/waterhemp): partially
 * functional; findings 0 critical, 0 high, 5 medium, 2 low - W-01 the species
 * loss share is only a quality floor and harvest weed settlement is skipped or
 * misapplied, W-02 a weed pass can be billed at another profile's price, W-06
 * species seed-return machinery is dead, W-07 pressure ignores the seedbank.
 */
const prompt = loadPrompt('plan-prompt/pest-08-waterhemp.md');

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

/** Open the Pests desk, where the weed screen and tool ladder live. */
async function pests(page: Page) {
  await openOffice(page, 'Pests');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Weed screen' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can scout waterhemp, pick a tool and understand the cost without JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    await expect(
      pestsDesk.getByText(
        'No weed pressure or carryover reported. Scout a field to start the record.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no waterhemp patch or tool ladder reaches the desk - the weed screen is an empty table and the scout ladder exists only inside the scout result payload',
    );
    await expect(pestsDesk.getByText(/waterhemp escapes/i).first()).toBeVisible();
    await plainLanguage(page);
  });

  test('The ladder shows efficacy (85%), resistance effect and plant-back restriction.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no tool ladder is rendered - its efficacy, resistance effect and plant-back columns exist only in the scout result, never as desk rows; the profile publishes 1,800c/acre at 85% efficacy and 0.3 max loss, while the ladder itself charges 800 (weeder), 1,400 (hoe) or 2,800 (herbicide) and a weed pass can be billed at the settled profile\'s price instead (W-02)',
    );
    await expect(pestsDesk.getByRole('table', { name: /tool ladder/i })).toBeVisible();
    await expect(pestsDesk.getByText(/85%/)).toBeVisible();
  });

  test('Resistance visibly rises with repeated same-mode use and reduces control.', async ({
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
      'gap: no resistance meter is shown - the history panel is empty on the opening farm and no one-line causal sentence links repeated modes to reduced control; the resistance mechanics are live and consequential (stage 07: efficacy reduction, booking block at >= 0.9, cross-season carry), but projectResistanceTrajectory is advisory-only',
    );
    await expect(
      pestsDesk.getByRole('meter', { name: /resistance/i }).first(),
    ).toBeVisible();
  });

  test('Seedbank trend responds to control choices.', async ({ page }) => {
    await startFarm(page);
    await pests(page);
    test.fail(
      true,
      'gap: the seedbank is only published inside a weed alert as one cell with a one-season projection - there is no multi-year trend that responds to a control choice; waterhemp\'s species seed-return chain is dead so it banks like any cosmetic weed (W-06), and weed pressure never reads the seedbank (W-07)',
    );
    await expect(page.getByText(/seedbank (fell|trend)/i)).toBeVisible();
  });

  test('Plant-back is refused with a specific, recoverable message.', async ({
    page,
  }) => {
    await startFarm(page);
    await pests(page);
    test.fail(
      true,
      'gap: no plant-back dialog exists before planting - the check happens inside plant_field as a refusal, so no allowed-crop list or recoverable message is offered first',
    );
    await expect(
      page.getByText(/plant-back window has not passed/i),
    ).toBeVisible();
  });

  test('Yield loss up to 30% reaches the harvested lot and sale.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no weed competition state exists on the opening farm, and the harvest attribution names causes rather than a final loss with no settled lot or sale price; W-01 shows the 0.3 band is only a quality floor and the harvest value factor can book no weed loss at zero disease pressure or apply the weed band to a disease number',
    );
    await expect(pestsDesk.getByText(/yield loss/i).first()).toBeVisible();
  });

  test('The advisory band is never money.', async ({ page }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no 250-degree-day band is shown, and the weed projection is marked advisory only inside its caption',
    );
    const advisory = pestsDesk.getByRole('region', {
      name: 'Degree-day advisory',
    });
    await expect(advisory).toBeVisible();
    await expect(advisory.getByText(/\$/)).toHaveCount(0);
  });

  test('The AI cockpit explains the tool choice and resistance bet.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('link', { name: 'AI', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'Mission control' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the AI cockpit only configures model runs; there is no weed tool decision trace in the Guided Farm and producing one needs a model run',
    );
    await expect(
      page.getByRole('region', { name: /decision trace/i }),
    ).toBeVisible();
  });

  test('No tool id, mode code or JSON appears on the ladder or receipt; each tool has a plain name and a one-line mode.', async ({
    page,
  }) => {
    await startFarm(page);
    await pests(page);
    test.fail(
      true,
      'gap: no ladder or receipt is rendered, and the weed screen prints raw mode keys and values in its table columns',
    );
    await expect(page.getByRole('region', { name: /tool ladder/i })).toBeVisible();
    await noEngineIds(page);
  });

  test('Acres is bounded and defaults to the field; $/acre, %, months and days carry units, and the reference cost is labelled as one.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no acre control exists for a herbicide pass, and the reference cost is not shown as a labelled reference anywhere',
    );
    await expect(
      pestsDesk.getByRole('spinbutton', { name: /acres/i }).first(),
    ).toBeVisible();
    await expect(pestsDesk.getByText(/reference cost/i)).toBeVisible();
  });

  test('The Review step shows cost, resistance delta and plant-back together before Apply, and the receipt settles the same lines.', async ({
    page,
  }) => {
    await startFarm(page);
    await pests(page);
    test.fail(
      true,
      'gap: no herbicide action can be opened, so Review shows no cost, resistance delta or plant-back together and no receipt settles them; W-02 means the charge identity is not the tool\'s price, so even a receipt could not settle the lines honestly',
    );
    await expect(page.getByText(/resistance \+\d+/i)).toBeVisible();
  });

  test('A missing seedbank history reads "no history yet", not zero; a blocked tool names its plant-back reason in text.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    // Results layer (stage 09): field status publishes the persisted seedbank
    // (null when absent) and an advisory weed risk, so "no history yet" has
    // real data to be honest about.
    await engineSession(page, async (sessionId) => {
      const status = await submitTurn(page.request, sessionId, [
        { name: 'get_field_status' },
      ]);
      expect(status.ok).toBe(true);
      const text = JSON.stringify(status);
      expect(text, 'field status publishes the weed seedbank').toContain(
        'weedSeedbank',
      );
      expect(text, 'field status publishes the weed risk read').toContain(
        'weedRisk',
      );
    });
    test.fail(
      true,
      'gap: a missing seedbank reads "not published (only inside a weed alert)", never "no history yet", and no tool row exists to be blocked; the seedbank is live in soil state but waterhemp pressure does not depend on it (W-07)',
    );
    await expect(pestsDesk.getByText(/no history yet/i)).toBeVisible();
  });

  test('At 360 px no overflow, axe clean with the drawer open; a test names the plant-back refusal.', async ({
    page,
  }) => {
    await startFarm(page);
    const pestsDesk = await pests(page);
    test.fail(
      true,
      'gap: no drawer opens without a weed record, and the plant-back refusal does not exist to name',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(pestsDesk.getByText(/cannot follow that herbicide/i)).toBeVisible();
  });
});
