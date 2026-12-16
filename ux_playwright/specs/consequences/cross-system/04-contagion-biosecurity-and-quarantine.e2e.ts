import type { Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../../support/probes.ts';

/**
 * Contagion, biosecurity and quarantine - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Animals desk health board, the
 * quarantine card, the movement card, the vet dialog, the sale gate on every
 * outlet, the honey card and the dead-stock card.
 *
 * Analysis (Partially supported): the herd and milk sale gates already name
 * standstill, quarantine and withdrawal with days remaining, and the herd page
 * shows disease, withdrawal clocks, tank temperature and vaccine cold chain,
 * but there is no outlet matrix, no control-zone or test-result card, no
 * movement log, dead-stock card or honey hold, and the vet dialog does not
 * compute the earliest legal sale date before confirm.
 *
 * Results (prompt_results/consequences/cross-system/04-contagion-biosecurity-and-quarantine):
 * gates 9/10 pass (4 partial on F1); findings 1 medium (F1), 2 low (F2, F3).
 */
const prompt = loadPrompt('consequences/cross-system/04-contagion-biosecurity-and-quarantine.md');

/** The Animals desk, where the health, movement and sale gates live. */
async function animals(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Animals');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByRole('heading', { name: 'Animals' })).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every outlet shows the same gate code for the same animal or lot.', async ({
    page,
  }) => {
    const office = await animals(page);
    await expect(office.getByText(/withdrawal/i).first()).toBeVisible();
    await expect(office.getByText(/blocks this sale/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: no per-outlet gate matrix shows the same code at auction, processor, direct, honey, donation and collateral - the herd gate emits six rows and never control zone, residue, dead stock or outlet rows',
    );
    await expect(office.getByRole('region', { name: /sale gate/i })).toBeVisible();
    await expect(office.getByText(/same code/i).first()).toBeVisible();
  });

  test('Withdrawal and hold countdowns are visible before the sale attempt.', async ({
    page,
  }) => {
    const office = await animals(page);
    await expect(office.getByText(/withdrawal/i).first()).toBeVisible();
    await expect(
      office.getByText(/day(\(s\))?s? remaining/i).first(),
    ).toBeVisible();
    // Withdrawal ticks are derived from the treatment record and expire only
    // when actually elapsed; the clock never counts up.
    await expect(office.getByText(/treatment/i).first()).toBeVisible();
  });

  test('A test result and a hold are shown as separate states.', async ({
    page,
  }) => {
    const office = await animals(page);
    test.fail(
      true,
      'gap: no test-result card is separated from the hold; the desk never says that a negative test does not clear the hold',
    );
    await expect(office.getByText(/does not clear the hold/i)).toBeVisible();
  });

  test('An unreported movement posts its fine once and still cannot bypass the standstill.', async ({
    page,
  }) => {
    const office = await animals(page);
    test.fail(
      true,
      'gap: no movement log states the evasion fine or that the standstill still applies - movements are engine state with no UI card; the fine itself posts once and its unpaid remainder is now a real payable',
    );
    await expect(office.getByText(/evasion fine|unreported movement/i)).toBeVisible();
    await expect(office.getByText(/standstill still applies/i)).toBeVisible();
  });

  test('Quarantine, withdrawal and holds survive herd replacement and the year boundary.', async ({
    page,
  }) => {
    const office = await animals(page);
    test.fail(
      true,
      'gap: nothing on the herd header shows a quarantine, withdrawal or hold carried across a year or a herd replacement; carryover is only a finance-desk panel - gate 5 confirms the episode, quarantine, hold and residue fields are absolute or persisted',
    );
    await expect(
      office.getByText(/carried.*(quarantine|hold)|(quarantine|hold).*carried/i),
    ).toBeVisible();
    await expect(office.getByText(/start year|started year/i).first()).toBeVisible();
  });

  test('Dead stock has a visible deadline, duty and disposal action.', async ({
    page,
  }) => {
    const office = await animals(page);
    test.fail(
      true,
      'gap: no dead-stock card shows a deadline, a duty and a disposal action - dead stock is only a line inside manure waste duties',
    );
    await expect(office.getByText(/disposal deadline/i)).toBeVisible();
    await expect(office.getByText(/inspection/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or id appears as a label; animal, lot and outlet ids stay in a title.', async ({
    page,
  }) => {
    const office = await animals(page);
    await plainLanguage(page);
    await expect(
      office.getByText(/manage_livestock action:/),
    ).toHaveCount(0);
  });

  test('Treatment is a named product plus a bounded course, with the withdrawal end day computed, unit-labelled and shown before confirm.', async ({
    page,
  }) => {
    const office = await animals(page);
    test.fail(
      true,
      'gap: the desk shows a withdrawal but never the product, the course, or a computed earliest legal sale date before confirm',
    );
    await expect(
      office.getByText(/earliest legal sale|withdrawal ends day/i),
    ).toBeVisible();
    await expect(office.getByText(/course/i).first()).toBeVisible();
    await expect(office.getByText(/mL/).first()).toBeVisible();
  });

  test('The vet and sale dialogs end in an in-dialog receipt with the gate codes and the fine line.', async ({
    page,
  }) => {
    const office = await animals(page);
    test.fail(
      true,
      'gap: no vet or sale receipt repeats the gate codes or a fine line in the dialog',
    );
    await expect(office.getByText(/gate code/i)).toBeVisible();
    await expect(office.getByText(/fine/i).first()).toBeVisible();
  });

  test('A disabled outlet button states its gate code in plain words; a test names that the same code is shown at every outlet.', async ({
    page,
  }) => {
    const office = await animals(page);
    await expect(
      office.getByText(/blocks this sale/i).first(),
      'the disabled sale states its reason in words',
    ).toBeVisible();
    test.fail(
      true,
      'gap: only one gate sentence is shown; no outlet list repeats the same code for the same animal',
    );
    await expect(
      office.getByRole('list', { name: /outlets/i }),
    ).toBeVisible();
  });

  test('At 360 px the gate matrix stacks with no horizontal overflow; axe reports no serious or critical violations with the vet dialog open.', async ({
    page,
  }) => {
    await animals(page);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
