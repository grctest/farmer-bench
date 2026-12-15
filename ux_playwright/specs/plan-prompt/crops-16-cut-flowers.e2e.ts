import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, keyboardShortcuts, noOverflow360 } from '../../support/probes.ts';

/**
 * Cut flowers (repeat-cut bouquet flowers) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Cut flowers" field card with a four-cut
 * counter and bloom meter, a Cooler card under holdings, and a Florist Orders
 * inbox.
 *
 * Analysis (Partially supported): the Florist bench is a genuine flower
 * enterprise surface with a grade mix, vase life, cooler temperatures, a sale
 * gate and packing-line estimates, and the stand card counts cuts and GDD, but
 * there is no bloom meter, no four-cut plan, no player grading, and the
 * cooler-hold verb is not reachable from any curated flower action.
 */
const prompt = loadPrompt('plan-prompt/crops-16-cut-flowers.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can cut, grade, cool and sell bunches without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The flower crop is in the guide, but with no flower details.
    const guideEntry = office
      .locator('li')
      .filter({ hasText: 'Cut flowers' })
      .filter({ hasText: 'Maturity' })
      .first();
    await expect(guideEntry).toBeVisible();
    test.fail(
      true,
      'gap: no bunch lot, grade, cooler or bunch sale path exists for cut flowers - the crop is only a catalog entry and the Florist bench never appears without a flower lot',
    );
    await expect(office.getByText(/bunch lot|cooler/i).first()).toBeVisible();
  });

  test('Cooler capacity is checked before a cut is confirmed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    test.fail(
      true,
      'gap: cooler space is checked only inside hold_flowers after the cut, and hold_flowers is not reachable from any curated action - so a cut can never be blocked by a full cooler',
    );
    await expect(
      page.getByText(/cooler (capacity|space)|free space or cull/i).first(),
    ).toBeVisible();
  });

  test('Every bunch lot shows grade, cooler history and price before sale.', async ({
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
      'gap: no bunch lot exists, so grade, cooler history and price are never shown together before a sale',
    );
    await expect(sale.getByText(/grade mix|cooler history/i).first()).toBeVisible();
  });

  test('The four-cut counter and regrowth are visible after each cut.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field conditions')).toBeVisible();
    test.fail(
      true,
      'gap: the stand card shows "2 of 4 this year" and GDD to the next cut only for a planted flower crop, and its bloom stage reads "Not published" - no cut dots, next-window date or regrowth state exist',
    );
    await expect(page.getByText(/cut [1-4] of 4/i).first()).toBeVisible();
  });

  test('Cull handling is clear and never pays cash.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    test.fail(
      true,
      'gap: there is no cull handling or discard action on a player surface, and no explanation that culls earn nothing - the cull tray is only inside the hidden Florist bench',
    );
    await expect(
      page.getByText(/discard culls|cull .* no cash|worthless/i).first(),
    ).toBeVisible();
  });

  test('Warm-cooler losses are attributed and recoverable.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: warm-cooler loss is not attributed in a nightly report - it shows up indirectly as lower vase life and a blocked sale gate, with no salvage sale offered',
    );
    await expect(page.getByText(/warm cooler|freshness penalty/i).first()).toBeVisible();
  });

  test('The flow works keyboard-only with reduced motion.', async ({ page }) => {
    await startFarm(page);
    await keyboardShortcuts(page);
    test.fail(
      true,
      'gap: the global shortcuts work, but the cut-grade-cool-sell flow has no keyboard path and no reduced-motion handling because the flow does not exist',
    );
    await expect(page.getByRole('button', { name: /Cut blooms/ })).toBeVisible();
  });

  test('Zone, cooler slot and buyer are pickers; no typed ids appear on the cut or sale surface.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    test.fail(
      true,
      'gap: there is no cut or sale surface, so zone, cooler slot and buyer are neither pickers nor typed fields',
    );
    await expect(page.getByLabel(/Zone/)).toBeVisible();
  });

  test('The bunch count is derived and read-only, and the sale quantity is bounded by the graded lot.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    test.fail(
      true,
      'gap: no bunch count is derived anywhere and there is no graded lot to bound a sale quantity',
    );
    await expect(page.getByText(/\d+ bunches/i).first()).toBeVisible();
  });

  test('The cut review shows the cooler reservation and grade range before commitment, and the cut ends in a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Harvest readiness')).toBeVisible();
    test.fail(
      true,
      'gap: there is no cut review, no cooler reservation, no grade range and no cut receipt - the harvest form is generic',
    );
    await expect(
      page.getByText(/grade range|cooler reservation/i).first(),
    ).toBeVisible();
  });

  test('The cooler and grade inspector at 360 px have no horizontal overflow and no serious or critical axe violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: neither the cooler nor the grade inspector exists, so there is no flower surface to test for 360 px fit or axe',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('heading', { name: /cooler|grade inspector/i }),
    ).toBeVisible();
    await axeClean(page, { dialog: true });
  });

  test('Every grade badge carries letter, word and shape, never color alone.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    test.fail(
      true,
      'gap: the grade ladder and its badges live only in the Florist bench, which is hidden until a flower lot exists - no grade badge is rendered for a fresh flower crop',
    );
    await expect(page.getByText(/A - premium|A, premium/i).first()).toBeVisible();
  });
});
