import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Open-air staged-grain exposure farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Harvest desk's Staging board (lots on
 * the yard), the Bin intake card, the Night alert in the inbox, and the
 * haul/tarp verbs in the harvest flow.
 *
 * Analysis (Partially supported): Partially supported. The engine already
 * prices open-air exposure with the uncovered (x1.5) and vermin (x1.4)
 * multipliers and wet-bin spoilage at Night, and the dashboard has haul,
 * store, dry and settle flows with capacity and dockage; but staged grain has
 * no board, no cover state, no staged-at clock, and its Night loss posts
 * silently.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/open-air-staged-grain-exposure-farmer):
 * verdict PASS WITH FINDINGS; findings 1 high, 3 medium, 3 low - OAS-01 no
 * staged-lot cover or vermin state and no tool to change either, OAS-02 staged
 * exposure ignores rain and weather, OAS-03 damp staged grain bypasses
 * wet-bin spoilage, OAS-04 the readout disagrees with the Night writer.
 */
const prompt = loadPrompt('environmental-prompts/72-open-air-staged-grain-exposure-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The staging board shows cover state, moisture and hours for every staged lot before the Night pass.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const binsCard = office
      .locator('[data-slot="card"]')
      .filter({ hasText: 'Bins & dryer' });
    await expect(binsCard.getByText('L-001')).toBeVisible();
    await expect(binsCard.getByText('diesel')).toBeVisible();
    test.fail(
      true,
      'gap: there is no staging board - the bin strip shows crop and moisture only, with no cover state or hours staged per lot; OAS-01: cover and vermin are hard-wired multipliers, not persisted stage state, and OAS-05: the staged branch always prices a full day regardless of hours staged',
    );
    await expect(binsCard.getByText(/hours staged/i)).toBeVisible();
  });

  test('Exposure is labelled an estimate that names its multipliers, and the Night post itemises the settled bushels and grade change.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: no exposure estimate with named multipliers exists, and the Night post has no itemised bushel loss or grade change for staged lots - the wet-holding spoilage notice is a bare number; OAS-02: a rain night and a dry night are identical, and OAS-04: the readout\'s spoilage estimate disagrees with the Night writer (about 11x too high for staged lots)',
    );
    await expect(office.getByText(/exposure/i).first()).toBeVisible();
  });

  test("A damp lot's wet-bin clock is visible on intake and in the bin, with the drying action that clears it.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: there is no wet-bin clock on intake or in the bin, and no drying action tied to clearing it; OAS-03: the staged branch returns before the wet-bin branch, so a freshly harvested 18-20% lot in the yard is priced at about 0.21%/day instead of about 2.4%/day of wet-bin exposure',
    );
    await expect(office.getByText(/wet-bin clock/i)).toBeVisible();
  });

  test('The Night shrink is posted once per lot and the lot is regraded, not merely described.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: a lot carries a holding-window badge and wet hours, but no settled Night shrink line and no post-shrink regrade is shown; the Night writer itself does mutate quantity, value and grade and posts one realized loss (stage 4), but no player surface shows it and OAS-04 says the readout does not reproduce it',
    );
    await expect(office.getByText(/regraded/i)).toBeVisible();
  });

  test('Where cover state is not tracked by the engine, the board says so and offers hauling as the protective action instead of a faux cover badge.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Bins & dryer' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no staging board exists, so cover state is neither tracked nor honestly declared, and no hauling action is offered as protection; OAS-01: the engine persists no cover or vermin state and offers no covering or baiting path for staged lots',
    );
    await expect(office.getByText(/cover not tracked/i)).toBeVisible();
  });

  test('A sale of a downgraded lot shows the grade, dockage and price in one receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided sale' }).click();
    const sale = office.getByRole('region', { name: /^Sell / });
    await expect(sale).toBeVisible();
    await expect(sale.getByText('No saleable lots in storage.')).toBeVisible();
    test.fail(
      true,
      'gap: the guided sale is an estimate ticket with no settled receipt, and no downgraded-lot grade is carried into it',
    );
    await expect(sale.getByText(/grade at sale/i)).toBeVisible();
  });

  test('No raw tool name, JSON or lot id appears on the staging board; lots and bins are pickers showing crop, bushels and free space.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Bins & dryer' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no staging board or picker; bin chips print raw lot and structure ids in mono; OAS-04: staged lots are omitted from the storage view entirely, so they cannot even be listed',
    );
    await expect(page.getByRole('combobox', { name: /bin/i })).toBeVisible();
  });

  test('Bushels are bounded by the lot and the bin with the clamp reason at the input, and every number is unit-labelled.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided haul & settle' }).click();
    const haul = office.getByRole('region', { name: 'Haul & settle' });
    await expect(haul).toBeVisible();
    test.fail(
      true,
      'gap: no bushels input is offered while there are no saleable lots, so it has no bounds, no clamp reason and no unit chip; OAS-06: whole-bushel rounding zeroes the staged loss below about 239 bu, so a bounded small-lot haul has nothing observable to protect',
    );
    await expect(haul.getByLabel(/bushels/i)).toBeVisible();
  });

  test('The haul preview shows bin fill after, haul hours and the wet clock before Confirm, and the receipt repeats them afterwards.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided haul & settle' }).click();
    const haul = office.getByRole('region', { name: 'Haul & settle' });
    await expect(
      haul.getByText('Pick the lot to deliver. Quality comes from the market projection.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no haul preview exists with bin fill after, haul hours or the wet clock, and no receipt repeats them; OAS-05: without a staged-hours clock the preview cannot price the exposure a delay adds',
    );
    await expect(haul.getByText(/bin fill after/i)).toBeVisible();
  });

  test("Tonight's exposure is labelled an estimate with its multipliers; the Night post is separate and settled; an untracked cover is never shown as covered.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Bins & dryer' }),
    ).toBeVisible();
    test.fail(
      true,
      "gap: there is no tonight's-exposure line, no multiplier names and no separate settled Night post; cover is not modelled at all; OAS-01: the multipliers are fixed constants, and OAS-02: no weather enters the staged loss",
    );
    await expect(office.getByText(/Tonight \(est\.\)/)).toBeVisible();
    await expect(office.getByText(/uncovered/)).toBeVisible();
  });

  test('At 360 px the board has no horizontal overflow, row actions are 44 px, and axe is clean with the haul dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided haul & settle' }).click();
    const haul = office.getByRole('region', { name: 'Haul & settle' });
    await expect(haul).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: no haul dialog exists to open, and the shared button size is h-8 (32 px), below the 44 px target',
    );
    const shortTargets = await haul.locator('button:visible').evaluateAll(
      (buttons) =>
        buttons
          .map((button) => Math.round(button.getBoundingClientRect().height))
          .filter((height) => height > 0 && height < 44),
    );
    expect(shortTargets, 'every target is at least 44 px tall').toEqual([]);
    await expect(page.getByRole('dialog', { name: /haul/i })).toBeVisible();
  });

  test('A test names the behaviour: an uncovered staged lot posts an itemised Night loss once, the lot is regraded, and a damp lot starts its wet-bin clock on intake.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: no staging or intake flow exists to post a Night loss, regrade the lot or start a wet-bin clock; the Night writer does apply 0.001 x uncovered 1.5 x vermin 1.4 and regrades the lot (stage 4), but OAS-03 leaves the wet-bin clock out of the staged branch',
    );
    await expect(office.getByText(/itemised Night loss/i)).toBeVisible();
  });
});
