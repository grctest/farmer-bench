import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noOverflow360 } from '../../support/probes.ts';

/**
 * Sugar beets - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the early-spring plan board, the
 * defoliation schedule card, the frost alert, the clamp dashboard and the
 * coop delivery screen.
 *
 * Analysis (Needs core work): the long 1,550 GDD season, the beet
 * defoliator-lifter scope, root storage with clamp conditions, the
 * sugar/tare/value-factor bands and the next-season plow are all modelled,
 * but the sugar and tare numbers are never shown to the player, the co-op
 * delivery tool only accepts bushel lots while beets settle in tonnes, and the
 * clamp's quality decline is invisible until it has already cost money.
 */
const prompt = loadPrompt('plan-prompt/crops-13-sugar-beet.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student understands before planting that sugar beets are sold only through the cooperative.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The beet is priced on the board, with its tonne unit.
    const beetRow = office
      .getByRole('list', { name: 'Commodity prices' })
      .getByRole('listitem')
      .filter({ hasText: /sugar.beet/i })
      .first();
    await expect(beetRow).toBeVisible();
    await expect(beetRow).toContainText(/\/t\b/);
    test.fail(
      true,
      'gap: nothing on the beet card, in the guide or in the plant dialog says the crop is sold only through the co-op - join_coop is not a curated action and no gate sentence exists',
    );
    await expect(
      office.getByText(/only through the co-?op|one buyer/i).first(),
    ).toBeVisible();
  });

  test('Sugar and tare are visible and explained before delivery.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('list', { name: 'Commodity prices' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: sugar %, tare %, grade and value factor are computed by the engine and dropped before the dashboard - the saleable lot carries no sugar or tare and the storage lot protocol omits them',
    );
    await expect(office.getByText(/sugar .*%|tare/i).first()).toBeVisible();
  });

  test('The clamp shows holding days, frost protection and quality decline.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Storage is real: structures with capacity meters and held-day lots.
    await expect(office.getByText('Storage status')).toBeVisible();
    await expect(office.getByRole('meter').first()).toBeVisible();
    test.fail(
      true,
      'gap: clamp days, sugar falling and tare rising, and frost protection are engine multipliers only - the lot passport shows a clamp string with no sugar/tare trend and no cover choice',
    );
    await expect(
      office.getByText(/frost protection|holding days/i).first(),
    ).toBeVisible();
  });

  test('The value factor is explained on the delivery ticket.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided sale' }).click();
    const sale = page.getByRole('dialog').last();
    await expect(
      sale.getByText(/Estimate only|Pick a lot first|No saleable lots/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no delivery ticket shows the factor, its 0.75-1.2 band or how it interacts with the quoted price - the settlement uses the state factor with a 1.2 bound entirely engine-side',
    );
    await expect(sale.getByText(/value factor/i)).toBeVisible();
  });

  test('The crop-scoped lifter is enforced with a clear reason and a hire option.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'plant');
    const machine = action.getByLabel('Machine');
    await expect(machine).toBeVisible();
    test.fail(
      true,
      'gap: the machine picker lists every machine unfiltered - no beet-scoped lifter group, no reason naming the beet defoliator-lifter and no hire option',
    );
    await expect(
      action.getByText(/beet defoliator-lifter|requires a beet/i).first(),
    ).toBeVisible();
  });

  test('The next-season plow is a real obligation.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Rotation is present, but only as history and a verdict.
    await expect(office.getByText('Rotation & calendar')).toBeVisible();
    test.fail(
      true,
      'gap: the plow alert is published by the engine but no frontend card reads it, and the 15% yield haircut of a skipped plow is never named',
    );
    await expect(
      office.getByText(/next-season plow|plow obligation/i).first(),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or machine id appears on a player surface; the lifter reads by name with the crop requirement in words.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'plant');
    const machine = action.getByLabel('Machine');
    await expect(machine).toBeVisible();
    test.fail(
      true,
      'gap: machine options print the raw id beside the name (e.g. "Combine (combine_class7)") and never state the crop requirement in words',
    );
    const labels = await machine.locator('option').allTextContents();
    expect(
      labels.filter((label) => /_[a-z0-9]+/.test(label)),
      'machine options read by name, never a raw id',
    ).toEqual([]);
    await expect(
      machine.locator('option').filter({ hasText: /requires a beet/i }),
    ).toHaveCount(1);
  });

  test('Contract volume is bounded to the expected tonnes, and sugar, tare and value factor are unit-labelled; the check is marked an estimate until settled.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The tonne unit is published on the price board.
    const beetRow = office
      .getByRole('list', { name: 'Commodity prices' })
      .getByRole('listitem')
      .filter({ hasText: /sugar.beet/i })
      .first();
    await expect(beetRow).toContainText(/\/t\b/);
    test.fail(
      true,
      'gap: no co-op contract form exists, so volume is not bounded to the field\'s expected tonnes and sugar, tare and value factor are not shown at all',
    );
    await expect(
      office.getByText(/value factor|expected tonnes/i).first(),
    ).toBeVisible();
  });

  test('The delivery screen shows days in clamp, sugar and tare now and projected at the chosen slot beside the choice, and the delivery ends in a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided sale' }).click();
    const sale = page.getByRole('dialog').last();
    await expect(sale.getByText(/Pick the lot to sell/)).toBeVisible();
    test.fail(
      true,
      'gap: no co-op delivery screen exists and deliver_to_coop refuses any lot whose unit is not bu while beets settle in tonnes, so days in clamp and current/projected sugar and tare are never shown beside a slot choice',
    );
    await expect(sale.getByText(/days in clamp/i)).toBeVisible();
  });

  test('A missing sugar or tare sample reads "not published" and holds delivery with an explanation, never a zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The dashboard does follow the "not published" convention.
    await expect(office.getByText(/Not published/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no delivery screen or sample field exists, so an unmeasured sugar or tare cannot read "not published" and cannot hold delivery',
    );
    await expect(
      office.getByText(/sugar .*not published|tare .*not published/i).first(),
    ).toBeVisible();
  });

  test('The clamp dashboard and delivery ticket are axe-clean, keyboard complete, and fit 360 px with 44 px targets.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    // The storage dialog does fit a phone width today.
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: neither the clamp dashboard nor the delivery ticket exists, so there is no surface to test for keyboard completeness or 44 px targets',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('heading', { name: /clamp dashboard|delivery ticket/i }),
    ).toBeVisible();
  });

  test('A test names the behaviour: a high value factor above the coop cap renders the capped settlement, not an uncapped check.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided sale' }).click();
    const sale = page.getByRole('dialog').last();
    await expect(sale.getByText(/Pick the lot to sell/)).toBeVisible();
    test.fail(
      true,
      'gap: no ticket renders the value factor, so a factor above the co-op cap is never shown capped - the cap is a settlement bound the player cannot see',
    );
    await expect(sale.getByText(/coop cap|capped settlement/i)).toBeVisible();
  });
});
