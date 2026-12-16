import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Colostrum-and-neonatal farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Animals desk with a newborn tray; the
 * colostrum card (reserve litres, window countdown, calves waiting); the
 * Minerals card; the copper-risk card; the calving-assist card; the health
 * board; the season summary.
 *
 * Analysis (Partially supported): the Animals desk reports newborns, bedding
 * and cold-wet risk, the mineral panel is a careful read-only
 * copper/withdrawal/sale-gate projection, and Guided actions exist for colostrum
 * feeding, birth assistance and copper assessment, but there is no newborn tray
 * with the colostrum window, reserve or fed/missed counts, no mineral dosing
 * flow with a pre-dose risk band, and no season survival summary.
 *
 * Results (prompt_results/agent-readiness-v6/colostrum-neonatal-farmer):
 * partially functional; findings 1 medium, 1 low - colostrum feeding mutates
 * the reserve and fed counts but posts no ledger entry and consumes no
 * replacer lot (CN-D), and the newborn count is derived from colostrum litres
 * rather than actual births (L-67-1).
 */
const prompt = loadPrompt('scenario-prompts/67-colostrum-neonatal-farmer.md');

/** The farm office with the Animals desk open. */
async function animalsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the first herd's page and switch it to one tab. */
async function herdPage(page: Page, tab?: string): Promise<Locator> {
  const office = await animalsDesk(page);
  await office
    .getByRole('button', { name: /Open herd page for/ })
    .first()
    .click();
  await expect(office.getByText('Herd page').first()).toBeVisible();
  if (tab !== undefined) {
    await office.getByRole('tab', { name: tab, exact: true }).click();
  }
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The newborn tray shows hours left in the window, sorted by urgency, before any calf can be missed silently.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    // The herd page exists, but the newborn count is a plain row and there is no
    // tray. The report: "the desk shows a head count, so a calf cannot be fed by
    // name and a missed calf cannot stay visible with its reason."
    await expect(office.getByText('Herd page').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Animals desk has no newborn tray - no calf row shows hours left in the colostrum window, sorts by urgency, or keeps a missed calf visible with its reason; L-67-1 (Low): newborns increments by round(litres / COLOSTRUM_LITRES_PER_CALF), so twins are inferred from the reserve rather than counted from real births',
    );
    await expect(
      office.getByRole('region', { name: /newborn/i }),
    ).toBeVisible();
  });

  test('A colostrum feed shows litres, calves covered and reserve after, and marks partial feeds as partial.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByText('Herd page').first()).toBeVisible();
    // No colostrum card/feed sheet exists on the desk. The report: the status
    // (window, reserve, fed, missed) exists in the engine but is not projected.
    test.fail(
      true,
      'gap: there is no colostrum feed sheet - litres per calf, calves covered, reserve after and a partial marker are never shown; CN-D (Medium): giveColostrum posts no ledger entry and consumes no replacer lot - the reserve is minted at birth as litter x 2 L and consumed for free, and there is no way to buy more when it runs out',
    );
    await expect(office.getByText(/litres per calf/i).first()).toBeVisible();
  });

  test('Mineral dosing shows the lot, quantity and cost, and a flag changes only with a Night timestamp.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page, 'Health');
    // The mineral panel is on the Health tab and is explicitly read-only...
    const minerals = office.getByRole('region', { name: 'Mineral safety' });
    await expect(minerals).toBeVisible();
    await expect(
      minerals.getByText(
        /Read-only engine projection: the copper limit, withdrawal and sale gate/,
      ),
    ).toBeVisible();
    await expect(
      minerals.getByText(/Flag source and age: Not published/),
    ).toBeVisible();
    // ...but it lists flags without a lot, quantity, cost or Night timestamp
    // on a flag change.
    test.fail(
      true,
      'gap: the Mineral safety panel joins flags into one string with no dosing lot, quantity, cost or Night timestamp on a flag change; the engine does clear at most one flag per Night from mineralBalancingDose and writes the lot down proportionally, but the clearing history is not surfaced',
    );
    await expect(
      office.getByRole('region', { name: /mineral dose/i }),
    ).toBeVisible();
  });

  test('Copper risk is shown read-only before any dose, and a toxic outcome shows vet cost, deaths and the withdrawal.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page, 'Health');
    const minerals = office.getByRole('region', { name: 'Mineral safety' });
    await expect(minerals).toBeVisible();
    // The panel shows copper figures and the withdrawal/sale gate projection...
    await expect(
      minerals.getByText(
        /the copper limit, withdrawal and sale gate are settled by the engine/,
      ),
    ).toBeVisible();
    // ...but no risk band with a reason before a dose, and no toxic outcome
    // with vet cost and deaths.
    test.fail(
      true,
      'gap: the Mineral safety panel shows copper figures but no read-only risk band with a reason before a dose, and no toxic outcome with vet cost, deaths and withdrawal; the engine settles dosedHead, deathsHead, vetCostCents and a 28-day withdrawal treatment, capped at 100 head attributed',
    );
    await expect(office.getByText(/copper risk/i).first()).toBeVisible();
  });

  test('Assist methods show their fees and dam/calf outcomes.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page, 'Lifecycle');
    // The Lifecycle tab publishes the poultry batches...
    await expect(
      office.getByRole('region', { name: 'Poultry lifecycle' }),
    ).toBeVisible();
    // ...but no calving-assist card with methods, fees and outcomes. The
    // report: "no card or risk readout" for the assist action.
    test.fail(
      true,
      'gap: the Lifecycle tab has no calving-assist card - jack, vet and section fees ($30/$120/$350) and their dam/calf outcomes are never shown; in the engine the loss probability scales with 2 - operatorSkill and a section always saves the calf at a dam health penalty',
    );
    await expect(office.getByRole('button', { name: /assist/i })).toBeVisible();
  });

  test('Treated newborns and copper outcomes block the correct sale outlets with the release day named.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page, 'Sell');
    // The ordered sale gate names its checks, including withdrawal...
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    await expect(gate).toBeVisible();
    await expect(gate.getByText('Treatment withdrawal')).toBeVisible();
    // ...but it names no outlet and no release day. The report: "the sale
    // block is a single sentence with days remaining - it names no outlet and
    // no release day, and does not attribute the block to a newborn or copper
    // treatment."
    test.fail(
      true,
      'gap: the sale block names no outlet and no release day, and does not attribute the block to a newborn or copper treatment',
    );
    await expect(office.getByText(/release day/i).first()).toBeVisible();
  });

  test('If colostrum has no cash trace, the card says so instead of inventing a cost.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    // The desk is a real surface, but nothing states whether colostrum posts
    // cash. The report: "the engine records no ledger entry, but the UI is
    // silent, not explicit."
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no colostrum card at all, so it cannot state that no cash is posted for colostrum',
    );
    await expect(office.getByText(/no cash posted/i).first()).toBeVisible();
  });

  test('The season summary separates technical support from economic viability.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    // The report: "no season summary of births, colostrum coverage, neonatal
    // deaths and sale eligibility; the recap has a herd-value row only."
    test.fail(
      true,
      'gap: the Animals desk has no neonatal season summary separating technical support from economic viability; the engine prices neonatal mortality as newbornShare * (1 - cover) * 0.02 and resets colostrum counts on a year rollover, so the tally exists but is never read back',
    );
    await expect(
      office.getByRole('region', { name: /season summary/i }),
    ).toBeVisible();
  });

  test('Litres are a bounded stepper with a unit and the reserve as max, and calves are picked by name from the tray, never typed ids.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    // The guided colostrum action exists, but its fields are generic: no
    // bounded litres stepper with the reserve as max, and no calf picker from a
    // tray. The report: "Guided action with calves and litres; generic dialog."
    test.fail(
      true,
      'gap: there is no colostrum feed sheet - litres are not a bounded stepper with a unit and the reserve as max, and calves cannot be picked by name from a tray',
    );
    await expect(
      office.getByRole('spinbutton', { name: /litres/i }),
    ).toBeVisible();
  });

  test('The feed sheet keeps its receipt - calf names, litres, reserve before -> after - until dismissed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    // The report: "no reserve-after or hours" in the generic feed dialog, and
    // no receipt keeps them.
    test.fail(
      true,
      'gap: there is no feed sheet and no receipt - calf names, litres and reserve before -> after are never kept until dismissed',
    );
    await expect(
      office.getByText(/before\s*(->|→)\s*after/i).first(),
    ).toBeVisible();
  });

  test('A partial feed is labelled partial before confirmation, and a closed window states its alternative.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    // The engine decides partials; the dialog cannot preview them. The
    // report: "partial feeding is discovered in the result."
    test.fail(
      true,
      'gap: no feed sheet exists, so a partial feed cannot be labelled before Confirm and a closed window has no alternative on screen',
    );
    await expect(office.getByText(/partial/i).first()).toBeVisible();
  });

  test('A missing reserve shows "not published", never zero litres.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    // The reserve meters exist with their labels...
    await expect(
      office.getByRole('region', { name: 'Reserve meters' }),
    ).toBeVisible();
    // ...but an empty reserve renders as 0 kg / 0 L on hand with no "not
    // published" state. The report: "a missing reserve value is read as zero
    // litres - prevention: 'reserve not published' with the last reading's
    // time."
    test.fail(
      true,
      'gap: an empty reserve renders as 0 kg / 0 L on hand with no "not published" state for a value the engine has not measured',
    );
    await expect(
      office.getByText(/reserve not published/i).first(),
    ).toBeVisible();
  });

  test('At 360 px the tray and feed sheet have no horizontal overflow, and axe reports no serious or critical violation on either.', async ({
    page,
  }) => {
    await startFarm(page);
    await animalsDesk(page);
    await noOverflow360(page, { dialog: true });
    // The desk fits at 360 px, but there is no newborn tray or feed sheet.
    test.fail(
      true,
      'gap: there is no newborn tray or feed sheet to measure at 360 px or axe-scan',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('region', { name: /newborn/i }),
    ).toBeVisible();
    await axeClean(page, { dialog: true });
  });
});
