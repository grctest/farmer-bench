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
 * Biologicals - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a `Treat seed` step in the planting wizard; a
 * `Biologicals` row in the field Amendments section; a `Root boost active` chip
 * on the crop card; a `Plan reapplication` suggestion when the duration is
 * running out.
 *
 * Analysis (Partially supported): the engine already prices both biologicals,
 * tracks their 60/120-day windows, caps their stacking and raises a 30-day
 * expiry alert, and the Amendments drawer lists them with duration bars, but
 * the seed-treatment purchase path is an unexposed engine seam, there is no
 * `Treat seed` planting step, no product-purpose cards and no reapplication
 * flow, so the "quiet edge at planting" never reaches the player.
 */
const prompt = loadPrompt('plan-prompt/input-06-biologicals.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can explain the difference between the seed treatment and the inoculant.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Amendments', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: the drawer prints numbers only (uptake, water, N, lasts, $/ac) - nothing separates the 60-day early-season seed treatment from the 120-day root partner by timing or purpose',
    );
    await expect(office.getByText(/inoculant/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The stacking meter shows slots and the uptake cap before applying.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Amendments', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: slots and the uptake cap render only from existing amendment records, and the apply dialog shows no slots-after or uptake-after - nothing is shown before applying',
    );
    await expect(office.getByText(/slots after/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Active boosts are visible on the field and expire with a notice.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Amendments', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: the field chip aggregates every amendment into `Amended N active` and the expiry alert is a plain Journal row - no per-product boost chip and no Expired state exist',
    );
    await expect(office.getByText(/boost/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Reapplication is one action from the expiry suggestion.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Amendments', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: the suggestion engine has no amendment or expiry rule, so no expiry suggestion and no one-action reapplication exist',
    );
    await expect(
      office.getByRole('button', { name: /Reapply|Renew/ }).first(),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Cash and inventory move exactly once.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Crop inputs', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no biological application receipt reconciles one inventory move to one cash posting',
    );
    await expect(office.getByText(/posted once/)).toBeVisible({ timeout: 2_000 });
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

  test('No raw tool name, JSON or product id appears on the biologicals surface; products are chosen by name with price, duration and purpose.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Amendments', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no biologicals product list or picker with price, duration and purpose exists, and the picker that does labels options `${name} (${id})`',
    );
    await expect(
      office.getByRole('combobox', { name: /Product/ }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Quantity is bounded, unit-labelled and defaulted, and the uptake factor is labelled an estimate, not a yield promise.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Amendments', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no quantity control and no uptake estimate label are shown - the drawer prints `uptake 1.08 of 1.2` as a bare ratio',
    );
    await expect(
      office.getByRole('spinbutton', { name: /quantity/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The preview shows cost, duration, uptake now and after, slots after and planting-date fit together, and applying ends in a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Amendments', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no biologicals preview exists, so cost, duration, uptake now/after, slots after and planting-date fit are never shown together - the review lists changed sections only',
    );
    await expect(
      office.getByText(/planting-date fit|planting date fit/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The seed-treatment step states it is irreversible and the price appears in the order summary before submission; a test names that.', async ({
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
      'gap: the seed-treatment loop is engine-only - nothing can buy or set a treated seed lot, and the planting wizard has no Treat seed step with an irreversible notice or a price in the summary',
    );
    await expect(office.getByText(/irreversible/i)).toBeVisible({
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
      'gap: no biologicals application dialog exists; only the Crops desk shell can be measured',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Biologicals application' }),
    ).toBeVisible({ timeout: 2_000 });
  });
});
