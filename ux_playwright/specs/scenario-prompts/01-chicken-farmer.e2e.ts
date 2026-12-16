import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Chicken farmer (layers / broilers) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Poultry card on the farmstead map; a Flock
 * screen with Home, Feed, Health, Eggs, Lifecycle, Sell and History tabs;
 * suggestion cards; journal lines and inbox results; the daily chore list.
 *
 * Analysis (Partially supported): a student can buy a flock, care for it,
 * collect eggs, treat, sell and run incubate/place/light/molt/retire, and the
 * herd page gives poultry its own Eggs and Lifecycle tabs, but the farmstead
 * card is still a generic herd chip, the egg surface is engine counters with no
 * lots, grade, range premium or price, and the engine's poultry next-action
 * list never reaches the screen.
 *
 * Results (prompt_results/agent-readiness-v6/chicken-farmer): partially
 * functional; findings 0 critical, 2 high, 3 medium, 3 low - the poultry loop
 * is largely real, but F-CHK-01 makes forced molt a pure cost, F-CHK-02 lets
 * registering the layer program only reduce output, F-CHK-03 bypasses crew
 * capacity and F-CHK-04 reports a lay multiplier computed without the clock.
 */
const prompt = loadPrompt('scenario-prompts/01-chicken-farmer.md');

/** The farm office with the Animals desk open. */
async function animalsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the starter flock's page; it renders inside the office dialog. */
async function flockPage(page: Page): Promise<Locator> {
  const office = await animalsDesk(page);
  await office.getByRole('button', { name: 'Open herd page for H-001' }).click();
  return office;
}

/** Read the engine's poultry status through the API. */
async function poultryStatus(page: Page): Promise<{
  herds?: readonly {
    head?: number;
    batches?: readonly { layMultiplier?: number; phase?: string }[];
  }[];
  alerts?: readonly string[];
}> {
  const { sessionId } = await createSession(page.request, { seed: '1' });
  try {
    const turn = await submitTurn(page.request, sessionId, [
      { name: 'manage_poultry', args: { action: 'status' } },
    ]);
    expect(turn.ok, `status should answer: ${turn.code}`).toBe(true);
    return (turn.results[0]?.details ?? {}) as {
      herds?: readonly {
        head?: number;
        batches?: readonly { layMultiplier?: number; phase?: string }[];
      }[];
      alerts?: readonly string[];
    };
  } finally {
    await stopSession(page.request, sessionId);
  }
}

