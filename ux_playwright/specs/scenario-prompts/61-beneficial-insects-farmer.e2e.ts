import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Beneficial-insects farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Pest desk with a Beneficials tab; a field
 * card with active-release badges and persistence bars; a beneficial catalog;
 * a release dialog; a spray-conflict warning; a greenhouse bench card for
 * under-cover releases; a season comparison; suggestion cards and
 * journal/inbox lines.
 */
const prompt = loadPrompt('scenario-prompts/61-beneficial-insects-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The catalog shows target pests, efficacy, cost, persistence and crop fit before a purchase.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Beneficial releases' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the beneficial card has no catalog with crop/cover fit - only a planner row (when profiles exist) with efficacy, cost and persistence',
    );
    await expect(office.getByText(/crop fit/i)).toBeVisible();
  });

  test('An active release shows its guild, factor and days remaining, and expires visibly.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Beneficial releases' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no active-release badge with guild, factor and days remaining, and no visible expiry state',
    );
    await expect(
      office.getByRole('region', { name: 'Persistence timeline' }),
    ).toBeVisible();
  });

  test('A spray that would end a release warns before confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Beneficial releases' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no spray dialog names a release it would cancel - there is no spray/release conflict warning anywhere',
    );
    await expect(
      office.getByText(/would end your active release/i),
    ).toBeVisible();
  });

  test('A field with no release shows a neutral factor rather than a hidden penalty.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Beneficial releases' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: with no release the card shows an empty state only - no neutral suppression factor is ever displayed',
    );
    await expect(office.getByText(/neutral factor/i)).toBeVisible();
  });

  test('Non-target guilds are not shown as suppressed.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Beneficial releases' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no per-guild suppression readout at all, so non-target guilds are neither shown nor explicitly left unsuppressed',
    );
    await expect(office.getByText(/non-target/i)).toBeVisible();
  });

  test('The greenhouse release shows its own count and effect, or an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Beneficial releases' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no greenhouse bench card for under-cover releases, so no count, effect or unavailable state is shown',
    );
    await expect(
      office.getByRole('region', { name: 'Greenhouse bench' }),
    ).toBeVisible();
  });

  test('The season comparison shows timely, mistimed, repeated and omitted releases on the same axes.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Beneficial releases' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no season comparison of release strategies exists on the pest desk',
    );
    await expect(
      office.getByRole('region', { name: 'Season comparison' }),
    ).toBeVisible();
  });

  test('The release dialog uses pickers for field and beneficial, and a non-matching species is listed with its reason, never silently hidden.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Beneficial releases' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no release dialog with field and beneficial pickers, and no listed non-matching species with its reason',
    );
    await expect(
      office.getByRole('combobox', { name: /beneficial/i }),
    ).toBeVisible();
  });

  test('The release receipt - species, field, cost, factor, expiry - stays in the dialog until dismissed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Beneficial releases' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no release can be bought, so there is no receipt with species, field, cost, factor and expiry',
    );
    await expect(
      office.getByRole('region', { name: 'Release receipt' }),
    ).toBeVisible();
  });

  test('Suppression is labelled a factor under current pressure, not a guarantee.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Beneficial releases' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no suppression number is shown, so it is never labelled a factor rather than a guarantee',
    );
    await expect(
      office.getByText(/factor under current pressure/i),
    ).toBeVisible();
  });

  test('An unpublished persistence shows "not tracked", never zero days.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Beneficial releases' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no persistence value at all, so the not-tracked state is never distinguished from zero days',
    );
    await expect(office.getByText(/not tracked/i)).toBeVisible();
  });

  test('At 360 px the catalog and release dialog have no horizontal overflow, and axe reports no serious or critical violation.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no Beneficials tab, catalog or release dialog - only the pest desk can be scanned',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('tab', { name: 'Beneficials' }),
    ).toBeVisible();
  });
});
