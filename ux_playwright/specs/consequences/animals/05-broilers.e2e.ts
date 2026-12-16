import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Consequence audit: broilers - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Animals desk broiler house page, the
 * brooder card, the phase and ration card, the litter card, the mortality
 * pickup card, the processor queue, the disposal card and the sale gate.
 *
 * Analysis (Partially supported): the poultry herd page has a batch-finish
 * panel, a batch lifecycle timeline, species chores and a generic sale gate,
 * but feed conversion, the mortality trend, the phase switch, brooder and
 * litter cards, the processor queue, the late-sale discount and disposal
 * charges are not surfaced.
 *
 * Results (prompt_results/consequences/animals/05-broilers): overall
 * Partially functional; findings 0 critical, 2 high, 5 medium, 6 low -
 * placeChicks resets the whole herd's age and weight (H1), the brooder chore
 * sets a temperature the discipline grades as cold for days 4-20 (H2), and
 * both FCR grade bands are unreachable from every live FCR producer
 * (verification #4).
 */
const prompt = loadPrompt('consequences/animals/05-broilers.md');

/** The farm office with the Animals desk open. */
async function animalsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the first herd's page; it renders inside the office dialog. */
async function housePage(page: Page): Promise<Locator> {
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
  test('Density above the cap refuses placement and prices welfare.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    const card = office.getByRole('group', { name: /^Herd / }).first();
    // Housing capacity is published on the board, and welfare names its parts.
    await expect(office.getByText(/Housing capacity/).first()).toBeVisible();
    await expect(card.getByText(/Welfare parts: Space/)).toBeVisible();
    test.fail(
      true,
      'gap: verification #1-#2 prove the 2,500-head broiler cap refuses assignment, but the dashboard shows only a farm-wide housing gauge, not per house against the cap, and the welfare cost of crowding is not priced at placement',
    );
    await expect(office.getByText(/over capacity|head cap/i).first()).toBeVisible();
    await expect(office.getByText(/welfare cost|welfare penalty/i)).toBeVisible();
  });

  test('A missed or abrupt phase switch shows the penalty and the feed-conversion loss.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await housePage(page);
    await office.getByRole('tab', { name: 'Feed' }).click();
    await expect(office.getByRole('region', { name: 'Ration', exact: true })).toBeVisible();
    await expect(office.getByText(/No ration recorded yet/)).toBeVisible();
    test.fail(
      true,
      'gap: no phase card and no switch verb - phases are derived from age (verification #3 records the 21/42 boundary off-by-one) and the feed verb is the only pen action, so neither the penalty nor the FCR loss can be previewed; the FCR readout is absent entirely',
    );
    await expect(office.getByText(/phase switch/i)).toBeVisible();
    await expect(office.getByText(/feed conversion/i)).toBeVisible();
  });

  test('Heat and water failure reduce intake and raise mortality visibly.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await housePage(page);
    const meters = office.getByRole('region', { name: 'Reserve meters' });
    // The empty water reserve is already visible as a reserve meter.
    await expect(
      meters.getByRole('progressbar', { name: 'Water days remaining' }),
    ).toHaveAttribute('aria-valuetext', /0 d/);
    test.fail(
      true,
      'gap: heat exposure has no card on the poultry page (the grazing tab is not offered), and intake and mortality are not shown against it; M5 also leaves the batch birdCount unreconciled with herd head after mortality',
    );
    await expect(office.getByText(/heat stress|heat index/i).first()).toBeVisible();
    await expect(office.getByText(/mortality/i).first()).toBeVisible();
  });

  test('A rejected load is refused at every outlet and the batch stays inspectable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await housePage(page);
    await office.getByRole('tab', { name: 'Sell' }).click();
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    await expect(gate.getByText('Treatment withdrawal', { exact: true })).toBeVisible();
    await expect(gate.getByText('Blocked').first()).toBeVisible();
    await office.getByRole('tab', { name: 'Lifecycle' }).click();
    await expect(
      office.getByRole('region', { name: 'Poultry lifecycle' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no outlet list consumes the refusal, and the batch lifecycle shows no rejection or grade state to inspect; M6 leaves the hatchery cost off the herd value',
    );
    await expect(office.getByText(/rejected/i).first()).toBeVisible();
  });

  test('Late delivery shows the discount before the confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await housePage(page);
    await expect(office.getByText('Herd page').first()).toBeVisible();
    test.fail(
      true,
      'gap: the minimum market age and the late-sale window are enforced by the gate but never shown - no late-window badge and no discount in the delivery preview; L8 lets live, auction and cull outlets bypass the late-sale waste haircut',
    );
    await expect(office.getByText(/late/i).first()).toBeVisible();
    await expect(office.getByText(/discount/i).first()).toBeVisible();
  });

  test('Disposal charges are visible and do not compound unseen.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await housePage(page);
    await expect(office.getByText('Herd page').first()).toBeVisible();
    test.fail(
      true,
      'gap: M5 leaves the mortality pickup unreconciled with the batch count and the chore shows no disposal charge or trend; compounding appears only as an engine slice in the Market desk',
    );
    await expect(
      office.getByRole('region', { name: 'Disposal card' }),
    ).toBeVisible();
    await expect(office.getByText(/tonight's charge/i)).toBeVisible();
  });

  test('HPAI standstill and depopulation are shown with their limits and the history kept.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await housePage(page);
    await office.getByRole('tab', { name: 'Sell' }).click();
    await expect(
      office.getByText('Movement standstill', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: standstill is only a chip and a gate row; there is no HPAI card with the control zone, the movement limits or the depopulation indemnity, and no history-kept statement',
    );
    await expect(
      office.getByRole('region', { name: /HPAI|standstill/i }),
    ).toBeVisible();
    await expect(office.getByText(/history kept|records kept/i)).toBeVisible();
  });

  test("The phase switch is a labelled choice with each phase's age range and the abrupt-change penalty priced before confirm.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await housePage(page);
    await expect(office.getByText('Herd page').first()).toBeVisible();
    test.fail(
      true,
      'gap: no phase switch control exists at all - the phases are derived from age and the only pen action is feed',
    );
    await expect(office.getByText(/age range/i).first()).toBeVisible();
    await expect(
      office.getByRole('button', { name: /switch phase/i }),
    ).toBeVisible();
  });

  test('Mortality pickup and thinning are bounded counts; the processor slot picker disables a booked slot and shows its booking.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await office.getByRole('button', { name: 'Run a species chore' }).first().click();
    const action = page.getByRole('dialog').last();
    await expect(action.getByLabel('Target')).toContainText('H-001');
    await expect(action.getByLabel('Chore')).toBeVisible();
    test.fail(
      true,
      'gap: the chore form has no bounded mortality count and there is no processor slot picker, so a booked slot cannot be shown or disabled; verification #11-#12 prove the processor capacity is a finite per-day ledger that refuses over-capacity before head removal',
    );
    await expect(action.getByRole('spinbutton').first()).toBeVisible();
    await expect(action.getByText(/already booked/i)).toBeVisible();
  });

  test('The delivery receipt shows weight, grade, deductions and cash; a refusal keeps the code and the release path.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await housePage(page);
    await office.getByRole('tab', { name: 'Feed' }).click();
    await office.getByRole('button', { name: 'Feed herd' }).click();
    const action = page.getByRole('dialog').last();
    await action.getByRole('button', { name: 'Review' }).click();
    // The review does answer with a coded refusal.
    await expect(action.getByText(/That did not go through/)).toBeVisible();
    await expect(action.getByText(/Code: /)).toBeVisible();
    test.fail(
      true,
      'gap: there is no delivery receipt with weight, grade, deductions and cash after, and the refusal keeps no release path; M6 means the hatchery cost never reaches the herd value the grade is priced from',
    );
    await expect(action.getByText(/weight/i)).toBeVisible();
    await expect(action.getByText(/deductions/i)).toBeVisible();
    await expect(action.getByText(/cash after/i)).toBeVisible();
    await expect(action.getByText(/next step|release/i)).toBeVisible();
  });

  test('The house page at 360 px has no horizontal overflow and 44 px action targets.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await housePage(page);
    await noOverflow360(page, { dialog: true });
    // Engine authority (verification #1-#2): the 2,500-head broiler cap is the
    // same in the buy path and the tick, and an oversized placement is refused.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const tooMany = await submitTurn(page.request, sessionId, [
        { name: 'buy_livestock', args: { species: 'broiler', head: 2_501 } },
      ]);
      expect(tooMany.ok, 'placing past the 2,500-head cap is refused').toBe(false);
      expect(tooMany.code).toBe('HOUSING_CAP_EXCEEDED');
    } finally {
      await stopSession(page.request, sessionId);
    }
    const short = await office.locator('button:visible').evaluateAll((all) =>
      all
        .map((button) => Math.round(button.getBoundingClientRect().height))
        .filter((height) => height > 0 && height < 44),
    );
    test.fail(
      true,
      'gap: action and chore buttons are size="sm" at 28 px, below the 44 px target',
    );
    expect(short, 'every visible action target is at least 44 px').toEqual([]);
  });

  test('Axe reports no serious/critical violations with the phase and delivery dialogs open.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await housePage(page);
    test.fail(
      true,
      'gap: the surface has serious axe violations (color-contrast) and there is no phase dialog, and no delivery dialog beyond the generic feed form',
    );
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('button', { name: /phase/i }).first(),
    ).toBeVisible();
    await expect(
      office.getByRole('button', { name: /deliver/i }).first(),
    ).toBeVisible();
  });
});
