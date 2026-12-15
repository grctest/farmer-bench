import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Phosphate and potash fertilizer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): `Soil bank` card in the field drawer with P
 * and K bars; `Spread P/K before planting` suggestion; `Runoff watch` alert on
 * fields near a watercourse; harvest `Nutrient removal` line.
 *
 * Analysis (Partially supported): soil P and K are read per field (gauges with
 * a target band, sufficiency words and a limiting-nutrient badge), products can
 * be bought and applied through the shared fertilize action, and the engine
 * already computes P/K runoff per field; but the runoff number is never shown,
 * there is no build-up versus maintenance choice, no removal receipt that feeds
 * next season's rate, and the engine itself defers a calibrated P/K rate table.
 */
const prompt = loadPrompt('plan-prompt/input-02-phosphate-potash-fertilizer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can explain the difference between build-up and maintenance after one application.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Nutrient gauges', { exact: true }).first(),
    ).toBeVisible();
    await expect(office.getByText('Nutrient check', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: the P/K gauges show a value and target band but never explain build-up versus maintenance - the engine has no calibrated P/K rate table and says so',
    );
    await expect(office.getByText(/build-up|maintenance/).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Runoff risk and its expected cost are visible before spreading, especially near water.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Nutrient check', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: runoffPKgHa / runoffKKgHa are computed per field but no frontend reads them - no Runoff watch alert, no buffer/slope/rain panel and no expected loss before spreading',
    );
    await expect(office.getByText(/runoff/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test("The harvest removal receipt can be reused as next season's rate.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Harvest readiness', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no harvest nutrient-removal receipt is shown, and nothing offers it as next season\'s rate',
    );
    await expect(office.getByText(/next season/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Soil P and K visibly rise and the crop responds in the season report.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Nutrient gauges', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: P and K are static gauge values; no before/after rise or season-report response is shown',
    );
    await expect(office.getByText(/crop respon/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Cash and inventory move exactly once per action.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Crop inputs', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no spreading receipt reconciles one inventory move to one cash posting',
    );
    await expect(office.getByText(/posted once/)).toBeVisible({ timeout: 2_000 });
  });

  test('Rejections are specific, non-destructive and leave a next step.', async ({
    page,
  }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const result = await submitTurn(request, sessionId, [
        { name: 'apply_soil_amendment', args: {} },
      ]);
      expect(
        result.ok,
        'an amendment without a field is refused',
      ).toBe(false);
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'the refused application posts no cash',
      ).toBe(cashBefore);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('No raw tool name, JSON or product id appears on the P/K surface; products are chosen by name with their P2O5 / K2O content.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Nutrient gauges', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the gauges are keyed by raw field id and no product picker shows names with their P2O5 / K2O content - the option detail prints price and stock only',
    );
    await expect(
      office.getByRole('combobox', { name: /Product/ }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Rates are bounded, unit-labelled and defaulted, and the runoff figure is labelled an estimate, not a settled loss.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'fertilize');
    // The shared rate field carries its unit...
    await expect(action.getByText(/lb\/ac/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no P/K rate control defaults to maintenance or a build-up target, and no runoff figure is shown at all, settled or estimated',
    );
    await expect(action.getByText(/maintenance|build-up/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The review shows the bank before and after, runoff band and expected loss, cost and cash after together, and spreading ends in a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Nutrient check', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no P/K spreading review, so the bank before/after, runoff band, expected loss, cost and cash after are never shown together - the summary lists only the selected target',
    );
    await expect(office.getByText(/expected loss/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('An untested field shows `P not tested` / `K not tested`, never a mid-band bar; a test names that behaviour.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Nutrient gauges', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: an untested field is omitted from the gauges, so neither `P not tested` nor `K not tested` is ever shown with a soil-test offer',
    );
    await expect(office.getByText(/[PK] not tested/).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('At 360 px the wizard has no horizontal overflow and axe is clean with it open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    test.fail(
      true,
      'gap: no P/K spreading wizard exists; only the Crops desk shell can be measured',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'P and K application' }),
    ).toBeVisible({ timeout: 2_000 });
  });
});
