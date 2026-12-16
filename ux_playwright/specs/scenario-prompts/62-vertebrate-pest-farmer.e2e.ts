import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Vertebrate-pest farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Pest desk with a Wildlife tab; a field
 * wildlife card with observed pressure and staleness; a scouting sheet; a
 * control catalog; an install dialog; a control timeline with expiry; a
 * complaint card; a standing panel; a season comparison; suggestion cards and
 * journal/inbox lines.
 *
 * Analysis (Partially supported): the Pest desk shows species cards, a control
 * catalogue, break-even pressure and per-field scouting chips with age,
 * confidence and stale gating, but there is no field wildlife card with a
 * species hint, no noise range, no control timeline, no complaint card tied to
 * standing, and no protected-versus-unprotected season view.
 *
 * Results (prompt_results/agent-readiness-v6/vertebrate-pest-farmer): partially
 * functional; findings 1 medium, 5 low - a paid scout (or advisory install)
 * activates hidden-pressure damage the agent cannot see once the 30-day
 * sighting ages (W-01), the observation seam persists caller values without
 * clamping (W-02), and `noiseMultiplier` is admitted but hardcoded (W-03).
 */
const prompt = loadPrompt('scenario-prompts/62-vertebrate-pest-farmer.md');

/** The farm office with one desk open. */
async function officeAt(page: Page, desk: string): Promise<Locator> {
  await openOffice(page, desk);
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Observed pressure shows its age, noise range and confidence word.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeAt(page, 'Pests');
    // The scouting card really exists and is honest that nothing is observed...
    await expect(
      office.getByRole('heading', { name: 'Wildlife scouting' }),
    ).toBeVisible();
    await expect(
      office.getByText(/No wildlife observation on any field/),
    ).toBeVisible();
    // ...but no noise range is shown: the engine's noise stays internal, and a
    // chip shows one point value plus a confidence percent. The report: "the
    // UI shows a single number and a confidence percent, which reads more
    // exact than the model is."
    test.fail(
      true,
      'gap: no noise range - the observation is a point value with a confidence percent, never a range that matches how noisy the model is; W-01 (Medium): after the 30-day sighting ages, freshWildlifeObservation returns undefined so alerts and complaints go silent while hidden damage keeps reducing quality to harvest; W-03 (Low): scout_wildlife admits noiseMultiplier but hardcodes 1 and echoes it as ignored',
    );
    await expect(office.getByText(/noise range/i)).toBeVisible();
  });

  test('A control shows target species, crop coverage, cost, efficacy and expiry before purchase.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeAt(page, 'Pests');
    await expect(
      office.getByRole('heading', { name: 'Wildlife controls' }),
    ).toBeVisible();
    // No control catalog card carries crop coverage. The report: "no
    // per-control crop coverage or 'best for' line."
    test.fail(
      true,
      'gap: no control catalog card shows target species, crop coverage, cost, efficacy and expiry together before purchase - crop coverage is absent entirely; the engine catalog does publish deer_fence (5,200c/ac, 0.78, 365 d), bird_netting (3,400, 0.70, 120 d), repellent (900, 0.38, 30 d) and rodent_control (1,400, 0.62, 60 d), with a 4-active cap; W-06 (Low): the efficacy bands are provisional and the 0.18 damage cap erases per-species attribution',
    );
    await expect(office.getByText(/crop coverage/i)).toBeVisible();
  });

  test('An expired control is visibly expired and stops claiming protection.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeAt(page, 'Pests');
    await expect(
      office.getByRole('heading', { name: 'Wildlife controls' }),
    ).toBeVisible();
    // Installed controls are rows with an id and install day only; expiry and
    // habituation stay "not reported", so no expired state exists to stop
    // claiming protection. The report: "the watch-decay loop cannot be
    // completed from the UI."
    test.fail(
      true,
      'gap: no expired state with its protection removed is rendered - installed controls persist only their id and install day, with efficacy, days left and habituation "not reported"; the engine does decay efficacy (efficacy - elapsed * habituationPerDay) to 0 past persistenceDays and prunes expired controls so they never consume the cap',
    );
    await expect(
      office.getByRole('region', { name: 'Control timeline' }),
    ).toBeVisible();
  });

  test('A complaint shows its field, its claimed damage and the standing effect.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeAt(page, 'Neighbours');
    // The standing strip is a real surface...
    await expect(office.getByText('Standing strip')).toBeVisible();
    // ...but no complaint card ties a wildlife complaint to field, damage and
    // standing. The report: "Aggregate counts only ... nothing ties a
    // wildlife complaint to a standing delta."
    test.fail(
      true,
      'gap: no neighbour complaint card - a wildlife complaint is an aggregate count with no field, claimed damage or standing effect shown; the engine raises a bounded crop_damage complaint at pressure >= 0.55, at most one notice per 7 days per field and family, and applies the standing penalty',
    );
    await expect(
      office.getByRole('region', { name: 'Complaint' }),
    ).toBeVisible();
  });

  test('Scouting or installing does not invent damage that was not already there.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeAt(page, 'Pests');
    await expect(
      office.getByRole('heading', { name: 'Wildlife scouting' }),
    ).toBeVisible();
    // With no observation the card shows no damage figure at all...
    // ...and the scouting fee is not shown before the walk either. The report:
    // "the scouting sheet says it only records sign" is proposed, not built.
    test.fail(
      true,
      'gap: there is no scouting sheet stating that it records sign and does not create the pest, and no damage estimate readout that could be checked as engine-derived; W-01/W-05 (Medium/Low): the scout itself activates the damage model, and scouting an unplanted field charges the fee while persisting nothing',
    );
    await expect(office.getByText(/damage estimate/i)).toBeVisible();
  });

  test('The season comparison shows protected and unprotected fields on the same axes.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeAt(page, 'Pests');
    await expect(
      office.getByRole('heading', { name: 'Wildlife controls' }),
    ).toBeVisible();
    // No protected-versus-unprotected comparison exists in the season recap.
    test.fail(
      true,
      'gap: no season comparison of protected and unprotected fields exists on the Pest desk - the season recap has no wildlife section',
    );
    await expect(
      office.getByRole('region', { name: 'Season comparison' }),
    ).toBeVisible();
  });

  test('Any value the engine does not publish - hidden pressure, a future damage estimate - shows an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeAt(page, 'Pests');
    await expect(
      office.getByRole('heading', { name: 'Wildlife scouting' }),
    ).toBeVisible();
    // Hidden pressure and future damage are simply absent - no unavailable
    // state is rendered for either.
    test.fail(
      true,
      'gap: hidden pressure and future damage are simply absent - no unavailable state is rendered for either; W-04 (Low): when the sighting is stale the status still computes recommendations from the hidden seeded pressure',
    );
    await expect(office.getByText(/hidden pressure/i)).toBeVisible();
  });

  test('The install dialog uses pickers for field and control, and an incompatible control is listed with its reason.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeAt(page, 'Pests');
    await expect(
      office.getByRole('heading', { name: 'Wildlife controls' }),
    ).toBeVisible();
    // The install flow is the generic ActionDialog with two prefilled
    // arguments. The report: "no wildlife-specific match line, expected
    // reduction, expiry or standing-risk preview."
    test.fail(
      true,
      'gap: no install dialog offers field and control pickers, and no incompatible control is listed with its reason - install is the generic form with prefilled arguments',
    );
    await expect(
      office.getByRole('combobox', { name: /control/i }),
    ).toBeVisible();
  });

  test('The install receipt - control, field, cost, expiry - stays in the dialog until dismissed, and a queued install is labelled queued.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeAt(page, 'Pests');
    await expect(
      office.getByRole('heading', { name: 'Wildlife controls' }),
    ).toBeVisible();
    // No install occurs here, and the generic receipt keeps money lines only.
    test.fail(
      true,
      'gap: no install receipt with control, field, cost and expiry exists, and a queued install is never labelled queued',
    );
    await expect(
      office.getByRole('region', { name: 'Install receipt' }),
    ).toBeVisible();
  });

  test('Expected reduction is labelled an estimate; a missing efficacy says "not published", never 100%.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeAt(page, 'Pests');
    await expect(
      office.getByRole('heading', { name: 'Wildlife controls' }),
    ).toBeVisible();
    // No expected-reduction figure exists, and installed-control efficacy stays
    // "not reported" rather than being filled with 100%.
    test.fail(
      true,
      'gap: no expected-reduction figure is shown, so it is never labelled an estimate - and a missing efficacy renders "not reported" with no "not published" contract on the catalog',
    );
    await expect(office.getByText(/efficacy not published/i)).toBeVisible();
  });

  test('At 360 px the catalog and dialog have no horizontal overflow, and axe reports no serious or critical violation.', async ({
    page,
  }) => {
    await startFarm(page);
    await officeAt(page, 'Pests');
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    // The pest desk fits and scans clean, but there is no control catalog
    // region or install dialog with the wildlife specifics.
    test.fail(
      true,
      'gap: there is no control catalog region or install dialog - only the pest desk can be scanned, and its tables scroll instead of stacking',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('region', { name: 'Control catalog' }),
    ).toBeVisible();
  });
});
