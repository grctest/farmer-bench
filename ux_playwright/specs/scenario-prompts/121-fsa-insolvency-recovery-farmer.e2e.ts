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
 * FSA insolvency-recovery farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Distress card on the Finance desk; an FSA
 * readout with obligations and election day; a Settlement screen with
 * Priority, Recovery, Discharge and Recap tabs; a persistent terminal banner;
 * journal lines and inbox notices.
 *
 * Analysis (Partially supported): an Emergency credit card with a distress
 * reason and a solvency-status verb exists on the Finance desk, the Settlement
 * desk already has Priority, Recovery, Discharge and Recap tabs fed by real
 * records, and the engine computes a terminal settlement, but there is no FSA
 * readout, no trigger checklist with evidence, no typed-confirmation
 * settlement flow, no terminal banner and no recap of decisive days after a
 * settlement.
 */
const prompt = loadPrompt('scenario-prompts/121-fsa-insolvency-recovery-farmer.md');

/** The farm office dialog opened on a desk tab. */
async function officeOn(page: Page, tab: string): Promise<Locator> {
  await openOffice(page, tab);
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** The Settlement desk opened on one of its sections. */
async function settlementTab(page: Page, tab: string): Promise<Locator> {
  const office = await officeOn(page, 'Settlement');
  await office.getByRole('tab', { name: tab, exact: true }).click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The trigger checklist names each condition, its status and its evidence.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Money');
    await expect(office.getByText('Emergency credit', { exact: true })).toBeVisible();
    // Honest today: the credit panel says it only appears when cash is short.
    await expect(
      office.getByText(/This option appears only when cash is short/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the trigger conditions are never listed - only one distressReason string exists in the credit slice, with no per-condition status or evidence',
    );
    await expect(office.getByText(/trigger checklist/i)).toBeVisible();
  });

  test('The priority waterfall orders secured, FSA and unsecured claims with amounts.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await settlementTab(page, 'Priority');
    await expect(
      office.getByRole('tab', { name: 'Priority' }),
    ).toHaveAttribute('aria-selected', 'true');
    // Honest today: no insolvency event, so the tab says so instead of
    // inventing an order.
    await expect(
      office.getByText(
        'Priority order is not reported until an insolvency event exists.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no insolvency event exists on the opening farm, so the secured, FSA and unsecured waterfall with claimed and paid amounts never renders',
    );
    await expect(
      office.getByRole('list', { name: 'Liquidation priority' }),
    ).toBeVisible();
  });

  test('The settlement preview states that the run will end and shows an estimated recovery labelled as an estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await settlementTab(page, 'Recovery');
    await expect(
      office.getByRole('tablist', { name: 'Settlement sections' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no settlement verb and no typed-confirmation dialog, so nothing states "this ends the run" or shows an estimated recovery range before commitment',
    );
    await expect(office.getByText(/this ends the run/i)).toBeVisible();
    await expect(office.getByText(/estimated?/i).first()).toBeVisible();
  });

  test('Exactly one settlement posts; a second attempt is refused with a link to the receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await settlementTab(page, 'Tickets');
    await expect(office.getByRole('tab', { name: 'Tickets' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    test.fail(
      true,
      'gap: no settlement tool is exposed, so there is no posting to be refused and no receipt to link a second attempt to',
    );
    await expect(office.getByText(/already been posted/i)).toBeVisible();
    await expect(office.getByRole('link', { name: /receipt/i })).toBeVisible();
  });

  test('After settlement, every action returns the terminal state and the banner stays visible.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await settlementTab(page, 'Recap');
    await expect(
      office.getByRole('tablist', { name: 'Settlement sections' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no terminal settlement exists on the opening farm, there is no terminal banner component, and no action returns the terminal state',
    );
    await expect(office.getByText(/This run has ended/)).toBeVisible();
  });

  test('The receipt separates recovery, priority payments, discharge and ending cash.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await settlementTab(page, 'Discharge');
    // Honest today: the discharge plan is empty until a settlement posts.
    await expect(
      office.getByText(
        'No discharge steps are reported until a settlement is posted.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no settlement receipt separating recovery, priority payments, discharge and ending cash',
    );
    await expect(office.getByText(/ending cash/i)).toBeVisible();
  });

  test('The recap is plain-language, dated and non-judgemental.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await settlementTab(page, 'Recap');
    await expect(
      office.getByText(
        'No settlement recap is available until obligations or resources are reported.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the recap is an obligations/resources summary, not a dated timeline of decisive days with a non-judgemental "what would have changed it"',
    );
    await expect(office.getByText(/what would have changed/i)).toBeVisible();
  });

  test('Any settlement step with no engine tool shows an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await settlementTab(page, 'Tickets');
    // The desk is honest that no settlement action is available right now.
    await expect(
      office.getByText(/No settlement actions are available now/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the unavailable state names no missing capability - it says no action is available "now", not which settlement step has no engine tool',
    );
    await expect(office.getByText(/not available in this build/i)).toBeVisible();
  });

  test('No raw tool name, JSON or obligation id appears on a player surface; obligation pickers show human names with amount and class.', async ({
    page,
  }) => {
    await startFarm(page);
    await officeOn(page, 'Settlement');
    await plainLanguage(page);
    test.fail(
      true,
      'gap: no obligation picker exists with a human name, amount and class - raw record ids are the only identity in the settlement panels',
    );
    await expect(page.getByText(/secured/i).first()).toBeVisible();
    await expect(page.getByText(/unsecured/i).first()).toBeVisible();
  });

  test('Every money figure is unit-labelled ($) with tabular figures, and the recovery range stays labelled an estimate until the settlement posts.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await settlementTab(page, 'Recovery');
    await expect(office.getByText(/\$[\d,.]+/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the recovery tab shows no estimate range label and no settled figure beside it - the range-versus-settled distinction does not exist',
    );
    await expect(office.getByText(/estimate/i).first()).toBeVisible();
  });

  test('The settlement dialog shows current state (trigger checklist, priority pool) next to the choice, the deal before commitment, and ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await settlementTab(page, 'Priority');
    await expect(
      office.getByRole('tablist', { name: 'Settlement sections' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no settlement dialog, so the trigger checklist and priority pool never sit beside the choice and no in-dialog receipt exists',
    );
    await expect(office.getByText(/priority pool/i)).toBeVisible();
  });

  test('The Settlement screen is reachable at 360 px with no horizontal overflow, axe-clean, and the confirmation field has no default value.', async ({
    page,
  }) => {
    await startFarm(page);
    await settlementTab(page, 'Priority');
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no confirmation field at all (no settlement verb), and the Settlement desk has not been shown axe-clean',
    );
    await axeClean(page, { dialog: true });
    await expect(page.getByLabel(/confirmation/i)).toHaveValue('');
  });

  test('A test names the behaviour: a second settlement attempt is refused with a link to the receipt, and the waterfall orders secured, FSA and unsecured with amounts.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await settlementTab(page, 'Priority');
    await expect(
      office.getByText(
        'Priority order is not reported until an insolvency event exists.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no settlement has posted, so the second-attempt refusal cannot be named, and the waterfall with secured, FSA and unsecured bands is empty',
    );
    await expect(office.getByText(/already been posted/i)).toBeVisible();
    await expect(office.getByText(/secured/i).first()).toBeVisible();
  });
});
