import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Species-chore steward farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Animals desk with a Chore board; the
 * Species card per herd; the brooder and litter panels; the egg basket; the
 * guardian-dog walk card; the predation opt-in; the season summary.
 *
 * Analysis (Partially supported): the Animals desk has a Species chores card
 * driven by the engine's due list with a one-click chore action, the herd page
 * has egg, protection and litter panels, but there is no registration action,
 * no brooder or litter-condition panel, no interval/cost/effect on a chore
 * row, and the predation opt-in is not reachable from Guided Farm.
 *
 * Results (prompt_results/agent-readiness-v6/species-chore-steward-farmer):
 * partially functional; findings 1 high, 1 medium, 2 low - mortality_pickup is
 * a paid no-op (F1), chore intervals are advisory at execution (F2), the
 * collect_eggs description contradicts the handler (F3) and the egg warm
 * storage haircut is unreachable for unplaced lots (F4); the prior guardian-dog
 * control finding no longer reproduces.
 */
const prompt = loadPrompt('scenario-prompts/76-species-chore-steward-farmer.md');

/** The farm office with the Animals desk open. */
async function animalsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the first herd's page; it renders inside the office dialog. */
async function herdPage(page: Page): Promise<Locator> {
  const office = await animalsDesk(page);
  await office
    .getByRole('button', { name: /Open herd page for/ })
    .first()
    .click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every eligible species can be registered for free, and a repeat registration is explained.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    // The chore board exists, but the empty state has no register button.
    await expect(office.getByText('Species chores').first()).toBeVisible();
    test.fail(
      true,
      'gap: stage 2 is functional engine-side (registration is free, species-gated, a repeat returns PRECONDITION_FAILED, and the first chore registers implicitly), but the Species chores card has no register action, no fee line and no "already registered" message - register_species_detail is a tool with no catalog verb',
    );
    await expect(office.getByText(/already registered/i).first()).toBeVisible();
  });

  test('Each chore shows its interval, next due day, cost and effect before it is done.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Species chores').first()).toBeVisible();
    test.fail(
      true,
      'gap: F2 (Medium) - a chore row shows only severity, a message and a due day - never its interval, cost or effect before it is done (e.g. check_brooder 900 c / 7 days / +1 health, manage_litter 1400 c / 14 days / +2, parasite_check 1800 c / 45 days / +3)',
    );
    await expect(office.getByText(/interval/i).first()).toBeVisible();
  });

  test('A duplicate same-day chore is rejected without a charge.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Species chores').first()).toBeVisible();
    test.fail(
      true,
      'gap: F2 (Medium) - the engine rejects only the same chore in the same day and phase (collect_eggs alone has a same-day guard) and never enforces intervalDays, so a chore can be repeated every phase and paid again; the row never says "done today, next in N days" and the UI shows no next day or no-charge reassurance',
    );
    await expect(office.getByText(/not due yet|next in \d+ day/i).first()).toBeVisible();
  });

  test('A chore that only records a stamp is labelled record-only.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Species chores').first()).toBeVisible();
    test.fail(
      true,
      'gap: F1 (High) - mortality_pickup charges 1,200 cents and writes a stamp that no consumer reads, while chore rows never say what consumes their stamp (litter -> condition, eggs -> basket, hoof -> health note), so a record-only chore is not labelled as one',
    );
    await expect(office.getByText(/record.only/i).first()).toBeVisible();
  });

  test('Missed chores produce an observable notice and any neglect penalty on both owner-run and crewed farms.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Night pass is farm-level so owner-run and crewed farms share it, but missed chores have no notice or neglect penalty readout, rows keep engine order instead of overdue first, and nothing distinguishes an owner-run farm from a crewed one',
    );
    await expect(office.getByText(/neglect penalty/i).first()).toBeVisible();
  });

  test('The guardian-dog walk and predation management are shown as separate effects on risk.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(
      office.getByRole('tablist', { name: 'Herd page sections' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the walk stamp is consumed by assignedGuardianReduction (the prior filtered-control finding no longer reproduces) and buying a dog does not create its predation seam, but there is no guardian-dog walk card and no predation opt-in, so the walk and management are never shown as separate effects - the protection percent does not say what produced it',
    );
    await expect(
      office.getByRole('region', { name: 'Protection' }),
    ).toBeVisible();
    await expect(office.getByText(/predation management/i).first()).toBeVisible();
  });

  test('The season summary separates technical support from economic viability.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board').first()).toBeVisible();
    test.fail(
      true,
      'gap: stage 7 leaves economic viability not established (no 365-day run), and the Animals desk has no chore season summary separating technical support from economic viability',
    );
    await expect(
      office.getByRole('region', { name: /season summary/i }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or species id appears on the chore board; herds are chosen from a labelled picker.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Species chores').first()).toBeVisible();
    test.fail(
      true,
      'gap: the chore board has no herd picker - chores are a flat projection, and a chore with no catalog action prints its enabling tool name as "Next step" instead of a labelled choice',
    );
    await expect(office.getByRole('combobox', { name: /herd/i })).toBeVisible();
  });

  test('Brooder warmth is bounded, unit-labelled and defaulted inside the safe band, with the current temperature beside it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Lifecycle' }).click();
    // The poultry lifecycle panel exists, but it has no brooder readout.
    await expect(
      office.getByRole('region', { name: 'Poultry lifecycle' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no brooder panel - the persisted brooder temperature and its 24-35 C safe band are shown nowhere, and the chore is a single call with no warmth control (check_brooder writes max(20, 33 - age), which for a purchased layer is below the 24 C minimum - SC-01)',
    );
    await expect(
      office.getByRole('spinbutton', { name: /°c|temperature|warmth/i }),
    ).toBeVisible();
  });

  test('A not-due or already-registered action is disabled with its reason and next day on its face.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Species chores').first()).toBeVisible();
    test.fail(
      true,
      'gap: the chore button is only disabled when the whole action is unavailable - it never carries "not due" (intervals are not enforced at execution, F2) or "already registered" with the next day on its face',
    );
    await expect(office.getByText(/next due/i).first()).toBeVisible();
  });

  test('The review shows cost, labour, interval reset and effect before commitment, and each chore ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Species chores').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no chore review stage and no in-dialog receipt (seal, chore, herd, cost, state change, next due day) restating cost, labour, interval reset and the state change',
    );
    await expect(office.getByRole('button', { name: 'Review' })).toBeVisible();
  });

  test('At 360 px the board has no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape closes with focus returned to the chore row.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no chore row dialog to open and close, so Escape cannot return focus to a chore row',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: /chore board/i }),
    ).toBeVisible();
  });
});
