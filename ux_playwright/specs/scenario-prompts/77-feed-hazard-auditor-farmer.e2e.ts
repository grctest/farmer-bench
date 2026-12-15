import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Feed-hazard auditor farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Animals desk with a Feed-safety board;
 * the active-lot card; the hazard refusal card; the health board; the storage
 * risk panel; the recovery drawer; the season summary.
 */
const prompt = loadPrompt('scenario-prompts/77-feed-hazard-auditor-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The active-lot assay is visible before any feed is confirmed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no active-lot card and no assay readout on the Animals desk before a feed is confirmed',
    );
    await expect(
      office.getByRole('region', { name: /active lot/i }),
    ).toBeVisible();
  });

  test('A risky lot is refused with a named hazard, assay values, unchanged state and enabling tools.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no hazard refusal card, so a refusal names no hazard or assay values, shows no unchanged state and offers no enabling tools',
    );
    await expect(office.getByText(/nothing was fed/i).first()).toBeVisible();
  });

  test('A caller mold label can never erase an assay-derived hazard.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board').first()).toBeVisible();
    test.fail(
      true,
      'gap: no assay and no caller mold label are shown side by side, so the "assay used" precedence is never stated',
    );
    await expect(office.getByText(/assay used|your label.*assay/i).first()).toBeVisible();
  });

  test('A first-night health and mortality effect is observable before head loss.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board').first()).toBeVisible();
    test.fail(
      true,
      'gap: no feed first-night effect is projected or shown, so condition and mortality cannot be read before head loss',
    );
    await expect(office.getByText(/first.night/i).first()).toBeVisible();
  });

  test('The UI never calls a notice a quarantine unless a real hold exists, and offers the real recovery actions.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no hazard notice at all, so the UI neither says "warning only - no hold" nor offers real recovery actions next to it',
    );
    await expect(office.getByText(/no hold|warning only/i).first()).toBeVisible();
  });

  test('Storage risk is driven by persisted lot state, and the same truth governs feed and sale quality.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Animals desk has no storage risk panel, so persisted lot state never governs feed and sale quality on screen',
    );
    await expect(
      office.getByRole('region', { name: /storage risk/i }),
    ).toBeVisible();
  });

  test('The season summary separates avoided losses from mitigation costs and from technical support.', async ({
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
      'gap: the Animals desk has no feed-safety season summary, so avoided losses, mitigation costs and technical support are never separated',
    );
    await expect(
      office.getByRole('region', { name: /season summary/i }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or lot id appears on the feed sheet; lots are chosen from labelled rows with crop and species fit.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no feed sheet with labelled lot rows, crop or species fit - lots are only storage records with their ids',
    );
    await expect(
      office.getByRole('combobox', { name: /lot/i }),
    ).toBeVisible();
  });

  test('Feed kg is bounded by the lot and ration, unit-labelled and defaulted, with the lot remaining and the cost beside it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no feed kg field, so no bounds, unit, default, lot remaining or cost are shown beside it',
    );
    await expect(office.getByRole('spinbutton', { name: /kg/i })).toBeVisible();
  });

  test('A missing assay value reads "not published", never 0, and the mycotoxin index always shows its scale and band.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board').first()).toBeVisible();
    test.fail(
      true,
      'gap: no assay or mycotoxin index is rendered, so neither the "not published" state nor the scale and band exists',
    );
    await expect(office.getByText(/not published/i).first()).toBeVisible();
    await expect(office.getByText(/mycotoxin/i).first()).toBeVisible();
  });

  test('The review shows lot, kg, assay, cost and the health effect before commitment; a refusal ends with "nothing was fed" and a feed ends with a first-night receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no feed review stage and no feed receipt, so lot, kg, assay, cost and health effect are never restated before commitment',
    );
    await expect(office.getByRole('button', { name: 'Review' })).toBeVisible();
  });

  test('At 360 px the sheet has no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape closes with focus returned to the active-lot card.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no feed sheet or active-lot card to measure at 360 px, axe-scan, or close with Escape and focus return',
    );
    await expect(
      office.getByRole('region', { name: /active lot/i }),
    ).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });
});
