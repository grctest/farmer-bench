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
 * Ration-and-FCR farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Cattle card and a Feed Desk screen with
 * Herd, Mix, Water, Deliver, Growth, Hazards and History tabs; a bunk gauge; a
 * feed-lot shelf; suggestion cards ("Bunk is short - the pen is sorting
 * feed"); journal lines and inbox results.
 *
 * Analysis (Partially supported): the herd Feed tab already shows ration
 * completeness with the missing components named, an active switch-penalty
 * countdown, ration lines, feed and water reserve meters with an estimate
 * badge, and mineral safety with withdrawal and sale gate, while Manual offers
 * the feed and mix_tmr forms; but there is no TMR mixer builder, no bunk gauge,
 * no delivery preview with lots consumed and switch penalty, no growth curve,
 * no FCR or margin, no water panel and no hazard state beyond minerals.
 *
 * Results (prompt_results/agent-readiness-v6/ration-fcr-farmer): partially
 * functional; findings 4 medium, 5 low - a declared seven-day transition waives
 * the acidosis penalty (RF-08), the paid water test stores caller-declared
 * nitrate and salinity (RF-09), multi-component feeds count zero-kg components
 * as fed (RF-10), and every TMR feed looks like a ration change (RF-11).
 */
const prompt = loadPrompt('scenario-prompts/49-ration-fcr-farmer.md');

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
  test('Feeding shows the lots consumed, kilograms, bunk adequacy and a switch penalty when relevant.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page, 'Feed');
    // The Feed tab publishes the ration card and its state line...
    const ration = office.getByRole('region', { name: 'Ration', exact: true });
    await expect(ration).toBeVisible();
    await expect(ration.getByRole('heading', { name: 'Ration' })).toBeVisible();
    await expect(
      ration.getByText(
        /No ration recorded yet|Every required component is present|Missing:/,
      ),
    ).toBeVisible();
    // ...and the switch penalty, when one is running, is an amber status
    // with its days left and the settling day.
    // The report: "The switch penalty is a warning only; the delivery preview
    // does not show transition days, the expected gain dip or the lots
    // consumed."
    test.fail(
      true,
      'gap: the switch penalty is a warning only (a status line with days left), with no delivery preview showing transition days, the expected gain dip, the kilograms or the lots consumed; RF-08 (Medium): transitionDays >= 7 only suppresses the lastRationChange stamp, so an abrupt switch is free while a shorter one pays 0.6 health/day for up to seven days',
    );
    await expect(office.getByText(/lots consumed/i)).toBeVisible();
    await expect(office.getByText(/bunk adequacy/i)).toBeVisible();
  });

  test('An incomplete ration is refused with the missing component named.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page, 'Feed');
    const ration = office.getByRole('region', { name: 'Ration', exact: true });
    await expect(ration).toBeVisible();
    // The ration card does name missing components when a ration exists...
    await expect(
      ration.getByText(
        /Missing: |No ration recorded yet|Every required component is present/,
      ),
    ).toBeVisible();
    // ...but there is no refusal of an incomplete ration: the card only
    // reports it, and the feed action is a generic form that accepts a
    // haircut opt-in.
    test.fail(
      true,
      'gap: the ration card reports incompleteness rather than refusing it - no "Ration incomplete: <missing>" refusal is raised before feeding, and the generic feed form only offers an allow_incomplete_ration haircut opt-in; RF-10 (Medium): when quantityKg < component count, floor(q/n) is 0 for later components yet all of them count toward completeness, so a token feed sustains a "complete" ration card',
    );
    await expect(office.getByText(/Ration incomplete: \S/)).toBeVisible();
  });

  test('Water shortfall or freezing is visible with its effect on intake.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page, 'Feed');
    // The reserve meters publish water days remaining with their badge...
    const meters = office.getByRole('region', { name: 'Reserve meters' });
    await expect(meters).toBeVisible();
    await expect(meters.getByText('Water days remaining')).toBeVisible();
    await expect(meters.getByText(/Estimate|Reported/).first()).toBeVisible();
    // ...but there is no trough panel: no frozen fraction and no intake
    // effect. The report: "Water is a reserve meter; there is no trough
    // count, flow, temperature, frozen fraction or repair action."
    test.fail(
      true,
      'gap: water is a reserve meter only - no trough count, flow, temperature, frozen fraction, repair action or heat-adjusted intake effect is shown; RF-09 (Medium): the paid test charges its fee but persists caller nitratePpm (default 12) and salinityPpt (default 0.4), and test stores heated for free while thaw charges',
    );
    await expect(office.getByText(/frozen/i).first()).toBeVisible();
    await expect(office.getByText(/intake/i).first()).toBeVisible();
  });

  test('A hazard is shown as clear, hazard or not assessed - never a false safe.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page, 'Health');
    // Mineral safety is the one hazard surface, and it states what it cannot
    // know rather than implying safety...
    const minerals = office.getByRole('region', { name: 'Mineral safety' });
    await expect(minerals).toBeVisible();
    await expect(
      minerals.getByText(/Flag source and age: Not published/),
    ).toBeVisible();
    await expect(
      minerals.getByText(/Not published - the engine publishes flags without/),
    ).toBeVisible();
    // ...but there is no mold hazard and no three-state chip. The report:
    // "mold risk has no state and 'not assessed' is not distinguished from
    // 'clear'."
    test.fail(
      true,
      'gap: hazards are minerals only - there is no mold risk state and no three-state chip distinguishing clear, hazard and not assessed, so a blank can read as safe; RF-03 (Low): only mineral-mix and sheep-mineral carry composition/hazard profiles, so a contaminated ration can only be caught by the lot assay or a caller mold label',
    );
    await expect(minerals.getByText(/not assessed/i)).toBeVisible();
  });

  test('Copper toxicity and treatment withdrawal persist and block the relevant outcomes.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page, 'Health');
    // The withdrawal clocks and the mineral projection are on the Health tab...
    await expect(
      office.getByRole('region', { name: 'Withdrawal clocks' }),
    ).toBeVisible();
    await expect(
      office.getByRole('region', { name: 'Mineral safety' }),
    ).toBeVisible();
    await expect(
      office
        .getByRole('region', { name: 'Mineral safety' })
        .getByText(
          /Read-only engine projection: the copper limit, withdrawal and sale gate/,
        ),
    ).toBeVisible();
    // ...and the ordered sale gate names the withdrawal check it would
    // refuse on, with the checks it cannot make marked "Not checked".
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    await expect(gate).toBeVisible();
    await expect(gate.getByText('Treatment withdrawal')).toBeVisible();
    await expect(gate.getByText('Movement certificate')).toBeVisible();
    await expect(gate.getByText('Not checked').first()).toBeVisible();
  });

  test('The growth curve distinguishes projected from persisted weight.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page, 'Home');
    // The herd page publishes a condition gauge and reserve meters...
    await expect(
      office.getByRole('region', { name: 'Condition gauge' }),
    ).toBeVisible();
    await expect(
      office.getByRole('region', { name: 'Reserve meters' }),
    ).toBeVisible();
    // ...but no growth curve. The report: "The batch panel shows average
    // weight and market readiness and states the grade forecast and finish
    // curve are not published; projected and persisted weight are not
    // visually distinguished."
    test.fail(
      true,
      'gap: there is no growth curve - the batch panel shows average weight and market readiness and states the grade forecast and finish curve are not published, so a projected finish weight is never drawn apart from the persisted weight; stage 5: growth_curve exists as a read tool, but it is an advisory projection while the tick persists the real weight',
    );
    await expect(office.getByText(/growth curve/i)).toBeVisible();
  });

  test('A second feeding cycle reconciles feed cost and gain.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page, 'Feed');
    // The Feed tab lists ration records that reference the herd...
    await expect(
      office.getByRole('region', { name: 'Ration summary' }),
    ).toBeVisible();
    // ...but no cycle close-out. The report: "No feed-to-gain aggregation
    // anywhere; season-recap.ts has no feed efficiency section."
    test.fail(
      true,
      'gap: nothing aggregates feed-to-gain - kg fed versus kg gained, feed cost per unit of gain or a cycle close-out - and the season recap has no feed-efficiency section; the 365-day FCR result is explicitly not established (no run)',
    );
    await expect(office.getByText(/kg fed/i)).toBeVisible();
    await expect(office.getByText(/feed cost/i)).toBeVisible();
  });

  test('Lots, phases and mineral mixes are pickers; no raw lot id or tool name appears on the Feed Desk.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page, 'Feed');
    // The herd page addresses its herd by id and the ration by id, and the
    // feed button opens a generic tool form...
    await expect(office.getByText('Herd page').first()).toBeVisible();
    await expect(office.getByText(/H-001/).first()).toBeVisible();
    // ...but there is no Feed Desk and no lot, phase or mineral picker. The
    // report: "Feeding is a tab on one herd plus a generic action; there is
    // no screen with Herd, Mix, Water, Deliver, Growth, Hazards and History."
    test.fail(
      true,
      'gap: there is no Feed Desk with Herd, Mix, Water, Deliver, Growth, Hazards and History tabs, so no lot, phase or mineral-mix picker exists; the herd and ration are addressed by raw id; RF-14 (Low): the provider schema drops phase, rationPolicy, allowHazard and allowIncompleteRation',
    );
    await expect(
      office.getByRole('tab', { name: 'Deliver', exact: true }),
    ).toBeVisible();
    await expect(
      office.getByRole('combobox', { name: /lot|phase|mineral mix/i }).first(),
    ).toBeVisible();
  });

  test('kg, shares, transition days and bunk space are bounded and unit-labelled, with defaults taken from the herd state.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page, 'Feed');
    await expect(
      office.getByRole('region', { name: 'Ration', exact: true }),
    ).toBeVisible();
    // No mix or deliver form exists, so nothing bounds kg, shares,
    // transition days or bunk space. The report: "mix_tmr is only a field
    // mapping, so component lot pickers, bounded shares that total 100%, the
    // remainder and the default split from the current ration are never laid
    // out."
    test.fail(
      true,
      'gap: no mix or deliver form is laid out - component shares are never bounded to 100% with a remainder, and kg, transition days (0-21) and bunk cm/head are never bounded with units or defaulted from the herd state; RF-12 (Low): a declared feed phase can only hurt - a correct label earns no bonus and an omitted label is never penalized, so the phased-mix mechanic is a pure downside',
    );
    await expect(office.getByText(/transition days/i)).toBeVisible();
    await expect(office.getByText(/bunk .*cm\/head|cm\/head/i)).toBeVisible();
  });

  test('The delivery preview shows lots consumed, bunk discount, switch penalty and cost before confirm, and the receipt repeats them.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page, 'Feed');
    await expect(
      office.getByRole('region', { name: 'Ration', exact: true }),
    ).toBeVisible();
    // The feed action is a generic form with a review step...
    // ...but its preview has no bunk discount or switch-penalty lines. The
    // report: "the action is a generic form and nothing repeats the
    // delivered kg, lots, bunk adequacy, switch penalty and cost."
    test.fail(
      true,
      'gap: the generic feed form has no delivery preview with lots consumed, bunk discount, switch penalty and cost, and no in-dialog receipt repeats them; RF-11 (Medium): priorLot.components stores the persisted mix while the comparison always includes the primary lot product id tmr-ration, so every TMR feed stamps a ration change when transitionDays < 7 even for an identical mix',
    );
    await expect(office.getByText(/bunk discount/i)).toBeVisible();
    await expect(office.getByText(/lots consumed/i)).toBeVisible();
  });

  test('A hazard is shown as clear, hazard or not assessed - never a blank that reads as safe.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page, 'Health');
    // The mineral panel is read-only and says so...
    const minerals = office.getByRole('region', { name: 'Mineral safety' });
    await expect(minerals).toBeVisible();
    await expect(
      minerals.getByText(
        /Read-only engine projection: the copper limit, withdrawal and sale gate/,
      ),
    ).toBeVisible();
    // ...but a missing hazard is rendered as nothing at all. The report:
    // "MineralsPanel covers copper and deficiency flags, but mold risk has
    // no state and 'not assessed' is not distinguished from 'clear'."
    test.fail(
      true,
      'gap: a missing hazard is rendered as nothing at all - there is no three-state chip (clear, hazard, not assessed) and no mold risk, so a blank reads as safe',
    );
    await expect(
      minerals.getByText(/hazard status|not assessed/i),
    ).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names the switch-penalty preview.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page, 'Feed');
    await noOverflow360(page, { dialog: true });
    // The feed tab fits at 360 px, but no switch-penalty preview exists for
    // this test to name.
    test.fail(
      true,
      'gap: the switch penalty is a post-hoc warning line, not a preview - there is no transition-days or expected-gain-dip preview for a test to name',
    );
    await expect(office.getByText(/switch penalty/i)).toBeVisible();
    await expect(office.getByText(/expected gain/i)).toBeVisible();
    await axeClean(page, { dialog: true });
  });
});
