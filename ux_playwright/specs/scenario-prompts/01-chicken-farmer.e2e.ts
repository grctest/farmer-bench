import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  escapeClosesAndFocusReturns,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Chicken farmer (layers / broilers) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Poultry card on the farmstead map; a Flock
 * screen with Home, Feed, Health, Eggs, Lifecycle, Sell and History tabs;
 * suggestion cards; journal lines and inbox results; the daily chore list.
 */
const prompt = loadPrompt('scenario-prompts/01-chicken-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('No raw tool name, JSON or id appears on the flock surface; housing, treatment and buyer are pickers labelled with hen counts, product names and outlet names.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Animals desk still prints tool names (husbandry_task, register_species_detail) and raw care codes (feed_reserve_empty)',
    );
    await startFarm(page);
    await openOffice(page, 'Animals');
    await plainLanguage(page);
  });

  test('With the Sell dialog open: axe has no serious or critical violations, the dialog is keyboard-complete with focus returned on close, and 360 px has no horizontal overflow.', async ({
    page,
  }) => {
    await startFarm(page);
    await escapeClosesAndFocusReturns(page);
    await page
      .locator('button[data-game-action]:not([disabled])')
      .first()
      .click();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });

  test('Treatment withdrawal blocks Sell and states the days remaining.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/withdrawal/i)).toBeVisible();
    await expect(office.getByText(/blocks this sale/i)).toBeVisible();
    // The board currently prints "1 day(s) remaining"; accept it, but the
    // final criterion is that the days are stated, not how they are pluralized.
    await expect(office.getByText(/day(\(s\))?s? remaining/i)).toBeVisible();
  });

  test('Range premium and the confinement alternative are shown before housing is chosen.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: no housing-choice surface compares coop versus coop + range, so no egg-premium delta is shown before housing',
    );
    await expect(office.getByText(/range premium|premium/i)).toBeVisible();
    await expect(office.getByText(/confinement|confined/i)).toBeVisible();
  });

  test('Stale bedding is visible with days elapsed and an enabling action before health falls.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Bedding is one of the published welfare parts on the herd board.
    await expect(office.getByText(/bedding/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: bedding shows a score but not its age in days, and there is no refresh-bedding action on the desk',
    );
    await expect(office.getByText(/\d+\s*days?/i).first()).toBeVisible();
    await expect(
      office.getByRole('button', { name: /refresh bedding|change bedding/i }),
    ).toBeVisible();
  });

  test('A heat warning appears before mortality rises, with an action the player can take.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: no heat-stress card exists on the HUD, flock page or journal, and mortality appears only after the day settles',
    );
    await expect(page.getByText(/heat/i).first()).toBeVisible();
    await expect(
      page.getByRole('button', { name: /water|shade|ventilat/i }).first(),
    ).toBeVisible();
  });

  test('The lifecycle timeline shows current stage, next stage and days remaining.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: the herd page has no lifecycle timeline; age is a number with no stage, next stage or countdown',
    );
    await expect(
      office.getByText(/incubat|pullet|laying|molt|spent/i).first(),
    ).toBeVisible();
  });

  test('Manure is visible in holdings and can be applied or sold.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The herd page already offers the application verb.
    await expect(
      office.getByRole('button', { name: /apply manure/i }).first(),
    ).toBeVisible();
    await openOffice(page, 'Storage');
    const storage = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: the Storage desk lists no manure lot, so the stock the verb applies is not visible in holdings',
    );
    await expect(storage.getByText(/manure/i).first()).toBeVisible();
  });

  test("Eggs show today's settled count separately from tomorrow's estimate.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: production is one unit count with no settled-versus-estimate split for eggs today and tomorrow',
    );
    await expect(office.getByText(/settled/i).first()).toBeVisible();
    await expect(office.getByText(/estimate|forecast/i).first()).toBeVisible();
  });

  test('Every numeric input (head count, egg count, kg feed, treatment days) is bounded, unit-labelled and defaulted where safe; an out-of-range entry is explained inline before Review.', async ({
    page,
  }) => {
    await startFarm(page);
    await page
      .locator('button[data-game-action]:not([disabled])')
      .first()
      .click();
    const action = page.getByRole('dialog');
    const fields = action.locator('input, select, textarea');
    const count = await fields.count();
    expect(count, 'the dialog has form fields').toBeGreaterThan(0);
    for (let index = 0; index < count; index += 1) {
      const field = fields.nth(index);
      const label =
        (await field.getAttribute('aria-label')) ??
        (await field.evaluate(
          (element) =>
            element.closest('label')?.textContent ??
            document
              .getElementById(element.getAttribute('id') ?? '')
              ?.textContent ??
            '',
        ));
      expect(
        (label ?? '').trim().length,
        `field ${index} is labelled`,
      ).toBeGreaterThan(0);
    }
    test.fail(
      true,
      'gap: no inline out-of-range explanation is guaranteed before Review; the dialog relies on the review step to surface issues',
    );
    const number = action.locator('input[type="number"]').first();
    await number.fill('999999999');
    await expect(
      action.getByText(/must be|at most|between|too (high|large|many)/i).first(),
    ).toBeVisible();
  });

  test('The Sell dialog shows the deal - dozens, grade, premium, price, fees and cash after - before the confirm button, and ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/sale blocked/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no Sell dialog with a deal block (dozens, grade, premium, price, fees, cash after); the desk only reports the block',
    );
    for (const line of [/dozens/i, /grade/i, /premium/i, /fees?/i, /cash/i]) {
      await expect(office.getByText(line).first()).toBeVisible();
    }
  });

  test('A test names the withdrawal block: a sale under an active treatment is refused with days remaining and the treating product.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/withdrawal/i).first()).toBeVisible();
    await expect(office.getByText(/remaining/i).first()).toBeVisible();
    await expect(office.getByText(/copper/i).first()).toBeVisible();
  });
});