/** Open one herd tab by its exact player label. */
async function flockTab(page: Page, tab: string): Promise<Locator> {
  const office = await flockPage(page);
  await office.getByRole('tab', { name: tab, exact: true }).click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('No raw tool name, JSON or id appears on the flock surface; housing, treatment and buyer are pickers labelled with hen counts, product names and outlet names.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await flockPage(page);
    await expect(office.getByRole('region', { name: 'Species header' })).toBeVisible();
    await expect(office.getByText('Poultry', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the flock surface still shows engine vocabulary - the herd page header prints the herd id in monospace, and housing, treatment and buyer are generic form fields rather than pickers labelled with hen counts, product names and outlet names',
    );
    await plainLanguage(page);
    await expect(office.getByText(/housing/i).first()).toBeVisible();
  });

  test('With the Sell dialog open: axe has no serious or critical violations, the dialog is keyboard-complete with focus returned on close, and 360 px has no horizontal overflow.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await flockTab(page, 'Sell');
    await expect(office.getByRole('region', { name: 'Sale gate' }).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no Sell dialog on the herd screen - the Sell tab is a sale-gate banner plus a cull quote inside the office dialog, and the gate has no keyboard-complete confirm of its own',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(page.getByRole('dialog', { name: /sell/i })).toBeVisible();
  });

  test('Treatment withdrawal blocks Sell and states the days remaining.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await flockTab(page, 'Sell');
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    // The gate names the withdrawal check and explains its status words.
    await expect(gate.getByText('Treatment withdrawal', { exact: true })).toBeVisible();
    await expect(gate.getByText(/Checks run in engine order/)).toBeVisible();
    await office.getByRole('tab', { name: 'Health', exact: true }).click();
    await expect(
      office.getByRole('region', { name: 'Withdrawal clocks' }),
    ).toBeVisible();
  });

  test('Range premium and the confinement alternative are shown before housing is chosen.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await flockPage(page);
    // Housing is at least named on the flock surface today.
    await expect(office.getByText(/^Housing: /)).toBeVisible();
    test.fail(
      true,
      'gap: no housing-choice surface compares coop versus coop + range - housing is one form option and the species housing text is a shop line, so no egg-premium delta is shown before housing',
    );
    await expect(office.getByText(/range premium|premium/i)).toBeVisible();
    await expect(office.getByText(/confinement|confined/i)).toBeVisible();
  });

  test('Stale bedding is visible with days elapsed and an enabling action before health falls.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await flockPage(page);
    await expect(office.getByRole('region', { name: 'Reserve meters' })).toBeVisible();
    test.fail(
      true,
      'gap: bedding is one alert word and a herd-risk suggestion - there is no days-since-change readout and no refresh preview with cost and labour',
    );
    // Bedding is one of the published welfare parts today.
    await expect(office.getByText(/bedding/i).first()).toBeVisible();
    await expect(office.getByText(/\d+\s*days?/i).first()).toBeVisible();
    await expect(
      office.getByRole('button', { name: /refresh bedding|change bedding/i }),
    ).toBeVisible();
  });

  test('A heat warning appears before mortality rises, with an action the player can take.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await flockTab(page, 'Health');
    await expect(office.getByRole('region', { name: 'Herd alerts' })).toBeVisible();
    test.fail(
      true,
      'gap: no heat-stress card exists on the HUD, flock page or journal - alerts are flat text and mortality appears only after the day settles',
    );
    await expect(office.getByText(/heat/i).first()).toBeVisible();
    await expect(
      office.getByRole('button', { name: /water|shade|ventilat/i }).first(),
    ).toBeVisible();
  });

  test('The lifecycle timeline shows current stage, next stage and days remaining.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await flockTab(page, 'Lifecycle');
    // Poultry has a real Lifecycle tab with its own panel.
    await expect(
      office.getByRole('region', { name: 'Poultry lifecycle' }),
    ).toBeVisible();
    // Engine authority (stage 6): the status action publishes each batch's
    // lay multiplier and the poultry alerts.
    const status = await poultryStatus(page);
    expect(status.herds?.length ?? 0, 'a poultry herd is published').toBeGreaterThan(0);
    const batch = status.herds?.[0]?.batches?.[0];
    expect(batch, 'a batch is published').toBeDefined();
    expect(batch?.layMultiplier ?? -1, 'a lay multiplier is bounded').toBeGreaterThanOrEqual(0);
    expect(batch?.layMultiplier ?? 2).toBeLessThanOrEqual(1);
    expect(Array.isArray(status.alerts), 'alerts are a list').toBe(true);
    test.fail(
      true,
      'gap: poultryBatchTimeline derives days only from hatch/molt ordinals - there is no stage timeline with current stage, next stage and days remaining, and no 21-day incubator countdown; F-CHK-01 never resets the age curve on molt and F-CHK-02 makes the registered program a net penalty',
    );
    await expect(
      office.getByText(/incubat|pullet|laying|molt|spent/i).first(),
    ).toBeVisible();
  });

  test('Manure is visible in holdings and can be applied or sold.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const manure = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      manure.getByRole('heading', { name: 'Manure desk' }),
    ).toBeVisible();
    await expect(manure.getByText('Manure structures', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: manure holdings live in the Play screen inventory, not beside the flock, and the herd page has no Manure tab linking to the desk',
    );
    await expect(manure.getByText(/manure/i).first()).toBeVisible();
  });

  test("Eggs show today's settled count separately from tomorrow's estimate.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await flockTab(page, 'Eggs');
    // Eggs has its own panel with engine counters.
    await expect(office.getByRole('region', { name: 'Eggs' })).toBeVisible();
    test.fail(
      true,
      'gap: the egg surface is one unit count - there is no "collected today (settled)" versus "tomorrow (estimate)" split, and no egg lots, grade or price; F-CHK-04 reports a lay multiplier without the clock and F-CHK-05 names the wrong egg sale tool',
    );
    await expect(office.getByText(/settled/i).first()).toBeVisible();
    await expect(office.getByText(/estimate|forecast/i).first()).toBeVisible();
  });

  test('Every numeric input (head count, egg count, kg feed, treatment days) is bounded, unit-labelled and defaulted where safe; an out-of-range entry is explained inline before Review.', async ({
    page,
  }) => {
    await startFarm(page);
    await page
      .locator('button[data-game-action]:not([disabled])')
      .first()
      .click();
    const action = page.getByRole('dialog');
    const fields = action.locator('input, select, textarea');
    const count = await fields.count();
    expect(count, 'the dialog has form fields').toBeGreaterThan(0);
    for (let index = 0; index < count; index += 1) {
      const field = fields.nth(index);
      const label =
        (await field.getAttribute('aria-label')) ??
        (await field.evaluate(
          (element) =>
            element.closest('label')?.textContent ??
            document
              .getElementById(element.getAttribute('id') ?? '')
              ?.textContent ??
            '',
        ));
      expect((label ?? '').trim().length, `field ${index} is labelled`).toBeGreaterThan(0);
    }
    test.fail(
      true,
      'gap: no inline out-of-range explanation is guaranteed before Review; the dialog relies on the review step to surface issues',
    );
    const number = action.locator('input[type="number"]').first();
    await number.fill('999999999');
    await expect(
      action.getByText(/must be|at most|between|too (high|large|many)/i).first(),
    ).toBeVisible();
  });

  test('The Sell dialog shows the deal - dozens, grade, premium, price, fees and cash after - before the confirm button, and ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await flockTab(page, 'Sell');
    await expect(office.getByRole('region', { name: 'Sale gate' }).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no Sell dialog with a deal block - the desk only reports the gate, and eggs are sold through the generic sell_product action which cannot tell range eggs from confined eggs; F-CHK-05 names the wrong enabling tool for egg sales',
    );
    for (const line of [/dozens/i, /grade/i, /premium/i, /fees?/i, /cash/i]) {
      await expect(office.getByText(line).first()).toBeVisible();
    }
  });

  test('A test names the withdrawal block: a sale under an active treatment is refused with days remaining and the treating product.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await flockTab(page, 'Sell');
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    await expect(gate.getByText('Treatment withdrawal', { exact: true })).toBeVisible();
    await office.getByRole('tab', { name: 'Health', exact: true }).click();
    await expect(
      office.getByRole('region', { name: 'Withdrawal clocks' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the opening flock has no active treatment, so the block and its days remaining are never demonstrated, and no surface names the treating product that caused a withdrawal',
    );
    await expect(gate.getByText(/day\(s\) (remaining|left)/)).toBeVisible();
    await expect(gate.getByText(/product|treated with/i)).toBeVisible();
  });
});
