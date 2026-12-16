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
 * Nitrogen fertilizer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): `Nitrogen` card in the Shop > Inputs shelf;
 * a `Nutrient check` chip on the crop card; a `Sidedress N` suggestion with
 * days left in the window; an application card in the plan queue; a harvest
 * `Nutrition` line in the season report.
 *
 * Analysis (Partially supported): the dashboard reads nitrogen well (per-field
 * N/P/K gauges, a nutrient check with sufficiency words, an N planner with MRTN
 * band, credits, price per lb and a leaching warning) and the `Fertilize a
 * field` action runs with a dry-run preview and receipt, but the rate field has
 * no recommended default or band, the split-pass comparison exists only in the
 * engine, burn and leaching risk are prose rather than bands, there is no N
 * window countdown, and the review step has no nitrogen-specific deal block.
 *
 * Results (prompt_results/entity-readiness/inputs/nitrogen-fertilizer):
 * partially ready; overall Partially functional, economics not evidenced;
 * findings 0 critical, 1 high (N-11), 4 medium (N-1, N-2, N-3, N-8),
 * 6 low (N-4, N-5, N-6, N-7, N-9, N-10).
 */
const prompt = loadPrompt('plan-prompt/input-01-nitrogen-fertilizer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can buy nitrogen, apply it, and explain why the rate and timing they chose were good or bad.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Nutrient check', { exact: true }).first(),
    ).toBeVisible();
    await expect(office.getByText(/Soil N \d+ lb\/ac/).first()).toBeVisible();
    await office.getByRole('button', { name: 'Close' }).click();
    // The guided fertilize action is the apply flow.
    const action = await openAction(page, 'fertilize');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the desk shows a nutrient gauge and advice per field and the form runs, but nothing explains the chosen rate and timing back to the player - the rate has no band, the window no countdown',
    );
    await expect(action.getByText(/why this rate|rate and timing/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The preview shows both retention and leaching risk before the pass is queued.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'fertilize');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: N-2/N-3 - the pass has a generic dry-run preview but no retention estimate and no leaching risk band - the planner only reads yesterday\'s flux; rain-driven urea volatilisation is unreachable from the live application and wet-spring retention is caller-driven rather than state-derived',
    );
    await expect(action.getByText(/leaching risk/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A split application visibly retains more than one large pass in the preview.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Nitrogen planner', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: splitNitrogenEfficacy (0.67 single, 0.75 same-stage, 1.0 split) is engine knowledge with no surface - the planner defers split staging to the work order and the preview compares nothing; the worn-spreader metered rate is also recorded but never settled (N-1)',
    );
    await expect(office.getByText(/split application/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Over-application and out-of-window attempts are warned or refused with a specific reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Crop inputs', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: N-6/N-11 - no over-application or out-of-window warning is surfaced on the desk or the form - the burn band and the top-dress cutoff exist only in the engine, the max N rate is enforced but not published, and the RATE_ABOVE_MAX rejection is an unregistered code that the dispatcher turns into a HARNESS_ERROR',
    );
    await expect(
      office.getByText(/out of (the )?window|over-appl/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test("The harvest report connects the season's nitrogen to a yield outcome.", async ({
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
      'gap: N-8 - the harvest readiness card shows no Nutrition line linking applied nitrogen to a yield outcome - the season recap keeps them separate and says the response is not published per field, and no committed fixed-seed N-response reconciliation exists',
    );
    await expect(office.getByText(/Nutrition/).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Inventory and cash move exactly once per purchase or application.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Crop inputs', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: N-5 - the engine dispatches once and validates inventory and cash, but no purchase or application receipt in the desk reconciles one inventory move to one cash posting, and there is no duplicate-application guard: a retried call doubles the pass when inventory allows',
    );
    await expect(office.getByText(/posted once/)).toBeVisible({ timeout: 2_000 });
  });

  test('No rejected action consumes inventory or cash.', async ({ page }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const result = await submitTurn(request, sessionId, [
        { name: 'fertilise_field', args: {} },
      ]);
      expect(result.ok, 'a fertiliser pass without a field is refused').toBe(
        false,
      );
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'the refused pass consumes no cash',
      ).toBe(cashBefore);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('No raw tool name, JSON or product id appears on the nitrogen surface; products and fields are picked by name with their context.', async ({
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
      'gap: N-10 - the nutrient gauges are keyed by raw field id (F-001), and no product picker annotates shed inventory - the form shows raw product ids and its fallback schema advertises keys the handler never reads',
    );
    await expect(
      office.getByRole('combobox', { name: /Product/ }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The rate is bounded, unit-labelled and defaulted to the recommended band, and an out-of-band value is explained rather than silently accepted.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'fertilize');
    // The form does have a rate field with its unit...
    await expect(action.getByText(/lb\/ac/).first()).toBeVisible();
    test.fail(
      true,
      'gap: N-6 - rate_lb_ac is a bare number (min 0) - the MRTN band computed in the same session never becomes the field\'s default, there is no clamp message and no reset to band, and the engine maximum is not published to the player',
    );
    await expect(
      action.getByRole('spinbutton', { name: 'Nitrogen rate' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The review step shows soil N now, retained estimate, risk bands, cost and cash after together, and the application ends in a receipt.', async ({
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
      'gap: N-4 - actionSummaryLines has no fertilize case, so the review shows only the selected target - soil N, retained estimate, risk bands, cost and cash after are never assembled with a receipt; all applied N is also booked as immediately leachable nitrate',
    );
    await expect(office.getByText(/retained estimate/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('An untested field shows `N not tested`, not a numeric default; a test names that behaviour.', async ({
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
      'gap: N-7/N-9 - an untested field is simply omitted from the nutrient gauges and skipped by the advice, never labelled `N not tested` with a soil-test offer; no N-sufficiency alert exists and EXPIRED_PRODUCT is not engine-backed',
    );
    await expect(office.getByText(/N not tested/).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('At 360 px the wizard has no horizontal overflow and axe reports no serious/critical violations with it open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    test.fail(
      true,
      'gap: no nitrogen application wizard exists; only the Crops desk shell can be measured',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Nitrogen application' }),
    ).toBeVisible({ timeout: 2_000 });
  });
});
