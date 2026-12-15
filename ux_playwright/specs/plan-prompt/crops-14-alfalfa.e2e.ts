import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  escapeClosesAndFocusReturns,
  keyboardShortcuts,
  noOverflow360,
} from '../../support/probes.ts';

/**
 * Alfalfa (perennial forage) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an "Alfalfa stand" field card with a
 * four-cut calendar strip, a Hay Barn card under holdings, and a step-by-step
 * Cut -> Cure -> Bale -> Store sequence for the first season.
 *
 * Analysis (Partially supported): the mow/rake/bale verbs, the curing-window
 * projection and the moisture band already exist and the Equipment desk draws
 * a real windrow card, but the alfalfa stand itself is invisible - no four-cut
 * strip, no stand-age potential, no hay barn, no wet-bale confirmation and no
 * grade ticket.
 */
const prompt = loadPrompt('plan-prompt/crops-14-alfalfa.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can cut, bale, store and sell a hay lot without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const bale = await openAction(page, 'bale-forage');
    await expect(bale.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(bale.getByLabel('Target')).toBeVisible();
    test.fail(
      true,
      'gap: no hay lot can be cut, baled, stored or sold from the starting farm - the bale dialog has no lot or sale step and no windrow is ever created',
    );
    await expect(page.getByText(/store hay|hay barn/i).first()).toBeVisible();
  });

  test('The cut planner shows a cure forecast and a cut-now-versus-wait comparison before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Forage planner')).toBeVisible();
    await expect(office.getByText(/Cut window (open|closed)/)).toBeVisible();
    await expect(
      office.getByText('No windrows curing. Mow alfalfa or a cover mix to start one.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: only a three-day dry check and a cut-window sentence are shown - there is no five-day cure forecast and no cut-now-versus-wait comparison of tonnes, grade risk and the next cut',
    );
    await expect(
      office.getByText(/five-day|cut today|wait two days/i).first(),
    ).toBeVisible();
  });

  test('Wet baling shows the combustion risk and requires an explicit confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const bale = await openAction(page, 'bale-forage');
    await expect(bale.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the bale dialog shows no moisture reading and no combustion-risk confirmation; 18-22% bales silently carry a combustion draw and above 22% are refused with a bare code',
    );
    await expect(
      bale.getByText(/spontaneous combustion|moisture/i).first(),
    ).toBeVisible();
  });

  test('Every cut produces a visible windrow and lot plus a journal/inbox entry that can be inspected.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Forage lots')).toBeVisible();
    await expect(office.getByText('No baled forage on hand.')).toBeVisible();
    test.fail(
      true,
      'gap: the forage planner only has an empty state - no cut can produce a windrow or a lot from the starting farm, so there is no journal/inbox entry to inspect',
    );
    await expect(office.getByText(/curing \d+%/).first()).toBeVisible();
  });

  test("Stand age and its effect on next season's cuts are visible on the field card.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field conditions')).toBeVisible();
    test.fail(
      true,
      'gap: stand age, its productivity factor, expected cuts and cut index are computed but no protocol key or component reads them; the card also calls alfalfa "Annual"',
    );
    await expect(
      office.getByText(/Year \d of \d|stand age/i).first(),
    ).toBeVisible();
  });

  test('Grade discounts appear on the sale ticket, not only in the ledger.', async ({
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
      'gap: the hay grade is stamped at bale time and dropped at the projection boundary (ForageLotView) - a No.1 and a Sample lot look alike, and no ticket shows a moisture or grade discount',
    );
    await expect(
      office.getByText(/moisture discount|grade discount/i).first(),
    ).toBeVisible();
    await expect(
      office.getByText(/hay sale ticket|forage ticket/i).first(),
    ).toBeVisible();
  });

  test('The rotation bonus is previewed when planning the following crop.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Rotation timeline')).toBeVisible();
    test.fail(
      true,
      'gap: the rotation hint says only "legume N credit possible" and the +2% predecessor-legume quality credit is engine-only - no keep-or-rotate preview exists',
    );
    await expect(
      office.getByText(/rotation .*bonus|legume bonus/i).first(),
    ).toBeVisible();
  });

  test('The full loop is completable with a keyboard only.', async ({ page }) => {
    await startFarm(page);
    await keyboardShortcuts(page);
    test.fail(
      true,
      'gap: the global shortcuts work, but the hay loop is not keyboard-complete: no cut planner or windrow step is reachable and no draft is kept across dialogs',
    );
    await expect(page.getByRole('button', { name: /Cut forage/ })).toBeVisible();
  });

  test('Field, cutter, crew and baler are pickers; no player surface accepts a typed field or machine id.', async ({
    page,
  }) => {
    await startFarm(page);
    const bale = await openAction(page, 'bale-forage');
    expect(await bale.getByLabel('Target').evaluate((e) => e.tagName)).toBe(
      'SELECT',
    );
    expect(await bale.getByLabel('Machine').evaluate((e) => e.tagName)).toBe(
      'SELECT',
    );
    await expect(
      bale.getByRole('textbox', { name: /field id|machine id/i }),
    ).toHaveCount(0);
  });

  test('Bale moisture is bounded (8-30%), unit-labelled (%), and the sell quantity is bounded by the stored lot.', async ({
    page,
  }) => {
    await startFarm(page);
    const bale = await openAction(page, 'bale-forage');
    await expect(bale.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the bale dialog has no moisture input at all, so it is neither bounded nor unit-labelled, and there is no stored hay lot to bound a sell quantity',
    );
    await expect(bale.getByRole('spinbutton', { name: /moisture/i })).toBeVisible();
  });

  test("The cut planner's tonne figure is labelled an estimate and the receipt shows the settled tonnes, grade and price.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Forage planner')).toBeVisible();
    test.fail(
      true,
      'gap: there is no tonne figure on the planner and no receipt with settled tonnes, grade and price - only the windrow moisture and quality gauges, when a windrow exists',
    );
    await expect(office.getByText(/settled tonnes/i).first()).toBeVisible();
  });

  test('The cut planner and hay barn at 360 px have no horizontal overflow and no serious or critical axe violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: no cut planner or hay barn exists to test; the forage planner is a flat section with no barn table or capacity bar',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('heading', { name: /cut planner|hay barn/i }),
    ).toBeVisible();
    await axeClean(page, { dialog: true });
  });

  test('Escape closes every hay dialog and returns focus to the windrow or field card with the draft intact.', async ({
    page,
  }) => {
    await startFarm(page);
    await escapeClosesAndFocusReturns(page, { actionId: 'bale-forage' });
  });
});
