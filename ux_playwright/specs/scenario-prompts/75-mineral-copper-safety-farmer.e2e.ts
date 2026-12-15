import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Mineral-and-copper-safety farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Animals desk with a Minerals card; the
 * copper-risk card; the withdrawal chip on the sale ticket; the condition
 * trend; the season summary.
 */
const prompt = loadPrompt('scenario-prompts/75-mineral-copper-safety-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Deficiency flags show their source and age, and change only with an engine timestamp.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: /Open herd page for/ }).first().click();
    await office.getByRole('tab', { name: 'Health' }).click();
    // The health tab does publish a mineral panel...
    await expect(
      office.getByRole('region', { name: 'Mineral safety' }),
    ).toBeVisible();
    // ...but each flag has no source, age or engine timestamp.
    test.fail(
      true,
      'gap: the Mineral safety panel lists deficiency flags as a joined string with no per-flag source, age or engine timestamp',
    );
    await expect(office.getByText(/flag source|source ·|since day/i)).toBeVisible();
  });

  test('A mineral dose shows lot, kg and cost, and the Night result says which flags cleared.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no mineral dose sheet showing lot, kg and cost, and no Night result naming the flags that cleared',
    );
    await expect(
      office.getByRole('button', { name: /dose/i }),
    ).toBeVisible();
  });

  test('Copper risk is shown read-only before any dose, with the reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: /Open herd page for/ }).first().click();
    await office.getByRole('tab', { name: 'Health' }).click();
    await expect(
      office.getByRole('region', { name: 'Mineral safety' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Mineral safety panel shows copper figures but no read-only risk band with the reason before a dose',
    );
    await expect(office.getByText(/copper risk/i)).toBeVisible();
  });

  test('A toxic dose shows head lost, vet cost and the 28-day withdrawal, and the withdrawal blocks every outlet.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no copper toxicity event can be shown, so head lost, vet cost and the 28-day withdrawal with its outlet blocks are absent',
    );
    await expect(office.getByText(/28.day withdrawal/i)).toBeVisible();
  });

  test('A species/product mismatch is prevented or explained before it is committed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no dose sheet exists to filter lots by species or explain a cattle-mineral dose to sheep before it is committed',
    );
    await expect(office.getByText(/copper-sensitive|species mismatch/i)).toBeVisible();
  });

  test('The 100-head attribution cap is stated where it applies, with its sale-gate consequence.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the 100-head attribution cap and its sale-gate consequence are never stated on the Animals desk',
    );
    await expect(office.getByText(/attribution/i)).toBeVisible();
  });

  test('The season summary separates technical support from economic viability.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no mineral season summary separating technical support from economic viability',
    );
    await expect(
      office.getByRole('region', { name: /season summary/i }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or product id appears on the dose sheet or copper card; lots are chosen from labelled rows.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no dose sheet or copper card with labelled lot rows; the mineral panel even prints a recommended product id as "Use instead"',
    );
    await expect(
      office.getByRole('radio', { name: /mineral-mix/i }),
    ).toBeVisible();
  });

  test('Dose kg is bounded by the lot and species rule, unit-labelled and defaulted, with the remaining kg and the cost beside it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no dose kg field, so no bounds, unit, default, remaining kg or cost can be shown beside it',
    );
    await expect(
      office.getByRole('spinbutton', { name: /kg/i }),
    ).toBeVisible();
  });

  test('An incompatible lot is disabled with its reason, and a missing balance reads "not published", never 0 kg.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no lot rows exist to be disabled with a reason, and a missing lot balance has no "not published" state',
    );
    await expect(office.getByText(/balance not published/i)).toBeVisible();
  });

  test('The review shows lot, kg, cost, flags, the copper band and any possible withdrawal before commitment, and ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no mineral/copper review stage and no in-dialog receipt restating lot, kg, cost, flags, copper band and withdrawal',
    );
    await expect(
      office.getByRole('button', { name: 'Review' }),
    ).toBeVisible();
  });

  test('At 360 px both cards have no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape closes with focus returned to the Minerals card.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no dose sheet or copper card to measure at 360 px, axe-scan, or close with Escape back to a Minerals card',
    );
    await office.getByRole('button', { name: /mineral/i }).first().click();
  });
});
