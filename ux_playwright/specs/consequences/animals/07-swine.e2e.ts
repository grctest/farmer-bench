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
 * Consequence audit: swine - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Animals desk swine page, the pen card,
 * the sow and farrowing card, the manure and compliance card, the processor
 * queue, and the sale gate.
 *
 * Analysis (Partially supported): a swine herd gets a species-shaped herd page
 * (Home, Feed, Litter, Health, Breeding, Sell, History), the ration-switch
 * card, welfare components, a farm-wide housing gauge, species chores and a
 * real Manure desk with MMP compliance, but pen density, sow and farrowing
 * state, carcass grade before the sale, the processor queue and a pen picker
 * with disease state are not surfaced.
 */
const prompt = loadPrompt('consequences/animals/07-swine.md');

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
  test('Density above the cap is refused and priced in welfare.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    const card = office.getByRole('group', { name: /^Herd / }).first();
    await expect(office.getByText(/Housing capacity/).first()).toBeVisible();
    await expect(card.getByText(/Welfare parts: Space/)).toBeVisible();
    test.fail(
      true,
      'gap: density is only the farm-wide housing gauge - no pen-level used/cap, no one-word band and no welfare price before the refusal',
    );
    await expect(office.getByText(/over cap|roomy|full/i).first()).toBeVisible();
  });

  test('Water and ration gaps progress under clamps and show in the status readout.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    const meters = office.getByRole('region', { name: 'Reserve meters' });
    await expect(
      meters.getByRole('progressbar', { name: 'Water days remaining' }),
    ).toHaveAttribute('aria-valuetext', /0 d/);
    await office.getByRole('tab', { name: 'Feed' }).click();
    await expect(office.getByRole('region', { name: 'Ration', exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no clamp or debt readout is published for the water and ration gap; the status readout names neither the clamp nor its bound',
    );
    await expect(office.getByText(/clamp/i).first()).toBeVisible();
  });

  test('Disease spreads pen-to-pen through shared workers and water, and quarantine blocks sale.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Sell' }).click();
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    // Quarantine is a first-class gate row.
    await expect(gate.getByText('Quarantine', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the pen-to-pen contact chain (shared workers, water) has no panel, and a quarantined herd cannot be shown blocking the sale because the opening herd is not quarantined',
    );
    await expect(office.getByText(/pen-to-pen/i)).toBeVisible();
  });

  test('Piglet loss is caused by cold-wet or crushing, not at random.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByText('Herd page').first()).toBeVisible();
    test.fail(
      true,
      'gap: cold-wet and crushing have no cause card and no mortality attribution; the newborn and bedding rows are bare values',
    );
    await expect(office.getByText(/cold-wet/i).first()).toBeVisible();
    await expect(office.getByText(/crush/i).first()).toBeVisible();
  });

  test('A withdrawn or sick pig is condemned or refused at every outlet.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Sell' }).click();
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    await expect(gate.getByText('Treatment withdrawal', { exact: true })).toBeVisible();
    await expect(gate.getByText('Blocked').first()).toBeVisible();
    await expect(gate.getByText(/blocks this sale/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no outlet list, so "condemned or refused at every outlet" is not shown; only the herd-level withdrawal block exists',
    );
    await expect(office.getByRole('region', { name: /outlets/i })).toBeVisible();
  });

  test('Manure deadlines and fines are visible before they post.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const manure = page.getByRole('dialog', { name: 'Farm office' });
    await expect(manure.getByText('Manure desk').first()).toBeVisible();
    // Waste duties are counted before a penalty can post, and the history is
    // kept beside them.
    await expect(manure.getByText(/Open waste duties/)).toBeVisible();
    await expect(manure.getByText(/Due soon/)).toBeVisible();
    await expect(manure.getByText('PENALTY HISTORY')).toBeVisible();
    await expect(
      manure.getByText(/No penalty notices in the inbox window/),
    ).toBeVisible();
  });

  test('The carcass grade persists across relabel and retry.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByText('Herd page').first()).toBeVisible();
    test.fail(
      true,
      'gap: swineCarcassGradeForHerd is never shown and no grade record survives a relabel or retry in the UI',
    );
    await expect(office.getByText(/grade/i).first()).toBeVisible();
    await expect(office.getByText(/relabel/i)).toBeVisible();
  });

  test('The pen picker shows health and quarantine, and manure spread is bounded by storage with the deadline and fine visible.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    const card = office.getByRole('group', { name: /^Herd / }).first();
    await expect(card.getByText(/Welfare good/)).toBeVisible();
    await expect(card.getByText('Care', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the pen picker carries no health or quarantine chip, and the manure spread form is not linked to the pen or bounded by storage on this surface',
    );
    await expect(
      office.getByRole('combobox', { name: /pen/i }),
    ).toBeVisible();
    await expect(office.getByText(/bounded by storage/i)).toBeVisible();
  });

  test('Sow and piglet actions default to the litter and gestation state and never ask for a typed id.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    // The opening flock has no Breeding tab; the herd page never asks for a
    // typed sow id on any of its tabs.
    await expect(office.getByText('Herd page').first()).toBeVisible();
    await expect(office.getByRole('textbox', { name: /sow id/i })).toHaveCount(0);
    await expect(office.getByRole('combobox', { name: /sow id/i })).toHaveCount(0);
    test.fail(
      true,
      'gap: the Litter tab prints that the herd observation carries no sow calendar, so gestation and the farrowing window are not published even though the sow interval exists in the engine',
    );
    await expect(office.getByText(/gestation/i)).toBeVisible();
    await expect(office.getByText(/farrowing/i)).toBeVisible();
  });

  test('The delivery receipt shows kg, grade, welfare floor and cash; a capacity overflow is named in words.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Feed' }).click();
    await office.getByRole('button', { name: 'Feed herd' }).click();
    const action = page.getByRole('dialog').last();
    await action.getByRole('button', { name: 'Review' }).click();
    // The review does answer with a coded refusal.
    await expect(action.getByText(/That did not go through/)).toBeVisible();
    await expect(action.getByText(/Code: /)).toBeVisible();
    test.fail(
      true,
      'gap: there is no delivery receipt with kg, grade, welfare floor and cash after, and no capacity overflow message in words',
    );
    await expect(action.getByText(/welfare floor/i)).toBeVisible();
    await expect(action.getByText(/cash after/i)).toBeVisible();
    await expect(action.getByText(/capacity/i)).toBeVisible();
  });

  test('The swine page at 360 px has no horizontal overflow and 44 px action targets.', async ({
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
      'gap: action buttons are size="sm" at 28 px, below the 44 px target',
    );
    expect(short, 'every visible action target is at least 44 px').toEqual([]);
  });

  test('Axe reports no serious/critical violations with the manure and sale dialogs open.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Sell' }).click();
    test.fail(
      true,
      'gap: the surface has serious axe violations (color-contrast) and the manure dialog is not reachable from the herd page; the Manure desk is a separate office tab with no swine-pen linkage',
    );
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('button', { name: /manure/i }).first(),
    ).toBeVisible();
  });
});
