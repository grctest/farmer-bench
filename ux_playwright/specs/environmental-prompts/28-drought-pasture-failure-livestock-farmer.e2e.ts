import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Drought pasture failure livestock farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Animals desk drought banner, the Pasture
 * and Water cards, the Feed reserves panel, the Disaster aid panel, Drought
 * event cards, and the season recap.
 *
 * Analysis (Partially supported): a drought event really exists and feeds
 * pasture, water-source and forage maths, and the dashboard already has a
 * drought gauge, herd reserve meters, a pasture board and a Disaster desk with
 * recovery ledgers, but there is no drought banner, no pasture-growth card, no
 * per-head multiplier line, and no aid application, pending or rejected state
 * on the surface where the player feels the drought.
 */
const prompt = loadPrompt('environmental-prompts/28-drought-pasture-failure-livestock-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The drought banner shows event status, the per-head water multiplier and pasture state together.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Water desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the declared drought event is never named as a banner, the 1.5x per-head water need is engine-only, and two drought readings can disagree (climate regime vs declared event) with no source label',
    );
    await expect(office.getByText(/water multiplier/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Pasture failure is visible as falling growth with grazing days remaining.', async ({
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
      "gap: the rotation board shows rest and forage kg/ha but no 30-day growth trend, and the pasture card publishes no grazing days remaining",
    );
    await expect(office.getByText(/grazing days/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Feed and water cover in days are shown and update after every draw or sale.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    await page.getByRole('button', { name: /Open herd page/ }).first().click();
    await expect(
      page.getByRole('region', { name: 'Reserve meters' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: reserve meters show feed and water days, but ReservesCard on the same page says days of cover are not published - one of them is wrong - and no draw or sale updates them with a plan',
    );
    await expect(page.getByText(/feed cover|water cover/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Aid eligibility, deadline and payout state (estimate, pending, paid, rejected) are shown distinctly.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Aid pools').first()).toBeVisible();
    test.fail(
      true,
      'gap: aid pools show a pool balance, acre cap and documents, but no eligibility verdict, deadline or estimate/pending/paid/rejected payout states (claimed is a boolean)',
    );
    await expect(office.getByText(/expected payout|payout state/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A drought-driven death names feed or water shortage as its cause.', async ({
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
      'gap: herd alerts exist but no mortality line attributes a death to feed or water shortage during a drought (the engine posts HERD_HUNGER_THIRST and HERD_ATTRITION, but the surface does not name them)',
    );
    await expect(office.getByText(/feed or water shortage/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The water-shortfall notice reflects the drought multiplier or states that it is not applied.', async ({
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
      'gap: there is no water-shortfall notice, so it can neither apply the drought multiplier nor say that it is not applied',
    );
    await expect(office.getByText(/water shortfall/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Feed, herd, paddock and aid program are pickers; the draw amount is bounded by the reserve and defaults to the cover gap.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Aid pools').first()).toBeVisible();
    test.fail(
      true,
      'gap: no reserve-draw form exists with feed and herd pickers, and no amount is bounded by the reserve or defaulted to the cover gap',
    );
    await expect(office.getByText(/cover gap/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Cover days before → after appear in every draw, move and sale preview, and on the receipt.', async ({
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
      'gap: no draw, move or sale preview shows cover days before → after, and no receipt repeats them',
    );
    await expect(office.getByText(/before → after/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Aid shows estimate, pending, paid and rejected as distinct states with dates - never a payout that has not settled.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Aid pools').first()).toBeVisible();
    test.fail(
      true,
      'gap: no aid application state machine is rendered - estimate, pending, paid and rejected are not shown with dates, only a posted total in the recovery ledger',
    );
    await expect(office.getByText(/expected settlement date/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The Animals desk at 360 px has no horizontal overflow, and the aid, draw and sale actions are 44 px targets.', async ({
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
      'gap: the aid, draw and sale controls do not exist as drought actions, so their 44 px targets cannot be checked',
    );
    await noOverflow360(page, { dialog: true });
    await expect(
      page.getByRole('button', { name: 'Draw', exact: true }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Axe reports no serious or critical violations with the aid panel open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Aid pools').first()).toBeVisible();
    test.fail(
      true,
      'gap: the aid panel has no dialog or named region of its own to open, so axe cannot be run against the promised surface',
    );
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: /aid/i }),
    ).toBeVisible({ timeout: 2_000 });
  });
});
