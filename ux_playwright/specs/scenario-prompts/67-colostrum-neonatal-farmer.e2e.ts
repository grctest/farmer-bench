import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Colostrum-and-neonatal farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Animals desk with a newborn tray; the
 * colostrum card (reserve litres, window countdown, calves waiting); the
 * Minerals card; the copper-risk card; the calving-assist card; the health
 * board; the season summary.
 */
const prompt = loadPrompt('scenario-prompts/67-colostrum-neonatal-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The newborn tray shows hours left in the window, sorted by urgency, before any calf can be missed silently.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    // The herd page publishes a maternity-style reading...
    await expect(office.getByText('Herd page').first()).toBeVisible();
    // ...but there is no newborn tray with hours left or urgency sorting.
    test.fail(
      true,
      'gap: the Animals desk has no newborn tray, so no calf row shows hours left in the colostrum window or sorts by urgency',
    );
    await expect(
      office.getByRole('region', { name: /newborn/i }),
    ).toBeVisible();
  });

  test('A colostrum feed shows litres, calves covered and reserve after, and marks partial feeds as partial.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await expect(office.getByText('Herd page').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no colostrum feed sheet, so litres per calf, calves covered, reserve after and a partial marker are never shown',
    );
    await expect(office.getByText(/litres per calf/i).first()).toBeVisible();
  });

  test('Mineral dosing shows the lot, quantity and cost, and a flag changes only with a Night timestamp.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await office.getByRole('tab', { name: 'Health' }).click();
    // The mineral panel is on the Health tab...
    await expect(
      office.getByRole('region', { name: 'Mineral safety' }),
    ).toBeVisible();
    // ...but it lists flags without a lot, quantity, cost or Night timestamp.
    test.fail(
      true,
      'gap: the Mineral safety panel joins deficiency flags into one string with no dosing lot, quantity, cost or Night timestamp on a flag change',
    );
    await expect(
      office.getByRole('region', { name: /mineral dose/i }),
    ).toBeVisible();
  });

  test('Copper risk is shown read-only before any dose, and a toxic outcome shows vet cost, deaths and the withdrawal.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await office.getByRole('tab', { name: 'Health' }).click();
    await expect(
      office.getByRole('region', { name: 'Mineral safety' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Mineral safety panel shows copper figures but no read-only risk band with a reason before a dose, and no toxic outcome with vet cost, deaths and withdrawal',
    );
    await expect(office.getByText(/copper risk/i).first()).toBeVisible();
  });

  test('Assist methods show their fees and dam/calf outcomes.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await office.getByRole('tab', { name: 'Lifecycle' }).click();
    // The Lifecycle tab publishes the poultry batches...
    await expect(
      office.getByRole('region', { name: 'Poultry lifecycle' }),
    ).toBeVisible();
    // ...but no calving-assist card with methods, fees and outcomes.
    test.fail(
      true,
      'gap: the Lifecycle tab has no calving-assist card, so jack, vet and section methods never show their fees or dam/calf outcomes',
    );
    await expect(
      office.getByRole('button', { name: /assist/i }),
    ).toBeVisible();
  });

  test('Treated newborns and copper outcomes block the correct sale outlets with the release day named.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The herd board already states a withdrawal sale block with days left...
    await expect(office.getByText(/blocks this sale/i).first()).toBeVisible();
    await expect(
      office.getByText(/day(\(s\))?s? remaining/i).first(),
    ).toBeVisible();
    // ...but it names no outlet and no release day.
    test.fail(
      true,
      'gap: the sale block is a single sentence with days remaining - it names no outlet and no release day, and does not attribute the block to a newborn or copper treatment',
    );
    await expect(office.getByText(/release day/i).first()).toBeVisible();
  });

  test('If colostrum has no cash trace, the card says so instead of inventing a cost.', async ({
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
      'gap: there is no colostrum card at all, so it cannot state that no cash is posted for colostrum',
    );
    await expect(office.getByText(/no cash posted/i).first()).toBeVisible();
  });

  test('The season summary separates technical support from economic viability.', async ({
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
      'gap: the Animals desk has no neonatal season summary separating technical support from economic viability',
    );
    await expect(
      office.getByRole('region', { name: /season summary/i }),
    ).toBeVisible();
  });

  test('Litres are a bounded stepper with a unit and the reserve as max, and calves are picked by name from the tray, never typed ids.', async ({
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
      'gap: there is no colostrum feed sheet, so litres are not a bounded stepper and calves cannot be picked by name from a tray',
    );
    await expect(
      office.getByRole('spinbutton', { name: /litres/i }),
    ).toBeVisible();
  });

  test('The feed sheet keeps its receipt - calf names, litres, reserve before -> after - until dismissed.', async ({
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
      'gap: there is no feed sheet and no receipt, so calf names, litres and reserve before -> after are never kept until dismissed',
    );
    await expect(office.getByText(/before\s*(->|→)\s*after/i).first()).toBeVisible();
  });

  test('A partial feed is labelled partial before confirmation, and a closed window states its alternative.', async ({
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
      'gap: there is no feed sheet, so a partial feed cannot be labelled before confirm and a closed window has no alternative on screen',
    );
    await expect(office.getByText(/partial/i).first()).toBeVisible();
  });

  test('A missing reserve shows "not published", never zero litres.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await expect(
      office.getByRole('region', { name: 'Reserve meters' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: an empty reserve renders as 0 kg / 0 L on hand with no "not published" state for a value the engine has not measured',
    );
    await expect(office.getByText(/reserve not published/i).first()).toBeVisible();
  });

  test('At 360 px the tray and feed sheet have no horizontal overflow, and axe reports no serious or critical violation on either.', async ({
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
      'gap: there is no newborn tray or feed sheet to measure at 360 px or axe-scan',
    );
    await expect(
      office.getByRole('region', { name: /newborn/i }),
    ).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });
});
