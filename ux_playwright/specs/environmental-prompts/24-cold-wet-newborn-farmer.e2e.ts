import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice, runAction } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Cold-wet-newborn farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Barn desk with a Young stock tab - a
 * cohort list, a Night pass card, a Bedding card, a Brooder card, a Creep zone
 * card, and a Mortality ledger; the Weather strip's cold-wet chip; and the
 * season recap's newborn panel.
 *
 * Analysis (Partially supported): the swine Litter tab shows newborn head,
 * bedding dry/stale, a cold-wet risk flag and condition score, a bedding-age
 * badge and a cold-wet alert exist, and brooder/creep settings are engine
 * tools; but there is no Young stock tab, cohort list, night pass, brooder
 * coverage, creep access state or mortality ledger, and bedding freshness is
 * judged by two different windows on two surfaces.
 */
const prompt = loadPrompt('environmental-prompts/24-cold-wet-newborn-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Each cohort shows exposure, bedding state, brooder coverage and creep access before a task.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('group', { name: /^Herd / }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the only newborn view is the swine Litter tab - one tab for one species, with no per-cohort rows, shelter, coverage or creep access',
    );
    await expect(
      office.getByRole('region', { name: /young stock/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Bedding status is consistent across every card and changes only through a recorded task.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: bedding is judged by a 7-day window on the herd view but 2 days in the newborn alert (and a 7-day badge elsewhere), so the same herd can read dry in one place and at risk in another; no shared state carries a last-change day',
    );
    await expect(office.getByText(/last changed/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A cold-wet night resolves with risk flags, protection counted, and losses attributed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      "gap: the nightly husbandry pass settles losses, but no card presents the night's low, rain, wind, flags, protection counted and outcome per cohort",
    );
    await expect(office.getByText(/cold.wet night/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A creep zone with no recorded effect for a cohort says so instead of promising shelter.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      "gap: creepZoneWarmed is a priced tool input assessed by the engine, but no access state, zone picker or 'no effect recorded' note reaches the player",
    );
    await expect(office.getByText(/creep zone/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The mortality ledger and recap explain each loss by exposure and protection.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: losses are only added to head lost - no ledger row names night, cohort, loss, cause and protection in place, and the recap has no newborn panel',
    );
    await expect(office.getByText(/mortality ledger/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Any assessment the engine does not publish shows an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: brooder coverage and creep-zone assessments are not rendered at all, so none can show an unavailable state distinct from 100%',
    );
    await expect(office.getByText(/not assessed/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A bedding, brooder or creep task ends in an in-dialog receipt with the cohort, the task, protection before -> after and the cost, separate from the Night pass.', async ({
    page,
  }) => {
    await startFarm(page);
    const receipt = await runAction(page);
    expect(receipt.length, 'the receipt should say something').toBeGreaterThan(
      0,
    );
    test.fail(
      true,
      'gap: the generic receipt reports the tool result - it names no cohort, task, protection before -> after or cost, and there is no Night pass to stay separate from',
    );
    expect(receipt, 'the receipt should carry protection').toMatch(
      /protection/i,
    );
  });

  test('Task dialogs preselect the cohort, list only brooders and reachable creep zones, and use a bounded unit-labelled bedding stepper.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('textbox', { name: 'Search chores' }).fill('Bedding');
    const bedding = page.locator('button[data-game-action="husbandry-bedding"]');
    test.fail(
      true,
      'gap: the bedding dialog has no cohort preselected from a cohort row, no brooder or creep-zone pickers and no bounded bedding stepper - brooder and creep are All-tools form inputs only',
    );
    await expect(bedding.first()).toBeVisible();
    await bedding.first().click();
    await expect(page.getByRole('dialog').getByLabel(/cohort/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A cohort whose bedding is already dry is a disabled row with its last change day and reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no cohort bedding row (bedding is only a welfare component or a care badge), so a dry cohort cannot stay listed disabled with its last change day and reason',
    );
    await expect(office.getByText(/already dry/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A missing coverage assessment reads "not assessed", distinct from 100%.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no brooder coverage figure is rendered, so there is no "not assessed" state to distinguish from 100%',
    );
    await expect(office.getByText(/not assessed/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The Young stock tab at 360 px has no horizontal overflow, the bedding dialog is axe serious/critical clean, and bedding state is text plus icon.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no Young stock tab and no bedding dialog, so neither their 360 px fit nor an icon-plus-text bedding state can be checked',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: /young stock/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A test names the behaviour: the bedding state is identical on every card and changes only through a recorded task.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no shared bedding state exists across a cohort list, bedding card and brooder card, so it can neither agree nor change only through a recorded task',
    );
    await expect(office.getByText(/bedding state/i)).toBeVisible({
      timeout: 2_000,
    });
  });
});
