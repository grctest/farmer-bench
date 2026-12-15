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
 */
const prompt = loadPrompt('scenario-prompts/121-fsa-insolvency-recovery-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The trigger checklist names each condition, its status and its evidence.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Emergency credit')).toBeVisible();
    test.fail(
      true,
      'gap: there is no Distress card or trigger checklist; the Finance desk only offers the emergency-credit panel and a solvency-status button, with no per-condition status or evidence',
    );
    await expect(office.getByText(/trigger checklist/i)).toBeVisible();
  });

  test('The priority waterfall orders secured, FSA and unsecured claims with amounts.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Priority' }).click();
    // Honest today: no insolvency event, so the tab says so instead of
    // inventing an order.
    await expect(
      office.getByText(
        'Priority order is not reported until an insolvency event exists.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no insolvency event exists on the opening farm, so the Priority tab never renders the secured, FSA and unsecured waterfall with amounts',
    );
    await expect(
      office.getByRole('list', { name: 'Liquidation priority' }),
    ).toBeVisible();
  });

  test('The settlement preview states that the run will end and shows an estimated recovery labelled as an estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('tablist', { name: 'Settlement sections' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no terminal-settlement dialog exists, so nothing states that the run will end or shows an estimated recovery range',
    );
    await expect(office.getByText(/this ends the run/i)).toBeVisible();
  });

  test('Exactly one settlement posts; a second attempt is refused with a link to the receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('tab', { name: 'Tickets' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    test.fail(
      true,
      'gap: there is no settlement action to post once, and no refusal with a link to the receipt after a first settlement',
    );
    await expect(office.getByText(/already been posted/i)).toBeVisible();
  });

  test('After settlement, every action returns the terminal state and the banner stays visible.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('tablist', { name: 'Settlement sections' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no terminal settlement exists on the opening farm, so there is no persistent terminal banner and no action that returns the terminal state',
    );
    await expect(office.getByText(/run has ended/i)).toBeVisible();
  });

  test('The receipt separates recovery, priority payments, discharge and ending cash.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Recovery' }).click();
    await expect(
      office.getByRole('tab', { name: 'Recovery' }),
    ).toHaveAttribute('aria-selected', 'true');
    test.fail(
      true,
      'gap: there is no settlement receipt; the Recovery tab only lists recoverable sources, with no priority payments, discharge and ending cash alongside them',
    );
    await expect(office.getByText(/ending cash/i)).toBeVisible();
  });

  test('The recap is plain-language, dated and non-judgemental.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Recap' }).click();
    await expect(office.getByRole('tab', { name: 'Recap' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    test.fail(
      true,
      'gap: the Recap tab reconciles obligations against resources at best; it has no dated timeline of the decisive days and no "what would have changed it" line',
    );
    await expect(office.getByText(/what would have changed it/i)).toBeVisible();
  });

  test('Any settlement step with no engine tool shows an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Discharge' }).click();
    // The desk already refuses to invent a discharge plan it was not given.
    await expect(
      office.getByText(
        'No discharge steps are reported until a settlement is posted.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a settlement step disabled because no engine tool exists is never rendered with the missing capability named; the tabs only carry whole-panel empty states',
    );
    await expect(
      office.getByText(/not available in this build/i),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or obligation id appears on a player surface; obligation pickers show human names with amount and class.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: the Obligations panel still prints enabling tool names in monospace, and no obligation picker shows a name with its amount and creditor class',
    );
    await plainLanguage(page);
    await expect(
      office.getByRole('combobox', { name: /obligation/i }),
    ).toBeVisible();
  });

  test('Every money figure is unit-labelled ($) with tabular figures, and the recovery range stays labelled an estimate until the settlement posts.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/\$[\d,]+/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no recovery range is shown at all, so it is neither labelled an estimate nor replaced by the settled figure at settlement',
    );
    await expect(office.getByText(/estimated recovery/i)).toBeVisible();
  });

  test('The settlement dialog shows current state (trigger checklist, priority pool) next to the choice, the deal before commitment, and ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('tablist', { name: 'Settlement sections' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no settlement dialog exists, so the trigger checklist, priority pool, the deal before commitment and the in-dialog receipt are all absent',
    );
    await expect(office.getByText(/priority pool/i)).toBeVisible();
  });

  test('The Settlement screen is reachable at 360 px with no horizontal overflow, axe-clean, and the confirmation field has no default value.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('tablist', { name: 'Settlement sections' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no terminal-settlement confirmation field to prove has no default value; only the read-only Settlement tabs exist',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(
      office.getByLabel(/confirmation/i),
    ).toHaveValue('');
  });

  test('A test names the behaviour: a second settlement attempt is refused with a link to the receipt, and the waterfall orders secured, FSA and unsecured with amounts.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Priority' }).click();
    await expect(
      office.getByText(
        'Priority order is not reported until an insolvency event exists.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a second settlement refusal and the ordered secured/FSA/unsecured waterfall cannot be named because neither a settlement action nor an insolvency event exists',
    );
    await expect(office.getByText(/second recovery/i)).toBeVisible();
  });
});
