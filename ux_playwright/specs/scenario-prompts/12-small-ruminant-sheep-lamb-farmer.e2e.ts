import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Sheep / small-ruminant farmer (wool and lamb) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Sheep card on the farmstead map; a Flock
 * screen with Home, Feed, Health, Wool, Pasture, Predation, Sell and History
 * tabs; suggestion cards ("Shearing is due in 6 days - book the shed");
 * journal lines, inbox results and the chore list.
 *
 * Analysis (Partially supported): a sheep herd page already carries Home,
 * Feed, Wool, Grazing, Health, Breeding, Sell and History tabs, a wool readout
 * with an annual-clip gate, herd-work drenching with resistance, pasture
 * rotation and guardian-dog protection, but the shearing and drench dialogs
 * are generic forms, the Sell tab has no wool or lamb ticket, the Protection
 * panel belongs only to the guardian herd, and no season recap of fleece,
 * lamb crop and cost exists.
 *
 * Results (prompt_results/agent-readiness-v6/small-ruminant-sheep-lamb-farmer):
 * overall Partially functional; findings 0 critical, 0 high, 1 medium, 0 low
 * (F12-03); species chores, routine procedures, grazing, predation, the wool
 * clip and the sale gate are registered and wired with live callers, while the
 * direct drench path bypasses the catalog product/species rules, uses a
 * literal 48-tick withdrawal and has no once-guard (F12-03).
 */
const prompt = loadPrompt('scenario-prompts/12-small-ruminant-sheep-lamb-farmer.md');

