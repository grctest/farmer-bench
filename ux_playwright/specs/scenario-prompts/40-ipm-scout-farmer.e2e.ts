import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * IPM threshold-scout farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Pest desk on the farmstead map; a field
 * pest card with pressure band, threshold line and scouting age; a scouting
 * walk sheet; a threshold detail drawer; a spray decision dialog; a resistance
 * strip per field and product; a beneficials release card; a mechanical weed
 * card; a season comparison card; suggestion cards and journal/inbox lines.
 */
const prompt = loadPrompt('scenario-prompts/40-ipm-scout-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Each scouting record shows its age, author and noise range, and stale records are marked.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Pest & scouting records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: scouting records show neither an age chip, an author, a noise range nor a stale mark',
    );
    await expect(
      office.getByRole('region', { name: /^Scouting history$/ }),
    ).toBeVisible();
  });

  test('The threshold drawer shows degree-day, leaf-wetness and crop-value drivers separately.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Pest & scouting records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no threshold drawer separates degree-day, leaf-wetness and crop-value drivers; thresholds appear as single figures in label rows',
    );
    await expect(
      office.getByRole('region', { name: /^Threshold drawer$/ }),
    ).toBeVisible();
  });

  test('A spray preview shows label limits, rate, PHI/REI, WPS state and the resistance increment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Quick actions' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no spray decision dialog previews label limits, rate, PHI/REI, WPS state and the resistance increment together',
    );
    await expect(
      office.getByRole('region', { name: /^Spray decision$/ }),
    ).toBeVisible();
  });

  test('A beneficial release shows its target guild, persistence remaining and which sprays end it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Pest groups' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the beneficial release card shows no target guild, persistence remaining or list of sprays that would end the release',
    );
    await expect(
      office.getByRole('region', { name: /^Beneficials card$/ }),
    ).toBeVisible();
  });

  test('The resistance strip distinguishes observed history from a projection.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Resistance history' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the resistance history lists observed records only, with no projected trajectory separated from them',
    );
    await expect(
      office.getByRole('region', { name: /^Resistance strip$/ }),
    ).toBeVisible();
  });

  test('The season comparison shows threshold, calendar and no-treatment outcomes on the same axes.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Pest groups' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no season comparison of threshold, calendar and no-treatment programmes in cash, grade and resistance',
    );
    await expect(
      office.getByRole('region', { name: /^Season comparison$/ }),
    ).toBeVisible();
  });

  test('Pressure, threshold and resistance are read from engine values; any unpublished value shows an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Pest & scouting records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a missing resistance or pressure value is silently omitted; nothing prints an honest "unavailable" state for it',
    );
    await expect(
      office.getByRole('region', { name: /^Unavailable values$/ }),
    ).toBeVisible();
  });

  test('No raw tool name, engine id or JSON appears on the pest card or spray dialog; fields, products and beneficials are named as the player knows them.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Pest & scouting records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Pest desk prints raw record ids in the open (mono ids in scouting and pest-group rows), with no disclosure',
    );
    await noEngineIds(page);
  });

  test('Rate and zone counts are bounded, unit-labelled and defaulted; an out-of-label rate explains itself at the field.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Pest & scouting records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no rate or zone-count input is rendered on the pest surface, so none is bounded, unit-labelled or defaulted',
    );
    await expect(
      office.getByRole('region', { name: /^Spray rate$/ }),
    ).toBeVisible();
  });

  test('The threshold line, scouting age and resistance streak sit beside every choice, and the projection is visually distinct from observed history.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Pest & scouting records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no spray choice carries the threshold line, scouting age and resistance streak beside it, and no projection is shown at all',
    );
    await expect(
      office.getByRole('region', { name: /^Context beside choice$/ }),
    ).toBeVisible();
  });

  test('A spray ends in an in-dialog receipt, and a test names it: spraying below the threshold shows a negative net-benefit line before the pass can be confirmed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Quick actions' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no spray receipt exists, and no net-benefit line turns negative when pressure is below the threshold before confirm',
    );
    await expect(
      office.getByRole('region', { name: /^Spray receipt$/ }),
    ).toBeVisible();
  });
});
