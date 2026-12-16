import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Lime - gameplay UX prompt
 *
 * Where it appears (Guided Farm): `Soil pH` card in the field drawer; `Lime
 * recommended` suggestion; a spreader-requirement chip; the lime application
 * card in the plan queue.
 *
 * Analysis (Partially supported): lime has the strongest input surface in the
 * game: a dedicated `Lime` card with a per-field pH gauge and verdict, the
 * engine's tons/acre recommendation and expected pH, a spreader-kit state,
 * tons on hand, a buy shortcut and a `Spread lime` action that prefills the
 * rate and spreader; but there is no lag timeline, the rate is not capped at
 * the ceiling in the form, incorporation cannot be chosen, no lime price
 * appears on the card, and the expected pH is drawn from the full-credit curve
 * even when the pass will be surface-applied.
 *
 * Results (prompt_results/entity-readiness/inputs/lime): partially ready;
 * overall Partially functional, economics not evidenced; findings 0 critical,
 * 1 high (L-8), 3 medium (L-1, L-2, L-6), 4 low (L-3, L-4, L-5, L-7).
 */
const prompt = loadPrompt('plan-prompt/input-03-lime.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can explain why lime is applied now but helps later.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Lime', { exact: true }).first()).toBeVisible();
    await expect(
      office.getByText(/Lime moves pH toward the target slowly/),
    ).toBeVisible();
    await expect(
      office.getByText(/a surface pass credits less than incorporation/),
    ).toBeVisible();
  });

  test('The pH band, recommendation, ceiling and lag are visible before the load is committed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Lime', { exact: true }).first()).toBeVisible();
    await expect(office.getByText(/t lime on hand/)).toBeVisible();
    test.fail(
      true,
      'gap: L-5 - the card shows a pH gauge with a global target and an expected pH but no ceiling figure and no lag date before a load is committed - the card\'s target is 6.8 while the engine band is 6.0-7.0, and an acid or stale-limed field raises no alert',
    );
    await expect(office.getByText(/ceiling/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A missing spreader is caught before the application is queued.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(/The spreader needs the lime kit to carry lime/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a missing kit only appears as the button title and a badge, and the spreader row maps every machine - a tractor can be offered the lime kit - while no queue step exists to refuse visibly',
    );
    await expect(office.getByText(/no lime spreader/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Over-application past the ceiling is capped or warned with a reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Lime', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: L-4/L-8 - tonsPerAcre is min 0 step 0.1 with no max while the engine caps at 10 and the advice sets 0 at ceiling - the input cannot cap or warn, and the overshoot is refused only after the round trip; lime can even lower pH between 6.8 and 7, and the LIME_AGRONOMIC_WINDOW_CLOSED rejection is an unregistered code that the dispatcher turns into a HARNESS_ERROR',
    );
    await expect(office.getByText(/hard cap/i)).toBeVisible({ timeout: 2_000 });
  });

  test('pH visibly moves after the lag and the nutrient panel reflects it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Lime', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: L-1/L-6 - the card forecasts the pH change but never shows the settled pH after the lag, and the nutrient panel is not linked to it - no lag timeline exists; surface-then-incorporate reaches only ~44% of the claimed full credit at 2 t/ac, and no committed fixed-seed lime response evidences the economics',
    );
    await expect(office.getByText(/settled pH/i)).toBeVisible({ timeout: 2_000 });
  });

  test('Cash and ton inventory move exactly once.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/t lime on hand/)).toBeVisible();
    test.fail(
      true,
      'gap: L-2 - no lime application receipt reconciles one ton inventory move to one cash posting - the card reads inventory but never settles it; lime orders reserve no inventory and have no duplicate guard, so a second order can strand unpaid tons',
    );
    await expect(office.getByText(/posted once/)).toBeVisible({ timeout: 2_000 });
  });

  test('Rejections leave the form and inventory intact.', async ({ page }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const result = await submitTurn(request, sessionId, [
        { name: 'apply_lime', args: {} },
      ]);
      expect(result.ok, 'a lime pass without a field is refused').toBe(false);
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'the refused lime pass posts no cash',
      ).toBe(cashBefore);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('No raw tool name, JSON or spreader id appears on the lime surface; the field is chosen by name with its pH and the spreader by its name.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Lime', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: L-7 - fields are keyed by raw id (F-001) with no name, and there is no spreader picker at all - the kit button names the first machine, and the apply_lime fallback schema advertises keys the handler never reads',
    );
    await expect(
      office.getByRole('combobox', { name: /Spreader/ }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Tons are bounded (recommendation band, hard cap at the ceiling), unit-labelled and defaulted, and the expected pH is labelled a forecast with its lag date.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Lime', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: L-3 - tons are a read-only recommendation with no editable bounded field, and the expected pH forecast carries no lag date; the catalog ton is undefined between a metric tonne and a short ton',
    );
    await expect(office.getByText(/lag date/i)).toBeVisible({ timeout: 2_000 });
  });

  test('The review shows pH now, capped rate, tons, cost, expected pH and spreader status together, and a queued load ends in a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Lime', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no lime review step exists, so pH now, capped rate, tons, cost, expected pH and spreader status are never shown together before a receipt',
    );
    await expect(office.getByText(/spreader status/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('An untested field shows `pH not tested` and no recommendation; a test names that behaviour.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Lime', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: an untested field is omitted from the lime list entirely (the card renders null with no rows) and the existing wording is `No pH reported - run a soil test`, never `pH not tested`',
    );
    await expect(office.getByText(/pH not tested/).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('At 360 px the wizard has no horizontal overflow and axe is clean with it open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    test.fail(
      true,
      'gap: no lime application wizard exists; only the Field desk shell can be measured',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Lime application' }),
    ).toBeVisible({ timeout: 2_000 });
  });
});
