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
 * Compost - gameplay UX prompt
 *
 * Where it appears (Guided Farm): `Amendments` section in the field drawer;
 * `Compost` card in the Shop > Inputs shelf; a `Build organic matter`
 * suggestion before cover crops or planting; an active-amendment chip on the
 * field card.
 *
 * Analysis (Partially supported): the Crop desk's `Amendments` drawer already
 * shows active records with a duration bar, slot and uptake-cap use, and a
 * per-field product comparison with price per acre, duration and a best-for
 * phrase, and `Apply soil amendment` works with a dry-run preview; but the
 * application is whole-field only, there is no slots-after or cash-versus-
 * inventory preview, no expiry notice or `expiring` chip, no amendment-specific
 * receipt, and "compost" is split across two unrelated surfaces: a paid
 * amendment SKU and the manure windrow pile.
 *
 * Results (prompt_results/entity-readiness/inputs/compost): partially ready;
 * overall Partially functional, economics not evidenced; findings 0 critical,
 * 1 high (C-1), 2 medium (C-2, C-7), 5 low (C-3, C-4, C-5, C-6, C-8).
 */
const prompt = loadPrompt('plan-prompt/input-04-compost.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can explain what compost does, how long it lasts and what it costs.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Amendments', { exact: true }).first()).toBeVisible();
    await expect(
      office.getByText(/no field reports an amendment profile/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: C-3 - the Amendments drawer has no applied record in the opening, so effect, duration and cost are never explained together - and `Finished compost` (SKU) and the manure windrow compost are two unrelated surfaces with no bridge; the profile and catalog each carry a price authority that can drift',
    );
    await expect(office.getByText(/lasts \d+ days/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('An applied amendment appears on the field with a running duration and can be found again later.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Amendments', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: C-2 - no amendment can be applied from the guided flow in the opening, so no running duration appears on the field and nothing can be found again later; expired records are never pruned, so the six-record cap becomes permanent',
    );
    await expect(office.getByText(/Day \d+ of \d+/).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The stacking meter shows slots and the uptake cap before the player commits.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Amendments', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: the slots and uptake cap render only when a field already has amendment records, and the apply dialog has no amendment-specific deal block - before a commit there is nothing to show',
    );
    await expect(office.getByText(/slots after/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Expiry produces an actionable notice, not a silent disappearance.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Amendments', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: C-2 - no expiry notice is produced - no `expiring` chip appears 14 days out and the drawer explicitly says no lapse action is offered; expired records are never pruned',
    );
    await expect(office.getByText(/expiry notice/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The harvest report compares the treated field with its own history.', async ({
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
      'gap: C-7 - the harvest readiness card compares nothing against the field\'s own history - the season recap is farm-wide and says the causal share is not published; the efficacy bands are provisional and no committed fixed-seed compost response exists',
    );
    await expect(office.getByText(/own history/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Rejections are specific and non-destructive.', async ({ page }) => {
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

  test('No raw tool name, JSON or amendment id appears on the compost surface; amendments are compared and chosen by name and profile.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Amendments', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: C-8 - there is no amendment picker or comparison by name and profile in the opening; the product picker labels options `${name} (${id})` wherever it does list them, and the fallback schema advertises keys the handler never reads',
    );
    await expect(
      office.getByRole('combobox', { name: /Amendment/ }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Acres and cost are bounded, unit-labelled (`ac`, `$`) and defaulted to the whole field, and effect sizes are labelled estimates.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Amendments', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: C-5/C-6 - the engine prices the whole field and the tool has no acres argument, so no acres or cost control exists, and no effect size is shown with an estimate label; partial inventory is ignored in favour of a full cash charge and no acre or zone scoping exists',
    );
    await expect(
      office.getByRole('spinbutton', { name: /acres/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The preview shows acres, cost, effect rows, duration, slots after and the cap status together, and applying ends in a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Amendments', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: C-2 - no amendment preview exists, so acres, cost, effect rows, duration, slots after and cap status are never shown together, and the receipt is generic with no acres or expiry',
    );
    await expect(office.getByText(/cap status/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('An expiring amendment shows an `expiring` chip with its date before it lapses; a test names that behaviour.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Amendments', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: C-2 - no amendment is active, so no expiring chip with a date is shown before it lapses - records only carry active/expired badges, and expired records still occupy the cap',
    );
    await expect(office.getByText('expiring', { exact: true }).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('At 360 px the dialog has no horizontal overflow and axe is clean with it open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    test.fail(
      true,
      'gap: no compost application dialog exists; only the Crops desk shell can be measured',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Amendment application' }),
    ).toBeVisible({ timeout: 2_000 });
  });
});
