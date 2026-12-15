import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Culvert - gameplay UX prompt
 *
 * Where it appears (Guided Farm): `Buildings & works` card, `Drainage and
 * crossings` group. A `Culvert C-1` row with `Inspect in N days`, condition and
 * a `Lane` service chip. A blocked lane or field shows a pinned banner. Storm
 * warnings offer `Protect assets` here.
 *
 * Analysis (Partially supported): the engine registers culverts as a 120-day
 * infrastructure asset with a condition-derived service factor for both field
 * access and drainage, capped and de-duplicated storm/flood damage, a priced
 * flood-protection action and one NAV authority, and the Water & Energy desk
 * shows a culvert row and a blocked banner, but the crossing is mislabelled as
 * a ditch in the watch list, has no lane chip, no flood-exposure chip, no
 * protection action or receipt, and no AI watchlist.
 */
const prompt = loadPrompt('plan-prompt/infra-02-culvert.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can explain what a culvert does and why the 120-day inspection matters.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Drainage', { exact: true }).first(),
    ).toBeVisible();
    await expect(
      office.getByText('Infrastructure watch', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Drainage card describes per-field engine facts and the watch row prints a due day, but nothing explains what a culvert carries or why the 120-day inspection clock matters',
    );
    await expect(office.getByText(/120-day inspection/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The card shows both lane and drainage effects.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Drainage', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the watch kind table maps culvert to ditch, so its chips read Field access and Drainage and never Lane - the drainage table shows per-field water figures but no culvert card with a Lane chip',
    );
    await expect(office.getByText(/Lane\b.*(service|access)/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Flood protection is a real, priced choice shown before the storm.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Flood watch', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: Flood watch reports rain and protected counts, but offers no priced protection choice - protect_flood_assets is buried in the tool index ($250 sandbagging, free inside a flood window)',
    );
    await expect(
      office.getByRole('button', { name: /Protect .*\$[\d,]+/ }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Damage is capped and explained, and NAV moves once.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('NAV breakdown', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the NAV breakdown lists asset values but no storm-damage line with an applied cap or a one-time NAV delta - infrastructure NAV is priced inside scoring, not shown',
    );
    await expect(office.getByText(/damage cap/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Repair reopens the lane and restores service.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Water service', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no culvert is present to fail or repair, and no line states that a repaired crossing reopened its lane or restored drainage - repair is a direct cash button',
    );
    await expect(
      office.getByText(/lane (re)?opened|reopens the lane/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A failed asset never silently blocks work.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Infrastructure watch', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the watch list publishes service state, but no pinned banner names the blocked lane and field when a crossing fails, and no culvert is present to fail',
    );
    await expect(
      office.getByRole('alert').filter({ hasText: /blocked/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The storm card lists exposed assets, the protection price and the damage cap before the event.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Flood watch', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no storm card lists exposed assets, the protection price and the damage cap before the event; Flood watch only counts protected machines and structures',
    );
    await expect(office.getByText(/exposed assets/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Inspection and repair show cost, days and condition after before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Infrastructure watch', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no inspection or repair sheet exists for a culvert, so cost, days and condition after are never shown before a confirm',
    );
    await expect(office.getByText(/condition after/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A missing cap, price or condition reads `Not published`, never zero or unlimited.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Flood watch', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: Flood watch shows a protected count but never names a damage cap or protection price at all, so a missing value cannot read Not published and the cap is never labelled',
    );
    await expect(
      office.getByText(/cap.*Not published|Not published.*cap/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Protected and unprotected damage both produce one receipt with the cap applied.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Flood watch', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no storm-damage receipt exists, protected or unprotected, and no cap is applied to one - the per-event stamp is engine-side only',
    );
    await expect(
      office.getByText(/Protected - damage reduced/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A test names the behaviour: protection recorded before a storm reduces the damage and the NAV moves once.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Infrastructure watch', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no protect action is offered on the crossing card and no storm receipt compares protected against unprotected damage',
    );
    await expect(office.getByText(/protection recorded/i)).toBeVisible({
      timeout: 2_000,
    });
  });
});
