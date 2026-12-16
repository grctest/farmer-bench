import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  advanceDay,
  createSession,
  openOffice,
  stopSession,
  turnContext,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { plainLanguage } from '../../support/probes.ts';

/**
 * Sunlight-day-length farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Crop desk "Light & thermal time" card,
 * the day-length ribbon in the Weather strip, the stage ladder on field
 * detail, the planting dialog's projected stage dates, and journal posts for
 * stage transitions and gate waits.
 *
 * Analysis (Partially supported): Partially supported. GDD progress and
 * solar-driven weather exist, but day length, solar radiation, base
 * temperature, photoperiod and vernalization are published yet invisible, and
 * there is no stage ladder or planting projection.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/sunlight-day-length-farmer):
 * overall PARTIALLY READY; 7 stages (1 mostly works, 2 works, 3 works with a narrowed
 * solar path, 4 gate works but the payoff is unreachable in-year, 5 long-day only,
 * 6 works, 7 not closable in-year); findings 1 critical, 1 high, 2 medium, 1
 * low-medium, 1 low.
 */
const prompt = loadPrompt('environmental-prompts/10-sunlight-day-length-farmer.md');

/** The Crop desk of the Farm office. */
async function cropDesk(page: Page) {
  await openOffice(page, 'Crops');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Crop desk', exact: true }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("The field card shows day length, solar radiation with an estimate label and band, accumulated GDD against the next stage, and the crop's base temperature.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field environment' }),
    ).toBeVisible();
    // Engine authority: day length, base temperature and GDD fraction are
    // already in the field block; only the card is missing.
    const { sessionId } = await createSession(page.request);
    try {
      const context = (await turnContext(page.request, sessionId)) as unknown as {
        fields?: readonly {
          dayLengthHours?: number;
          latitudeDeg?: number;
          gddFraction?: number;
        }[];
      };
      const field = context.fields?.[0];
      expect(field?.dayLengthHours, 'day length is published').toBeDefined();
      expect(field?.latitudeDeg, 'latitude is published as provenance').toBeDefined();
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: dayLengthHours, solarMj, baseTempC and the per-stage GDD threshold are published (or reachable) but no card shows them - only a GDD percent hint and chip exist; get_climate, the tool the prompt names, exposes no day length, solar, GDD or base temperature (L-4)',
    );
    await expect(office.getByText(/day length/i).first()).toBeVisible();
    await expect(office.getByText(/base temperature/i).first()).toBeVisible();
  });

  test('A locked stage names its gate (photoperiod or vernalization) with hours accrued and the requirement.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Crop catalog' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no stage ladder with locked stages - photoperiod and vernalization appear only in the glossary, and the vernalization readout is dropped; the observation publishes winter-wheat vernalization and photoperiod numbers for every crop, including day-neutral ones (L-3)',
    );
    await expect(office.getByText(/needs long days/i).first()).toBeVisible();
    await expect(office.getByText(/needs chilling/i).first()).toBeVisible();
  });

  test('Changing the planting date updates the projected stage dates before the player confirms.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Crop catalog' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the planting preview has no projected stage dates at all, so changing the date cannot update them; the stand does stamp a predictedFloweringDay from a fixed daily GDD, which is advisory and not weather-updated (stage 2)',
    );
    await expect(office.getByText(/projected stage dates/i)).toBeVisible();
  });

  test('An unavailable radiation forecast or stage projection shows an honest unavailable state, never a zero or a guess.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByText('Run details').first().click();
    const strip = page.locator('[aria-label="Weather strip"]');
    // The strip is honest about the forecast bands it does not carry.
    await expect(strip).toContainText(
      'days without a band have uncertainty not published',
    );
    test.fail(
      true,
      'gap: solar radiation is never rendered, so a missing radiation day has no unavailable state, and no stage projection exists to be unavailable; solar GDD scaling is passed only for long-day stands, so the published day-neutral sensitivity is unreachable (L-2)',
    );
    await expect(strip.getByText(/radiation not recorded/i)).toBeVisible();
  });

  test('The season recap reports settled outcomes and does not claim a counterfactual the engine did not run.', async ({
    page,
  }) => {
    await startFarm(page, { days: 1 });
    await advanceDay(page);
    const recap = page.getByRole('dialog', { name: 'Season recap' });
    await expect(recap).toBeVisible();
    await expect(
      recap.getByRole('heading', { name: 'Weather and environment' }),
    ).toBeVisible();
    await expect(recap.getByText('Season rain')).toBeVisible();
    test.fail(
      true,
      'gap: the recap has no planting-window outcome rows and no statement about what it did not simulate, so the counterfactual promise is untested; winter wheat is the only light-gated crop and cannot mature inside the 365-day year, so the recap can never show its harvest (L-1)',
    );
    await expect(recap.getByText(/counterfactual/i)).toBeVisible();
  });

  test('No raw tool name, JSON or field id appears on the light card or plant dialog; fields and crops are named.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    // The desk currently identifies the field by its raw engine id.
    await expect(office.getByText('F-001').first()).toBeVisible();
    test.fail(
      true,
      'gap: the field is identified by the raw engine id F-001, and there is no light card that names fields and crops',
    );
    await plainLanguage(page);
    await expect(office.getByText('F-001')).toHaveCount(0);
  });

  test('Day length is hours and minutes, radiation MJ/m² with a band, GDD degree-days - each unit-labelled, estimates distinct from settled.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByText('Run details').first().click();
    const strip = page.locator('[aria-label="Weather strip"]');
    await expect(strip).toContainText(/\d+\.\d+mm/);
    test.fail(
      true,
      'gap: day length, radiation in MJ/m² and GDD degree-days are not shown with units and estimate styling anywhere in the Guided Farm; GDD reads as a unitless percentage while the prompt asks for degree-days',
    );
    await expect(strip.getByText(/MJ\/m²/).first()).toBeVisible();
    await expect(strip.getByText(/\d+ h \d+ min/).first()).toBeVisible();
  });

  test('The planting preview updates before Confirm and the receipt keeps the accepted estimates and gate expectations.', async ({
    page,
  }) => {
    await startFarm(page);
    await cropDesk(page);
    test.fail(
      true,
      'gap: the plant dialog shows no estimates or gate expectations, so the receipt cannot keep them; the only stamped projection is the advisory fixed-rate flowering day (stage 2)',
    );
    await expect(page.getByText(/gate expectation/i).first()).toBeVisible();
  });

  test('A locked stage states its gate and requirement in text, and an unavailable projection says so rather than showing a date.', async ({
    page,
  }) => {
    await startFarm(page);
    await cropDesk(page);
    test.fail(
      true,
      'gap: no stage projection is rendered at all, so a missing one is never stated as unavailable; photoperiodFactor is capped or uncapped depending on the call site, so the published factor can disagree with the applied one (L-5)',
    );
    await expect(
      page.getByText(/projection unavailable/i).first(),
    ).toBeVisible();
  });

  test('A test names the behaviour: moving the planting date moves the projected anthesis off a short-day window and the gate badge updates.', async ({
    page,
  }) => {
    await startFarm(page);
    await cropDesk(page);
    test.fail(
      true,
      'gap: there is no anthesis projection and no photoperiod gate badge to update in the plant dialog; the only sensitive crop cannot reach harvest in-year (L-1) and solar pacing never reaches a harvestable crop (L-2)',
    );
    await expect(page.getByText(/anthesis/i).first()).toBeVisible();
    await expect(page.getByText(/short-day window/i).first()).toBeVisible();
  });
});
