import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Weed-program farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Pest desk with a Weed program card; a
 * scouting sheet per field; a Seedbank drawer; a Resistance strip; a Pass
 * planner (spray, weed, hoe, till); suggestion cards ("Same mode of action
 * three passes running - rotate"); journal and inbox.
 */
const prompt = loadPrompt('scenario-prompts/41-weed-program-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Pressure is always shown against the threshold, never as a bare number.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Weed screen' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Weed screen prints pressure as a bare percentage with no threshold line or band beside it',
    );
    await expect(
      office.getByRole('region', { name: /^Weed pressure$/ }),
    ).toBeVisible();
  });

  test('The mode-of-action streak and resistance risk are visible before each spray.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Weed screen' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: resistance is one percentage per field; no mode-of-action streak is shown before a spray',
    );
    await expect(
      office.getByRole('region', { name: /^Resistance strip$/ }),
    ).toBeVisible();
  });

  test('A mechanical pass shows its cost and its seedbank consequence before activation.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Weed screen' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no mechanical pass (weeder or hoe) previews its cost and seedbank consequence before activation',
    );
    await expect(
      office.getByRole('region', { name: /^Pass planner$/ }),
    ).toBeVisible();
  });

  test('Label rows state pass, advisory or block with a reason before any spray.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Weed screen' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no label rows with pass, advisory or block verdicts are rendered before a spray',
    );
    await expect(
      office.getByRole('region', { name: /^Label rows$/ }),
    ).toBeVisible();
  });

  test('The seedbank estimate is labelled as an estimate, with an honest unavailable state when it cannot be projected.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Weed screen' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the seedbank column has an honest "not published" state, but a projected seedbank is printed without an estimate label',
    );
    await expect(
      office.getByRole('region', { name: /^Seedbank drawer$/ }),
    ).toBeVisible();
  });

  test('No raw tool name, engine id or JSON appears on the weed card or planner; fields, products and implements are named as the player knows them.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Weed screen' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Pest desk prints raw field and record ids in the open (mono ids in the weed table and pest groups), with no disclosure',
    );
    await noEngineIds(page);
  });

  test('Rate is bounded by the label range, unit-labelled and defaulted; the crop stage and threshold are written beside the pass choice.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Weed screen' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no pass choice carries a bounded, unit-labelled, defaulted rate together with the crop stage and threshold',
    );
    await expect(
      office.getByRole('region', { name: /^Pass rate$/ }),
    ).toBeVisible();
  });

  test('The resistance streak and seedbank trend sit beside every pass choice, and the projection is visibly distinct from the observed history.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Weed screen' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no pass choice shows the resistance streak or seedbank trend beside it, and the projection is not visually separated from observed values',
    );
    await expect(
      office.getByRole('region', { name: /^Context beside choice$/ }),
    ).toBeVisible();
  });

  test('A pass ends in an in-dialog receipt, and a test names it: a third same-mode spray shows the streak warning before the pass can be activated.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Weed screen' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no pass receipt exists, and no streak warning appears before a third same-mode spray can be activated',
    );
    await expect(
      office.getByRole('region', { name: /^Pass receipt$/ }),
    ).toBeVisible();
  });
});