/** The farm office with the Animals desk open. */
async function animalsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the first herd's page and one of its tabs. */
async function herdTab(page: Page, tab: string): Promise<Locator> {
  const office = await animalsDesk(page);
  await office
    .getByRole('button', { name: /Open herd page for/ })
    .first()
    .click();
  await office.getByRole('tab', { name: tab, exact: true }).click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Shearing shows the annual gate and creates one wool lot with a grade.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdTab(page, 'Home');
    await expect(office.getByText('Herd page').first()).toBeVisible();
    test.fail(
      true,
      'gap: the opening flock is a layer herd with no Wool tab; the sheep Wool panel shows the annual clip gate but no shearing date, clip weight or wool-lot link, and a second clip is refused only with ALREADY_SHEARED after submit',
    );
    await expect(office.getByText(/Already shorn this year/i)).toBeVisible();
  });

  test('A drench shows the FEC evidence, the withdrawal and the resistance cost.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdTab(page, 'Health');
    // Withdrawal clocks are a real section of the health tab.
    await expect(
      office.getByRole('region', { name: 'Withdrawal clocks' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the drench dialog is a generic husbandry form - it shows no FEC egg count as evidence, no resistance cost and no withdrawal days before commit; resistance lives on a separate herd-work card; F12-03: the direct manage_livestock drench accepts any product string, hard-codes a 48-tick withdrawal shorter than the catalog default, and can double-treat after a mustered session',
    );
    await expect(office.getByText(/no egg count recorded/i)).toBeVisible();
  });

  test('Pasture shows rest days, residual height and stocking density before grazing.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Pasture', { exact: true }).first()).toBeVisible();
    // Honest today: it says there is no pasture or lists what is assigned.
    await expect(
      office.getByText(/No pasture on the farm yet|AUM capacity/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Grazing tab says the herd row carries no paddock id, and the Pasture card publishes capacity and reserves but no rest days, residual height or stocking density before a move',
    );
    await expect(office.getByText(/residual height/i)).toBeVisible();
  });

  test('A predator control shows permits, decay and the paddock it protects.', async ({
    page,
  }) => {
    await startFarm(page);
    await animalsDesk(page);
    test.fail(
      true,
      'gap: the Protection panel is only reachable on a guardian herd, so the sheep flock never shows predator risk, permits, control decay or the paddock a control protects',
    );
    await expect(page.getByText(/permits/i).first()).toBeVisible();
  });

  test('A guardian dog is assigned to a specific mob and that assignment is visible.', async ({
    page,
  }) => {
    await startFarm(page);
    await animalsDesk(page);
    test.fail(
      true,
      'gap: there is no guardian dog in the opening run and no dog-to-mob assignment on the flock page - the dog card exists only on the dog\'s own protection tab',
    );
    await expect(page.getByText(/assigned to/i).first()).toBeVisible();
  });

  test('A copper-bearing mineral is flagged as unsafe for sheep before it is fed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdTab(page, 'Health');
    // The mineral safety panel is rendered for every herd, with its band.
    const minerals = office.getByRole('region', { name: 'Mineral safety' });
    await expect(minerals).toBeVisible();
    await expect(
      minerals.getByText(/Copper|Not published/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: copper is a band with a toxic threshold, but no pre-feed check flags a copper-bearing mineral as unsafe for sheep (the opening herd is a layer, and no fed-mineral preview exists)',
    );
    await expect(minerals.getByText(/unsafe|toxic to sheep/i).first()).toBeVisible();
  });

  test('Every sale outlet applies the same withdrawal, standstill and movement gate.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdTab(page, 'Sell');
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    await expect(gate).toBeVisible();
    for (const check of [
      'Movement standstill',
      'Quarantine',
      'Treatment withdrawal',
      'Movement certificate',
      'Traceability',
      'Buyer test',
    ]) {
      await expect(gate.getByText(check, { exact: true })).toBeVisible();
    }
  });

  test('No raw tool name, JSON or lot/animal id appears on a player surface; mob, paddock and dog pickers show human names with head counts.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdTab(page, 'Home');
    await plainLanguage(page);
    await expect(office.getByText('Herd page').first()).toBeVisible();
    test.fail(
      true,
      'gap: mob, paddock and dog pickers do not exist; the herd is addressed by its id and the only picker is a generic herd select',
    );
    await expect(office.getByText(/\d+ ewes/).first()).toBeVisible();
  });

  test('Every quantity (head, mL, cm, days) is bounded, unit-labelled and defaulted from the suggested mob, product or paddock; an absent FEC or heat-relief reading is shown as "not measured", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdTab(page, 'Health');
    await expect(office.getByText(/day\(s\)/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no quantity control shows a unit chip and a suggested default, and a missing FEC or heat-relief reading is not printed as "not measured"',
    );
    await expect(office.getByText(/not measured/i).first()).toBeVisible();
  });

  test('The drench and sale dialogs show current state (resistance meter, withdrawal days, gate) next to the choice and the full deal before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdTab(page, 'Sell');
    await expect(
      office.getByRole('region', { name: 'Sale gate' }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the sale and drench dialogs are generic forms - the resistance meter and withdrawal days sit on other cards, and no full deal block precedes commitment',
    );
    await expect(office.getByText(/resistance meter/i)).toBeVisible();
  });

  test('Each action ends in an in-dialog receipt, and the Flock screen is reachable at 360 px with no horizontal overflow and axe-clean.', async ({
    page,
  }) => {
    await startFarm(page);
    await herdTab(page, 'Feed');
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no Flock screen with its own tabs, and the action receipts are generic - there is no sheep receipt with ewes shorn, kg of wool and lots created; the herd page has not been shown axe-clean',
    );
    await axeClean(page, { dialog: true });
    await expect(page.getByText(/View the lot/i)).toBeVisible();
  });

  test('A test names the behaviour: the annual shearing gate refusing a second clip, and the drench dialog showing FEC evidence, withdrawal and resistance cost.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdTab(page, 'Health');
    await expect(
      office.getByRole('region', { name: 'Withdrawal clocks' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: neither the annual shearing gate nor a drench dialog with FEC evidence, withdrawal and resistance cost exists on this flock page; F12-03 leaves the direct drench path outside the mustered session rules',
    );
    await expect(office.getByText(/second clip/i)).toBeVisible();
  });
});
