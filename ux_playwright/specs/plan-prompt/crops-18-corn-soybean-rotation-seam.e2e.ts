import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  keyboardShortcuts,
  noOverflow360,
} from '../../support/probes.ts';

/**
 * Corn-to-soybean rotation seam - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Rotation story" card on each field, with
 * the last four crops as a timeline and a next-crop suggestion that explains
 * its bonus or penalty.
 *
 * Analysis (Partially supported): the field history timeline and a rotation
 * verdict are already player-facing with a penalty multiplier, consecutive
 * years, interval and reasons, but the continuous-corn 5/10/15 curve, the
 * soybean hand-off, the harvest nitrogen reconciliation and a two-cycle
 * comparator are not shown, and a history gap has no repair path.
 */
const prompt = loadPrompt('plan-prompt/crops-18-corn-soybean-rotation-seam.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A player can see the last four crops on a field without opening a report.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The timeline table exists for the selected field.
    await expect(office.getByText('Rotation timeline')).toBeVisible();
    await expect(
      office.getByText(/Crop history for F-001|No crop history published/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the rotation timeline renders for one field but shows no four-crop strip on the field card and no season rows with an effect carried per year',
    );
    await expect(office.getByText(/last four crops|year 4/i).first()).toBeVisible();
  });

  test('The continuous-corn penalty and its soybean release are explained in plain language before planting.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Rotation & calendar')).toBeVisible();
    test.fail(
      true,
      'gap: the 5/10/15 continuous-corn curve is applied at harvest but never shown - the chip shows only the interval/consecutive quality factor as ×0.96, and no soybean release is explained before planting',
    );
    await expect(
      office.getByText(/corn after corn|soybean after corn/i).first(),
    ).toBeVisible();
  });

  test('The legume nitrogen credit appears in the harvest summary and the ledger.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The N planner is a real lb N/ac surface, but it is advisory only.
    await expect(office.getByText('Crop inputs')).toBeVisible();
    await expect(office.getByText(/lb N\/ac/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the legume credit is banked at harvest engine-side but no harvest summary or ledger receipt line carries it - the N planner is advisory and buried in Crop inputs',
    );
    await expect(
      office.getByText(/legume.*nitrogen|soybean fixed/i).first(),
    ).toBeVisible();
  });

  test('A missing history year produces a gentle warning, not a crash or a silent skip.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Rotation timeline')).toBeVisible();
    test.fail(
      true,
      'gap: a missing year is simply absent from the table - no gap flag, no conservative assumption and no repair flow exists',
    );
    await expect(office.getByText(/history gap/i).first()).toBeVisible();
  });

  test('The same rotation can be run twice and the second cycle shows a consistent story.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    test.fail(
      true,
      'gap: no two-cycle comparator exists, so the same rotation cannot be replayed or compared',
    );
    await expect(page.getByText(/second cycle|two-cycle/i).first()).toBeVisible();
  });

  test('Keyboard-only navigation reaches the history and the planner.', async ({
    page,
  }) => {
    await startFarm(page);
    await keyboardShortcuts(page);
    test.fail(
      true,
      'gap: the global shortcuts work, but there is no next-crop planner and no keyboard-operable history row to reach',
    );
    await expect(
      page.getByRole('button', { name: /Plan next crop/i }),
    ).toBeVisible();
  });

  test('Crop, seed and machine are pickers, and the comparator selects real plans rather than typed years.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'plant');
    expect(await action.getByLabel('Crop').evaluate((e) => e.tagName)).toBe(
      'SELECT',
    );
    expect(await action.getByLabel('Machine').evaluate((e) => e.tagName)).toBe(
      'SELECT',
    );
    test.fail(
      true,
      'gap: no rotation comparator exists, so no real plans can be selected',
    );
    await expect(
      action.getByRole('button', { name: /Compare rotation/i }),
    ).toBeVisible();
  });

  test('The rotation effect is labelled expected before planting and reconciled to settled harvest numbers.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    test.fail(
      true,
      'gap: the plant confirm carries no rotation effect at all, expected or settled - the chip multiplier reads like a guarantee until harvest',
    );
    await expect(
      page.getByText(/expected rotation|rotation effect.*expected/i).first(),
    ).toBeVisible();
  });

  test('The harvest receipt itemizes removal, fixation and the soil-pool change with units (lb N/ac).', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/lb N\/ac/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no harvest receipt itemizes nitrogen removal, fixation or the soil-pool change - the timeline itself says per-year penalty dollars and the legume N ledger are not published',
    );
    await expect(office.getByText(/soil pool|removed .* lb N/i).first()).toBeVisible();
  });

  test('The history timeline at 360 px has no horizontal overflow and no serious or critical axe violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Rotation timeline')).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });

  test('A history gap is announced in words and never rendered as a zero row.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    test.fail(
      true,
      'gap: the timeline has no gap row and no words explaining a missing year - it renders no rows at all',
    );
    await expect(page.getByText(/history gap/i).first()).toBeVisible();
  });
});
