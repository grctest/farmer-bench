import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Hail-swath farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Weather strip hail threat, the swath map
 * overlay, the per-field damage cards after the event, the scouting and claim
 * dialogs, and the harvest summary.
 *
 * Analysis (Not supported): Not supported. Hail exists as a catalog event, a
 * per-field microclimate multiplier, a generic insurance cause and an alert
 * threshold, but the swath geometry, the per-field damage card and the
 * scout/replant/claim loop have no player-facing surface.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/hail-swath-farmer):
 * overall Partial; 7 stages (orientation partially functional, two swath-geometry
 * authorities, per-field intensity weakened by the background floor and a free
 * dial, damage real but mis-united, response not severity-driven, settlement
 * field-specific but claims generic, profit proxy only); findings 3 high,
 * 4 medium, 4 low.
 */
const prompt = loadPrompt('environmental-prompts/14-hail-swath-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A hail day draws a directional swath from the wind, with fields marked inside, edge or outside.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The exposure multiplier is the only hail-specific read that reaches the UI.
    await expect(office.getByText(/hail ×/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the field block shows only a hail risk multiplier - no directional swath, no wind used, and no inside/edge/outside marks; the field-level and per-cell swaths are two independent formulas (HS-04), out-of-swath fields still take the 0.3 background share that equals the in-band edge (HS-02), and the exposure multiplier is a free caller-controlled dial (HS-03)',
    );
    await expect(office.getByText(/outside the swath/i).first()).toBeVisible();
  });

  test('Each struck field shows its own intensity and stand loss, and fields outside the swath show none.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/hail ×/).first()).toBeVisible();
    test.fail(
      true,
      'gap: hailDamagePct and hailReplantRecommended are projected per field but never read - no intensity band and no stand loss appears per field; hailDamagePct is stored 0..100 but read as 0..1, so every hit clears the alert and replant thresholds (HS-01), zoned stands persist no hail damage at all (HS-07), and the alert\'s enabling tool shows no hail exposure (HS-11)',
    );
    await expect(office.getByText(/stand loss/i).first()).toBeVisible();
  });

  test('The response verbs are available per field and the severity drives the recommendation.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    test.fail(
      true,
      'gap: no per-field Scout, Replant or Claim verb is grouped with the field, and the projected hail replant flag drives no recommendation; the unit bug makes severity unable to rank fields (HS-01) and three severity tables disagree (HS-05)',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('button', { name: 'Replant' })).toBeVisible();
    await expect(office.getByRole('button', { name: 'Claim' })).toBeVisible();
  });

  test('Claim payout is labeled an estimate until the settlement receipt appears.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided claim' }).click();
    await expect(office.getByText('Insurance claim')).toBeVisible();
    test.fail(
      true,
      'gap: the claim wizard quotes a generic policy plan with no field loss attached, so no per-field payout estimate can be shown or replaced by a settlement receipt; hail has no event-linked claim path, only the generic crop-loss notice and APH settlement (stage 6)',
    );
    await expect(office.getByText(/expected payout .*estimate/i)).toBeVisible();
  });

  test('The harvest summary attributes hail loss field by field.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field performance' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: harvest attribution accepts only pest, disease, weed, wildlife or alert records - event kinds such as hail are excluded, and no lot carries a hail loss factor; field-specific intensity does reach physical quality and settled bushels, so the loss is real but unattributed (stage 6)',
    );
    await expect(office.getByText(/hail \d+% stand/i).first()).toBeVisible();
  });

  test('A replant or claim ends in an in-dialog receipt with the field, the cost or estimated payout and the stand before -> after, and "Do another field".', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: no replant or claim receipt shows the field, the cost or payout and the stand before -> after with "Do another field"',
    );
    await expect(
      page.getByRole('button', { name: 'Do another field' }),
    ).toBeVisible();
  });

  test("The replant dialog preselects the struck field, shows seed on hand, and uses a bounded unit-labelled seed-rate stepper defaulted to the field's original rate.", async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: there is no per-field replant dialog - no preselected field, no seed-on-hand read and no bounded seed-rate stepper; the replant recommendation is driven by a mis-united damage value (HS-01)',
    );
    await expect(page.getByText(/seed on hand/i)).toBeVisible();
  });

  test('The claim dialog lists policies by coverage and deductible, never by policy id.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided claim' }).click();
    await expect(office.getByText('Insurance claim')).toBeVisible();
    test.fail(
      true,
      'gap: the policy list is fed by raw policy records and shows no coverage or deductible per policy, and no field loss is attached; the hail event id is not linked to the claim automatically (stage 5)',
    );
    await expect(office.getByText(/coverage .*deductible/i).first()).toBeVisible();
  });

  test('A field whose intensity was not measured reads "not measured", distinct from "none - outside the swath".', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    test.fail(
      true,
      'gap: no per-field hail intensity is shown at all, so neither "not measured" nor "none - outside the swath" exists to be distinguished; even in the engine the out-of-swath background is priced exactly like the in-band edge (HS-02)',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('not measured').first()).toBeVisible();
    await expect(office.getByText(/none - outside the swath/i)).toBeVisible();
  });

  test("The swath map's text list is the accessible equivalent, the surface at 360 px has no horizontal overflow, and the replant dialog is axe serious/critical clean.", async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: there is no swath map and no text-list equivalent, and no replant dialog to axe-check; with two geometry authorities the map could not agree with the stand damage anyway (HS-04)',
    );
    await noOverflow360(page);
    await axeClean(page);
    await expect(
      page.getByRole('list', { name: /swath/i }),
    ).toBeVisible();
  });

  test('A test names the behaviour: a field outside the swath shows zero damage with its reason and a scout can confirm it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/hail ×/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no swath to be outside of and no per-field damage card, so zero damage with a reason and a scout confirmation cannot be shown; the background floor means an outside field is not actually priced at zero (HS-02)',
    );
    await expect(office.getByText(/none - outside the swath/i)).toBeVisible();
    await expect(
      office.getByRole('button', { name: /^Scout/ }),
    ).toBeVisible();
  });
});
