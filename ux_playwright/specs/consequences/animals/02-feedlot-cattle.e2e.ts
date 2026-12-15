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
 * Consequence audit: feedlot cattle - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Animals desk feedlot pen page (ration,
 * reserves, pen condition, health, processing), the bunk and water card, the
 * health board, the processor queue card, the disposal card, and the sale gate
 * at the processor.
 *
 * Analysis (Partially supported): the feedlot pen page carries a ration
 * readout, reserve meters, weight and market-readiness rows, grazing and heat
 * rows and an ordered sale gate, but the ration builder, pen-condition and
 * ammonia card, respiratory spread panel, processor queue, slot picker and
 * disposal economics have no dashboard surface.
 */
const prompt = loadPrompt('consequences/animals/02-feedlot-cattle.md');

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

/** Open the first care action from the herd page and return its dialog. */
async function careAction(page: Page, tab: string, open: RegExp): Promise<Locator> {
  const office = await herdPage(page);
  await office.getByRole('tab', { name: tab }).click();
  await office.getByRole('button', { name: open }).first().click();
  return page.getByRole('dialog').last();
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The pen card shows intake, condition and disease severity declining before mortality.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    const card = office.getByRole('group', { name: /^Herd / }).first();
    await expect(card).toBeVisible();
    // Condition and reserves are published as current readings, before death.
    await expect(card.getByText(/Welfare good/)).toBeVisible();
    await expect(card.getByText(/Feed: .*ration or restock/)).toBeVisible();
    await card.getByRole('button', { name: /Open herd page for/ }).click();
    await expect(
      office.getByRole('region', { name: 'Condition gauge' }),
    ).toBeVisible();
    await expect(
      office.getByRole('region', { name: 'Reserve meters' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the pen card has no intake or disease-severity trend - condition is one current gauge (MetricGauge draws one value and one bar), so the slope before the cliff is unteachable',
    );
    await expect(
      office.getByRole('region', { name: /intake.*trend|condition trend/i }),
    ).toBeVisible();
  });

  test('A short ration or abrupt phase switch shows the gain penalty and persists until corrected.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Feed' }).click();
    // The ration card is present, with its honest empty state and feed verb.
    await expect(
      office.getByRole('region', { name: 'Ration', exact: true }),
    ).toBeVisible();
    await expect(office.getByText(/No ration recorded yet/)).toBeVisible();
    await expect(
      office.getByRole('button', { name: 'Feed herd' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the phase switch is only a read-only notice after the fact (the switch clock), with no gain penalty preview and no mix/switch verb in the Guided catalog',
    );
    await expect(office.getByText(/gain penalty/i)).toBeVisible();
    await expect(
      office.getByRole('button', { name: /Mix (a )?ration/i }),
    ).toBeVisible();
  });

  test('One respiratory case is traced to pen-mates and to the shared bunk and water on the spread panel.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Health' }).click();
    await expect(
      office.getByRole('region', { name: 'Herd alerts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: spread is invisible - contact factors live only in the engine and the Health tab shows flat alert text naming no pen-mates, bunk or water point',
    );
    await expect(
      office.getByRole('region', { name: /spread/i }),
    ).toBeVisible();
    await expect(office.getByText(/pen-mates|bunk|water point/i).first()).toBeVisible();
  });

  test('A withdrawn steer is refused at the processor with a coded reason and a release path.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Sell' }).click();
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    // The gate already refuses on the withdrawal and names the days left.
    await expect(gate.getByText('Treatment withdrawal', { exact: true })).toBeVisible();
    await expect(gate.getByText('Blocked').first()).toBeVisible();
    await expect(gate.getByText(/blocks this sale/)).toBeVisible();
    await expect(gate.getByText(/day\(s\) left/)).toBeVisible();
    test.fail(
      true,
      'gap: the refusal is not processor-specific and carries no release path - the remedy for a withdrawal is absent, and certificate, traceability and buyer test read "not checked"',
    );
    await expect(
      gate.getByRole('button', { name: /release|health|withdrawal/i }),
    ).toBeVisible();
  });

  test('A double-booked processor slot refuses the second booking instead of overwriting it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByText('Herd page').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no processor queue or slot picker in the dashboard - capacity and the slot ledger stay engine-side and the delivery form is a bare pickup-day number',
    );
    await expect(
      office.getByRole('region', { name: /processor/i }),
    ).toBeVisible();
    await expect(office.getByText(/already booked/i)).toBeVisible();
  });

  test('Disposal charges are visible nightly and do not silently compound.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByText('Herd page').first()).toBeVisible();
    test.fail(
      true,
      'gap: the pen has no disposal card, carcass count or compounding charge; the disposal clock and its preview appear only as a raw engine slice in the Market desk',
    );
    await expect(
      office.getByRole('region', { name: 'Disposal card' }),
    ).toBeVisible();
    await expect(office.getByText(/tonight's charge/i)).toBeVisible();
  });

  test('Recovery is charged once and residual damage stays on the pen record.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Health' }).click();
    await expect(
      office.getByRole('region', { name: 'Withdrawal clocks' }),
    ).toBeVisible();
    await expect(office.getByText('Treatment withdrawal').first()).toBeVisible();
    test.fail(
      true,
      'gap: treatment posts a withdrawal clock, but no recovery record reconciles the single charge against residual pen damage',
    );
    await expect(office.getByText(/residual damage/i)).toBeVisible();
  });

  test('The ration dialog uses component inputs with the phase need beside each, bounded and defaulted to the current mix; no ration is entered as an id or JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await careAction(page, 'Feed', /Feed herd/);
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    // The form is the generic tool dialog: the herd is the only input.
    await expect(action.getByLabel('Target')).toContainText('H-001');
    test.fail(
      true,
      'gap: no ration-mixing verb exists in the Guided catalog - feed is the only pen action and it carries no component inputs, no phase need and no current-mix defaults',
    );
    await expect(action.getByText(/phase need/i)).toBeVisible();
    await expect(
      action.getByRole('spinbutton', { name: /component/i }).first(),
    ).toBeVisible();
  });

  test('A delivery receipt shows head, price, commission, yardage and cash after, and a refusal receipt names the code and the release path.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await careAction(page, 'Feed', /Feed herd/);
    await action.getByRole('button', { name: 'Review' }).click();
    // The review step does return a refusal receipt with its code.
    await expect(action.getByText(/That did not go through/)).toBeVisible();
    await expect(action.getByText(/Code: /)).toBeVisible();
    await expect(action.getByText(/Nothing has changed yet/)).toBeVisible();
    test.fail(
      true,
      'gap: the refusal receipt names no release path, and there is no delivery receipt with head, price, commission, yardage and cash after',
    );
    await expect(action.getByText(/yardage/i)).toBeVisible();
    await expect(action.getByText(/cash after/i)).toBeVisible();
    await expect(action.getByText(/next step|release/i)).toBeVisible();
  });

  test('The processor slot picker disables an already-booked slot and shows its booking.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByText('Herd page').first()).toBeVisible();
    test.fail(
      true,
      'gap: no processor slot picker exists, so a booked slot can neither be shown nor disabled',
    );
    const picker = office.getByRole('combobox', { name: /slot/i });
    await expect(picker).toBeVisible();
    await picker.click();
    await expect(
      office.getByRole('option', { name: /booked/i }).first(),
    ).toBeDisabled();
  });

  test('The pen page at 360 px has no horizontal overflow and 44 px steppers.', async ({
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
      'gap: action and chore buttons are size="sm" at 28 px, below the 44 px stepper/touch target',
    );
    expect(short, 'every visible action target is at least 44 px').toEqual([]);
  });

  test('Axe reports no serious/critical violations with the ration, health and processor dialogs open.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    test.fail(
      true,
      'gap: the surface has serious axe violations (color-contrast) and there is no ration dialog and no processor dialog; only the generic feed tool form opens',
    );
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('button', { name: /processor|ration/i }).first(),
    ).toBeVisible();
  });
});
