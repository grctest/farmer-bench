import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../../support/probes.ts';

/**
 * Weeding and stone removal - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Equipment desk implement tiles, the
 * field-care planner (stone pick, weed, row hoe), the field ground card (stone
 * load, seedbank, compaction, moisture), the crop stage strip, the repair shop
 * and the weed alert card.
 *
 * Analysis (Partially supported): the Stone and weed pass planner is one of the
 * strongest guided surfaces, with a load-versus-ceiling meter, a 3 ac/h time
 * cost, go/wait refusals and a crop-injury warning, but it shows neither the
 * weed bank behind the stage nor the compaction cost of a wet pass, and depth
 * calibration, implement wear and harvest dockage are not connected to it.
 *
 * Results (prompt_results/consequences/equipment/13-weeding-and-stone-removal):
 * overall Partially functional; whole-field passes price tool decisions, timing
 * injury, resistance and wet/frozen compaction; findings 0 high, 3 medium (F1
 * species seed return helper-only, F2 zoned commits bypass the consequences, F3
 * no implement calibration), 1 low (F4 fallow defaults to corn).
 */
const prompt = loadPrompt('consequences/equipment/13-weeding-and-stone-removal.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The field card shows stone load and seedbank before the first pass.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Stone survey')).toBeVisible();
    // The stone side is real: load against tolerance, with a text reading.
    const meter = office.locator('meter[aria-label="Stone load"]').first();
    await expect(meter).toHaveAttribute('aria-valuetext', /load against a .* tolerance/);
    await expect(office.getByText(/\d+ \/ \d+ tolerance/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the stone load is shown against tolerance, but the weed card shows only a bounded stage band - the raw seedbank is deliberately withheld and no projection stands in for it (report; weedManagementAlerts does publish seedbank and resistance alerts engine-side)',
    );
    await expect(office.getByText(/seedbank/i).first()).toBeVisible();
  });

  test('Wrong-stage and wet-ground passes show their consequences before commit.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Weed window')).toBeVisible();
    // Stage and pressure are words with numbers; a refusal or injury call is
    // stated when the engine has one.
    await expect(
      office.getByText(/pressure \d+%|stage unknown/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the weed window can warn about stage injury, but compaction is never read into the pass decision even though the field publishes it - no wet-ground consequence is shown before commit (report; the whole-field path prices saturation/frozen compaction with STONE_PICK_POOR_CONDITION, but F2: zoned commits bypass it)',
    );
    await expect(office.getByText(/compaction risk/i).first()).toBeVisible();
  });

  test('Seed return from a seeded weed persists into the next season.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Weed window')).toBeVisible();
    test.fail(
      true,
      'gap: only a bounded stage band is shown - no seed-return projection or multi-season history exists anywhere (report; gate 5 proves weedSeedbank persists and is bounded 0..1, but F1: species-level seed return is helper-only and the scalar banks a thistle like a cosmetic weed)',
    );
    await expect(
      office.getByText(/persists into the next season/i).first(),
    ).toBeVisible();
  });

  test('A stone load is traceable to harvest bruise dockage.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Stone survey')).toBeVisible();
    // The survey already projects bruise risk after the pass.
    await expect(
      office.getByText(/% bruise risk|bruise risk/i).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: post-pass bruise risk is shown, but nothing reads it at harvest or links the settled dockage back to the stone load (report; gate 4 proves stone load feeds harvest stone dockage and seeded harvester repair engine-side)',
    );
    await expect(office.getByText(/bruise dockage/i).first()).toBeVisible();
  });

  test('Implement wear, repair and crop sales reconcile once in the ledger.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('NAV breakdown')).toBeVisible();
    await expect(office.getByText('Year boundary')).toBeVisible();
    test.fail(
      true,
      'gap: the NAV breakdown is bucket totals - no implement-wear, repair or crop-sale lines settle once where the player can read them (report; gate 9 finds resistance stamps idempotent per order and stone zone commits idempotent on replay)',
    );
    await expect(office.getByText(/implement/i).first()).toBeVisible();
  });

  test('No raw implement id, tool name or JSON appears on a player surface; the implement and pass are named in words.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Stone survey')).toBeVisible();
    // The pass verb is already named in words...
    await expect(office.getByText(/Plan (stone )?pass/).first()).toBeVisible();
    await plainLanguage(page);
    test.fail(
      true,
      'gap: the survey row leads with the raw field id and the pass is not named with its implement - no attachment or calibration is shown beside the verb',
    );
    await expect(office.getByText(/named in words/i).first()).toBeVisible();
  });

  test('Depth and acres are bounded, unit-labelled and defaulted; an unpublished value reads "not published", not 0.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Stone survey')).toBeVisible();
    test.fail(
      true,
      'gap: the planner has no depth or acres controls at all, so nothing is bounded, unit-labelled or defaulted (report; F3: none of the three implements has a calibration routine - calibrate_equipment refuses CALIBRATION_NOT_APPLICABLE)',
    );
    await expect(office.getByText(/unit-labelled/i).first()).toBeVisible();
  });

  test('The pass dialog shows the deal (expected control, stone removed, compaction risk, fuel, cash before → after) before Confirm and ends in a receipt with "Do another".', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: /Plan (stone )?pass/ }).first().click();
    const pass = page
      .getByRole('dialog')
      .filter({ has: page.getByRole('button', { name: 'Review' }) });
    await expect(pass).toBeVisible();
    test.fail(
      true,
      'gap: the stone-pick dialog is the generic action form - no deal block with expected control, stone removed, compaction risk, fuel or cash before -> after, and no in-dialog receipt',
    );
    await expect(pass.getByText(/cash before/i).first()).toBeVisible();
  });

  test('The pass dialog is 360 px overflow-free and axe serious/critical clean, and stage and stone load read without the band shading.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const meter = office.locator('meter[aria-label="Stone load"]').first();
    await expect(meter).toHaveAttribute('aria-valuetext', /load against a .* tolerance/);
    await office.getByRole('button', { name: /Plan (stone )?pass/ }).first().click();
    const pass = page
      .getByRole('dialog')
      .filter({ has: page.getByRole('button', { name: 'Review' }) });
    await expect(pass).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the meter carries a text reading on the planner, but the pass dialog repeats neither stage nor stone load, and a pass below tolerance stays enabled as "Plan pass anyway" (report; BELOW_STONE_CEILING refuses engine-side)',
    );
    await expect(pass.getByText(/tolerance/i).first()).toBeVisible();
  });
});
