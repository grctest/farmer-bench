import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds, unitsOnNumbers } from '../../support/probes.ts';

/**
 * Storm tile blowout farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Drainage card on the field, the storm
 * alert, the blowout event card, the repair dialog, the waterway card and the
 * season summary. The blowout card and the repair dialog carry the depth.
 *
 * Analysis (Partially supported): Partially supported - the Water desk's
 * Drainage card publishes per-field effective capacity, tile condition, a
 * blowout badge, outlet state and retention from the engine, and `repair_tile`
 * exists as a tool, but there is no storm alert, no blowout card with capacity
 * before/after, no repair preview or receipt, and no waterway sediment line on
 * the dashboard.
 */
const prompt = loadPrompt('environmental-prompts/49-storm-tile-blowout-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Drainage capacity is shown before and after a blowout.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Drainage', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: only the current effective capacity is read - the blowout is a table badge with no capacity before/after, wet area or causing storm (water-desk.tsx:1833,1846-1850)',
    );
    await expect(office.getByText(/capacity .*before.*after/i)).toBeVisible();
  });

  test('Storm blowout risk is shown as a labeled estimate, not a certainty.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Water desk')).toBeVisible();
    test.fail(
      true,
      'gap: the blowout probability is engine-computed but never surfaced - there is no storm alert, no per-field risk band and no estimate label (weather-strip.tsx:96-159)',
    );
    await expect(office.getByText(/blowout risk/i)).toBeVisible();
    await expect(office.getByText(/estimate/i).first()).toBeVisible();
  });

  test('A repair previews cost, downtime and capacity restored, and posts once.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Water desk')).toBeVisible();
    test.fail(
      true,
      'gap: `repair_tile` is not in the action catalog, so Guided Farm never offers the chore, and the generic form has no quote, downtime or capacity-restored preview (infrastructure.ts:1047-1110)',
    );
    await expect(office.getByText(/downtime/i)).toBeVisible();
    await expect(office.getByText(/capacity restored/i)).toBeVisible();
  });

  test('The waterway sediment line stays visible after a tile repair.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Drainage', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the Drainage table has no waterway column even though the engine publishes waterwayConditionPct and degrades it on a blowout - a repaired field reads as healed (infrastructure.ts:1011-1013; tile-drainage.ts:584)',
    );
    await expect(office.getByText(/waterway/i).first()).toBeVisible();
    await expect(office.getByText(/sediment/i)).toBeVisible();
  });

  test('A nightly blowout appears in the morning journal with its cause.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Water desk')).toBeVisible();
    test.fail(
      true,
      'gap: the morning alert names the field but not the storm, the capacity delta or the wet area, and there is no grouped night log (observe-alerts.ts:1242-1248)',
    );
    await expect(office.getByText(/night log|morning (card|journal)/i)).toBeVisible();
    await expect(office.getByText(/blowout.*storm|storm.*blowout/i)).toBeVisible();
  });

  test('No raw field id, tool name or JSON appears in the blowout card or repair dialog; fields are named with acres and capacity.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Drainage', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no blowout card or repair dialog exists, and the Drainage table prints the raw field record id in a mono cell instead of a field named with acres and capacity (water-desk.tsx:1844-1850)',
    );
    await noEngineIds(page);
    await expect(office.getByText(/acres.*capacity|capacity.*acres/i)).toBeVisible();
    await expect(office.getByText(/repair dialog/i)).toBeVisible();
  });

  test("The repair dialog shows capacity now and restored, the quote's estimate status, downtime and the next rain before Queue.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Water desk')).toBeVisible();
    test.fail(
      true,
      'gap: there is no repair dialog with capacity now/restored, a quote tagged estimate, downtime, next rain and a Queue verb',
    );
    await expect(office.getByText(/capacity now/i)).toBeVisible();
    await expect(office.getByText(/next rain/i)).toBeVisible();
    await expect(office.getByRole('button', { name: /queue repair/i })).toBeVisible();
  });

  test('Every number on the drainage card carries a unit (mm/day, days, currency) and an unavailable state instead of a guess.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Drainage', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the table prints mm/day where the engine publishes a capacity and "Not published" otherwise, but there is no "Capacity unavailable" state with a reason and no currency on the repair cost (water-desk.tsx:1852-1856,1868-1871)',
    );
    await unitsOnNumbers(page);
    await expect(office.getByText(/mm\/day/).first()).toBeVisible();
    await expect(office.getByText(/Capacity unavailable/i)).toBeVisible();
  });

  test('The repair ends in an in-dialog receipt that reconciles the quote, and the same repair cannot be queued twice.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Water desk')).toBeVisible();
    test.fail(
      true,
      'gap: no repair can be queued at all, so there is no receipt to reconcile an estimate against a settled quote and no guard against a second charge',
    );
    await expect(office.getByText(/Do another field/i)).toBeVisible();
    await expect(office.getByText(/settled quote/i)).toBeVisible();
  });

  test('A test names the saturated-repair block and asserts its visible reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Water desk')).toBeVisible();
    test.fail(
      true,
      'gap: the saturated-repair block ("soil saturated - next dry window day 12") does not exist on the drainage surface',
    );
    await expect(office.getByText(/soil saturated/i)).toBeVisible();
    await expect(office.getByText(/next dry window/i)).toBeVisible();
  });
});
