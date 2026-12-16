import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Bloom-calendar farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Apiary desk Bloom calendar card, the
 * field card bloom stage chip, the mowing confirm dialog and the hive
 * placement map. a Journal alert when a window opens or closes, and a
 * suggestion card when a hive sits beside a blooming field.
 *
 * Analysis (Partially supported): the Apiary desk's Bloom tab already renders
 * the engine bloom windows, a mown-forage blackout alert, per-field nectar rows
 * and hive placement status, but windows are anonymous bars with no source name
 * or nectar-per-day, there is no year band with a today marker, no placement
 * bonus preview or map, no mow dialog that states the blackout and affected
 * hives before confirm, and no season recap of windows used or missed.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/bloom-calendar-farmer):
 * verdict PARTIAL; findings 1 high, 4 medium, 2 low.
 */
const prompt = loadPrompt('environmental-prompts/33-bloom-calendar-farmer.md');

/** The Apiary desk region inside the Farm office, optionally on one tab. */
async function openApiary(page: Page, tab?: string): Promise<Locator> {
  await openOffice(page, 'Apiary');
  const apiary = page
    .getByRole('dialog', { name: 'Farm office' })
    .getByRole('region', { name: 'Apiary desk' });
  await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
  if (tab !== undefined) {
    await apiary.getByRole('tab', { name: tab, exact: true }).click();
  }
  return apiary;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("The bloom calendar shows each source's window start/end and today.", async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page, 'Bloom');
    // The report's Evidence: the Bloom tab renders the engine windows and
    // their DateWindow bars; the field nectar list is the other bloom surface.
    await expect(apiary.getByText('Bloom calendar')).toBeVisible();
    await expect(apiary.getByText('Field nectar')).toBeVisible();
    await expect(apiary.getByText('Hive placement')).toBeVisible();
    test.fail(
      true,
      'gap: the calendar is a stack of anonymous `Bloom window N` bars with no source name, no year band and no today marker; F33-01 (High) converts the windows on flat Jan-based 30-day months against the March-start run calendar, so every published window is about 59 days late',
    );
    await expect(apiary.getByText(/today \d+/).first()).toBeVisible();
  });

  test('Placing a hive beside an anthesis crop previews and then applies a bloom bonus.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page, 'Siting');
    await expect(
      apiary.getByText(/No hives to site yet\. Place a hive near water and away from spray routes\./),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no hive placement form and no bloom bonus preview; the Siting tab only lists a placed hive with its hazard factors, F33-04 ignores the bloom bonus for unseamed colonies, and F33-05 omits cut_flowers, sunflower_flowers and soybean from BLOOM_CROPS',
    );
    await expect(apiary.getByText(/bloom bonus/i)).toBeVisible();
  });

  test('Mowing a blooming field warns with the blackout duration and affected hives before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page, 'Bloom');
    await expect(apiary.getByText('Field nectar')).toBeVisible();
    test.fail(
      true,
      'gap: no mowing confirm dialog exists; the Bloom tab can only show a cut blackout after it is already applied, with no affected-hive list before confirm, and F33-03 stamps the blackout only from forage/pasture cuts - mowing a blooming cash crop never applies it',
    );
    await expect(apiary.getByText(/affected hives/i)).toBeVisible();
  });

  test('Daily honey flow responds to active bloom, and harvest reflects it.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByText(/Honey: \d+ kg/)).toBeVisible();
    test.fail(
      true,
      'gap: the Apiary desk shows one honey total with no daily flow line tied to a bloom window, and the harvest action shows no bloom-driven honey estimate; F33-01 mis-dates the calendar, F33-04 ignores unseamed hives and F33-07 latches floral purity on the first tick',
    );
    await expect(apiary.getByText(/nectar per day/i)).toBeVisible();
  });

  test('Window dates derived from month-granular data are labelled estimates.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page, 'Bloom');
    await expect(apiary.getByText('Bloom calendar')).toBeVisible();
    // The one estimate sentence that does exist, before the per-edge gap.
    await expect(
      apiary.getByText(
        'Windows are the engine bloom calendar; edges are estimates, not measured dates.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: window edges themselves are not labelled - one muted sentence says the edges are estimates, and each DateWindow is named only `Bloom window N window`; F33-01 also makes the estimate days about 59 days late',
    );
    await expect(
      apiary.getByRole('progressbar', { name: /estimate/i }),
    ).toBeVisible();
  });

  test('Hive, destination, field and machine are pickers; no source, field or hive id is a label.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page, 'Bloom');
    await expect(apiary.getByText('Hive placement')).toBeVisible();
    test.fail(
      true,
      'gap: the Bloom tab prints raw fieldId and colonyId values in monospace as source and hive labels; there is no field, destination or machine picker',
    );
    await expect(apiary.getByLabel(/field/i).first()).toBeVisible();
  });

  test('The mowing dialog shows the bloom stage, blackout days and affected hives before confirm, defaults to Cancel, and the receipt repeats them.', async ({
    page,
  }) => {
    await startFarm(page);
    await openApiary(page);
    test.fail(
      true,
      'gap: no mowing dialog exists, so it cannot show the bloom stage, default to Cancel or repeat a blackout receipt; F33-03 also means a mow of a blooming crop would stamp no blackout at all',
    );
    const mow = page.getByRole('dialog', { name: /mow/i });
    await expect(mow).toBeVisible();
    await expect(mow.getByText(/blackout/i)).toBeVisible();
    await expect(mow.getByRole('button', { name: 'Cancel' })).toBeVisible();
  });

  test('At 360 px the calendar and source list have no horizontal overflow, and window cells are keyboard reachable.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page, 'Bloom');
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the calendar windows are DateWindow progress bars, not focusable cells, so there is no keyboard path that announces a window',
    );
    const window = apiary.getByRole('progressbar', { name: /Bloom window/ }).first();
    await expect(window).toHaveCount(1);
    await window.focus();
    await expect(window).toBeFocused();
  });

  test('Axe reports no serious or critical violations with the mowing dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openApiary(page, 'Bloom');
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no mowing dialog to open, so axe can only run over the Apiary desk',
    );
    await expect(page.getByRole('dialog', { name: /mow/i })).toBeVisible();
  });
});
