import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Flower-zone specialist farmer (per-zone cuts and lot integrity) - gameplay
 * UX prompt
 *
 * Where it appears (Guided Farm): a Zones desk (or a zones view on the field)
 * with a **Zone map** of the field split into polygons, a **Zone table** (id,
 * acres, stand, cut count, grade, lot ids), a **Cut board** per zone, and a
 * **Rollup strip** that reconciles zones to the field. Suggestion cards,
 * journal and inbox.
 */
const prompt = loadPrompt('scenario-prompts/96-flower-zone-specialist-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("The zone count stays within the engine's minimum and maximum, and zone acres reconcile to the field.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field desk').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no zone setup with an engine minimum and maximum and no reconcile of zone acres against the field total; the zone board only lists published rows',
    );
    await expect(office.getByText(/remaining acres/i).first()).toBeVisible(
      { timeout: 1_000 },
    );
  });

  test('Each zone cut produces a positive integer count, a unique lot id and a cut number.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field desk').first()).toBeVisible();
    test.fail(
      true,
      'gap: no per-zone cut action exists, so no zone cut count, lot id or cut number is produced',
    );
    await expect(office.getByText(/cut number/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('Every lot shows its zone id and cut number on its passport.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field desk').first()).toBeVisible();
    test.fail(
      true,
      'gap: no lot passport exists that pairs a zone id with a cut number',
    );
    await expect(office.getByText(/lot passport/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('No flower lot can be converted to or sold as a grain lot, and a bushel fallback is refused.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Market records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no flower lot exists in the Guided Farm, so a grain-gate conversion or a bushel fallback cannot be attempted and refused',
    );
    await expect(office.getByText(/bushel fallback/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('The rollup strip reconciles zones to the field and shows any difference explicitly.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field desk').first()).toBeVisible();
    test.fail(
      true,
      'gap: no rollup strip reconciles the sum of zones to the field; the zone board shows per-zone rows with no total row',
    );
    await expect(
      office.getByRole('heading', { name: /Rollup strip/i }),
    ).toBeVisible({ timeout: 1_000 });
  });

  test('A second cut is available in every zone, with parity or a stated zone-specific cause.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field desk').first()).toBeVisible();
    test.fail(
      true,
      'gap: no repeat-cut flow and no parity column exist; the zone board has no cut count at all',
    );
    await expect(office.getByText(/parity/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('Zone alerts name the zone and an action.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field desk').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no per-zone alert list with the zone named and an action beside it',
    );
    await expect(office.getByText(/zone alert/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('Each stage (orientation, setup, planting, cut counts, units, lots, parity) has a player-facing surface with an enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field desk').first()).toBeVisible();
    test.fail(
      true,
      'gap: only a read-only zone board exists - there is no zone setup, per-zone planting, cut board or parity surface with an enabling action',
    );
    await expect(
      office.getByRole('heading', { name: /Cut board/i }),
    ).toBeVisible({ timeout: 1_000 });
  });

  test('No raw tool name, JSON or id appears on the Zone table or Cut board; zones and lots are picked from named rows.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field desk').first()).toBeVisible();
    test.fail(
      true,
      'gap: the zone board prints raw field and zone ids in monospace and offers no picker; there is no cut board',
    );
    await expect(office.getByText(/named rows/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('A zone cut is a positive integer, mints a unique lot id carrying the zone and cut number, and its receipt shows the rollup after.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field desk').first()).toBeVisible();
    test.fail(
      true,
      'gap: no zone cut can be made and no receipt exists, so the minted lot id and the rollup after cannot be shown',
    );
    await expect(office.getByText(/rollup after/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('The rollup shows a difference as a signed number with a unit, or says "not yet reconciled" - never a silent zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field desk').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no rollup difference chip at all, so neither a signed number with a unit nor "not yet reconciled" is ever shown',
    );
    await expect(office.getByText(/not yet reconciled/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('The desk is keyboard-complete with Escape and focus return, axe-clean (no serious/critical), and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field desk').first()).toBeVisible();
    await page.keyboard.press('Escape');
    test.fail(
      true,
      'gap: the Farm office stays open on Escape (only its Close button closes it), and the cut dialog this criterion names does not exist',
    );
    await expect(office).toBeHidden({ timeout: 1_000 });
  });

  test('A test names the lot-integrity rule: a zone flower lot cannot be sold through the grain gate and a duplicate lot id is rejected.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field desk').first()).toBeVisible();
    test.fail(
      true,
      'gap: no zone flower lot exists, so it cannot be offered to the grain gate, and no duplicate lot id can be attempted',
    );
    await expect(office.getByText(/duplicate lot id/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });
});
