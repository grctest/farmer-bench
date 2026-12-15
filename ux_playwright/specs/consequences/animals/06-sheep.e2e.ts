import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Consequence audit: sheep - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Animals desk sheep page, the pasture and
 * rotation card, the mineral card with its copper risk check, the hoof and
 * parasite card, the wool clip card, the predation card, and the sale gate.
 *
 * Analysis (Partially supported): the sheep herd page has a fleece and copper
 * panel, a rotation board, stocking and reserves cards and a mineral safety
 * card with withdrawal and sale-gate rows, but shearing, wool sale, predation,
 * lameness, parasite score and the copper dry run have no complete player
 * flow.
 */
const prompt = loadPrompt('consequences/animals/06-sheep.md');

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
  test('The mineral card distinguishes sheep-mineral from cattle mineral-mix and prices or blocks the wrong feed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Health' }).click();
    const minerals = office.getByRole('region', { name: 'Mineral safety' });
    await expect(minerals).toBeVisible();
    // The card already names the cattle mix and its copper concentration.
    await expect(minerals.getByText('Cattle mineral copper')).toBeVisible();
    await expect(minerals.getByText(/mg\/kg/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the panel is read-only with one generic mineral projection - it offers no sheep-mineral choice, no cattle mineral-mix warning and no price or block for the wrong feed',
    );
    await expect(minerals.getByText(/sheep mineral/i)).toBeVisible();
    await expect(minerals.getByText(/copper.risky|blocks? the feed/i)).toBeVisible();
  });

  test('Copper dose stamps and the withdrawal block reach the sale gate.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Health' }).click();
    // The copper withdrawal is published as a clock, in days.
    await expect(
      office.getByText(/Mineral Copper Withdrawal Until Day/).first(),
    ).toBeVisible();
    await office.getByRole('tab', { name: 'Sell' }).click();
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    await expect(gate.getByText('Treatment withdrawal', { exact: true })).toBeVisible();
    await expect(gate.getByText('Blocked').first()).toBeVisible();
    test.fail(
      true,
      'gap: no copper dose stamp count ("3 of 5") or cap remaining reaches the gate; the copper sale-gate row is a separate read-only panel, not part of the ordered gate',
    );
    await expect(gate.getByText(/dose|stamp/i).first()).toBeVisible();
  });

  test('Parasite load rises with grazing and falls with rest, visibly.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    // The rotation board is present and explains its empty state.
    await expect(
      office.getByRole('region', { name: 'Rotation board' }),
    ).toBeVisible();
    await expect(office.getByText(/No paddocks yet/)).toBeVisible();
    test.fail(
      true,
      'gap: the flock page has no parasite score row and the rotation board has no paddock to show grazing gain or rest recovery',
    );
    await expect(office.getByText(/parasite load/i)).toBeVisible();
  });

  test('Lameness is graded and reaches the cull and discount path.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Health' }).click();
    await expect(
      office.getByRole('region', { name: 'Withdrawal clocks' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: lameness is computed by the engine (lamenessScoreForHerd) but has no row in the desk, so no grade reaches a cull or discount path',
    );
    await expect(office.getByText(/lameness/i)).toBeVisible();
  });

  test('A dirty or late clip grades down at every wool outlet and cannot be relabeled.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByText('Herd page').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no wool outlet list and no relabel guard; the fleece grade is shown without its health and fleece-age factors',
    );
    await expect(office.getByText(/wool outlet/i)).toBeVisible();
    await expect(office.getByText(/grade/i).first()).toBeVisible();
  });

  test('Predation losses reduce the saleable lamb count and the guardian assignment is visible.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByText('Herd page').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Protection panel is not in the sheep tab set and no catalog verb assigns a guardian or installs predator control, so neither the loss nor the assignment is visible',
    );
    await expect(
      office.getByRole('region', { name: /protection|predation/i }),
    ).toBeVisible();
    await expect(office.getByText(/guardian/i).first()).toBeVisible();
  });

  test('Records survive the year boundary.', async ({ page }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'History' }).click();
    await expect(
      office.getByRole('region', { name: 'Linked records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: History lists current-session records only; unshorn years, copper stamps, disease and wool lot grade are not carried across the year boundary',
    );
    await expect(
      office.getByRole('region', { name: 'Year boundary' }),
    ).toBeVisible();
  });

  test('The mineral control separates sheep-mineral from cattle mineral-mix, and the copper risk dry run shows the dose against the cap before commit.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await office.getByRole('button', { name: /Assess copper risk for herd/ }).click();
    const action = page.getByRole('dialog').last();
    // The dry-run verb exists and targets the herd without a typed id.
    await expect(
      action.getByRole('heading', { name: /Assess copper risk/i }),
    ).toBeVisible();
    await expect(action.getByLabel('Target')).toContainText('H-001');
    test.fail(
      true,
      'gap: the copper risk check is a generic tool form with no sheep-versus-cattle mineral choice and no dose-against-cap result before commit',
    );
    await expect(action.getByText(/dose/i)).toBeVisible();
    await expect(action.getByText(/cap/i)).toBeVisible();
  });

  test('Paddock, dog, wool lot and buyer fields are pickers with context; no id is typed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await office.getByRole('button', { name: /Assess copper risk for herd/ }).click();
    const action = page.getByRole('dialog').last();
    // The herd itself is a readable picker.
    await expect(action.getByLabel('Target')).toContainText('H-001 · layer');
    test.fail(
      true,
      'gap: no paddock, dog, wool lot or buyer picker exists on the sheep flow, and the herd board still prints raw engine identifiers',
    );
    await expect(action.getByRole('combobox', { name: /paddock/i })).toBeVisible();
    await expect(action.getByRole('combobox', { name: /buyer/i })).toBeVisible();
  });

  test('The shear receipt carries the clip id, grade and kg, and the wool sale receipt the settled price.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByText('Herd page').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Wool tab is read-only - no Shear button, no wool lot picker and no clip receipt with the clip id, grade and kg, and no wool sale receipt',
    );
    await expect(office.getByText(/clip id/i)).toBeVisible();
    await expect(office.getByText(/settled price/i)).toBeVisible();
  });

  test('The sheep page at 360 px has no horizontal overflow and 44 px action targets.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await noOverflow360(page, { dialog: true });
    const short = await office.locator('button:visible').evaluateAll((all) =>
      all
        .map((button) => Math.round(button.getBoundingClientRect().height))
        .filter((height) => height > 0 && height < 44),
    );
    test.fail(
      true,
      'gap: action buttons are size="sm" at 28 px, below the 44 px target for shear and mineral',
    );
    expect(short, 'every visible action target is at least 44 px').toEqual([]);
  });

  test('Axe reports no serious/critical violations with the mineral and wool dialogs open.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await office.getByRole('button', { name: /Assess copper risk for herd/ }).click();
    test.fail(
      true,
      'gap: there is no wool dialog to open; the Wool tab is read-only and not even offered to the opening flock',
    );
    await axeClean(page, { dialog: true });
    await expect(page.getByRole('button', { name: /^Shear/ })).toBeVisible();
  });
});
