import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  openTray,
  runAction,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { unitsOnNumbers } from '../../support/probes.ts';

/**
 * Sheep flock - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Sheep card on the map; a Flock detail
 * screen; a mineral-safety alert; shearing and lambing suggestion cards.
 *
 * Analysis (Partially supported): the flock has a Wool tab with clip grade,
 * fleece age, copper band and fly risk plus a read-only mineral safety panel,
 * but the copper guard is post-hoc, the shear verb is off the tab, and FAMACHA
 * and lambing have no surface.
 */
const prompt = loadPrompt('plan-prompt/animals-05-sheep.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can buy, feed, shear, breed and sell without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('group', { name: /^Herd H-/ }).first(),
    ).toBeVisible();
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await expect(office.getByRole('tab', { name: 'Home' })).toBeVisible();
    test.fail(
      true,
      'gap: the opening farm has one layer flock; there is no sheep flock, wool tab or shearing action, and the readouts print tool names',
    );
    await expect(office.getByRole('tab', { name: 'Wool' })).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Feeding mineral, shearing and selling have a preview; the toxic mineral choice has a hard warning.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await office.getByRole('tab', { name: 'Health' }).click();
    await expect(
      office.getByRole('region', { name: 'Mineral safety' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the copper guard is post-hoc - feeding a cattle mix fails only at submit with FEED_HAZARD_REFUSED, and allowHazard is a raw boolean buried in "More arguments", so a player can opt into poisoning with no warning dialog',
    );
    await expect(
      office.getByRole('button', { name: 'Feed anyway' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Wool and lamb sales appear in the journal/inbox and are inspectable.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await expect(
      page.getByRole('region', { name: /Journal turns/ }),
    ).toBeVisible();
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await office.getByRole('tab', { name: 'Sell' }).click();
    await expect(
      office.getByRole('region', { name: 'Cull quote' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Sell tab is a linked-record list with no wool lot card, grade table or sale receipt',
    );
    await expect(office.getByRole('region', { name: 'Wool lot' })).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The second shear in a year is refused with a clear reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await expect(office.getByRole('tab', { name: 'Home' })).toBeVisible();
    test.fail(
      true,
      'gap: the Wool tab has no Shear action and no blocked second-shear state - it only reads "taken this year"/"available", while the shear verb lives elsewhere',
    );
    await expect(office.getByText(/already shorn/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Copper toxicity shows mortality, vet cost and withdrawal as multi-day consequences.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await office.getByRole('tab', { name: 'Health' }).click();
    await expect(
      office.getByRole('region', { name: 'Mineral safety' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the engine computes a death-toll band and vet cost but no copper-toxicity card shows them - the mineral panel only shows withdrawal and the sale gate',
    );
    await expect(
      office.getByRole('region', { name: 'Copper event' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Flystrike risk rises with heat and full fleece and falls after shearing.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await office.getByRole('tab', { name: 'Health' }).click();
    await expect(
      office.getByRole('region', { name: 'Herd alerts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the fly-risk row is a number with an engine band, but nothing ties heat and fleece state to a shear action - the shear verb lives outside the wool tab',
    );
    await expect(
      office.getByRole('region', { name: 'Flystrike risk' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Ewe breeding eligibility states the age/BCS reason when blocked.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await expect(office.getByRole('tab', { name: 'Home' })).toBeVisible();
    test.fail(
      true,
      'gap: the herd page has no breeding tab, no ewe rows and no age/BCS eligibility reason',
    );
    await expect(office.getByRole('region', { name: 'Ewe rows' })).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Lamb, wool and cull-ewe sales show distinct grades and prices.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await office.getByRole('tab', { name: 'Sell' }).click();
    await expect(
      office.getByRole('region', { name: 'Cull quote' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the sell tab has one empty cull quote block and no lamb, wool or cull-ewe grade table',
    );
    await expect(office.getByRole('region', { name: 'Wool lot' })).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Paddock rest is visible and continuous grazing has a cost.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Pasture', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: paddock rest is only shown when a paddock exists, and no continuous-grazing cost is stated',
    );
    await expect(office.getByText(/continuous grazing/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A failed action leaves the flock unchanged and names the next step.', async ({
    page,
  }) => {
    await startFarm(page);
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const result = await submitTurn(request, sessionId, [
        {
          name: 'manage_livestock',
          args: { action: 'sell', herd_id: 'H-999', head: 1 },
        },
      ]);
      expect(result.ok, 'a sale of a missing herd is refused').toBe(false);
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a refused sale leaves cash unchanged',
      ).toBe(cashBefore);
    } finally {
      await stopSession(request, sessionId);
    }
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/blocks this sale/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the refusal is a code and a blocked badge; no surface names the next step in plain language',
    );
    await expect(office.getByText(/next valid action/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Every number (head, kg wool, BCS, days) is bounded, unit-labelled and defaulted; the clip kg and lamb value are labelled estimates until graded or sold.', async ({
    page,
  }) => {
    await startFarm(page);
    const chore = page
      .locator('button[data-game-action]:not([disabled])')
      .first();
    await chore.click();
    const action = page.getByRole('dialog');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the generic action form shows no bounded head/wool/BCS/day controls and no estimate label on a clip or lamb value',
    );
    await unitsOnNumbers(page);
    await expect(action.getByText(/head.*kg wool.*BCS.*days/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The mineral dialog states the exposed head, death-toll band, vet cost and 28-day withdrawal before "Feed anyway" can be pressed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await office.getByRole('tab', { name: 'Health' }).click();
    await expect(
      office.getByRole('region', { name: 'Mineral safety' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no mineral dialog states exposed head, death-toll band, vet cost and the 28-day withdrawal before a choice - the suggested product is printed as a raw id',
    );
    await expect(office.getByText(/death toll/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Shearing and sales end on an in-dialog receipt and also appear in the journal/inbox.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: the generic receipt carries no shearing or wool-sale details (heads shorn, kg, grade, price)',
    );
    const receipt = await runAction(page);
    expect(receipt.length, 'the receipt should say something').toBeGreaterThan(
      0,
    );
    await expect(
      page.getByRole('dialog').getByRole('region', { name: 'Shearing receipt' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The copper event is a persistent multi-day card with mortality, vet bill and withdrawal countdown, not a single toast.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await office.getByRole('tab', { name: 'Health' }).click();
    await expect(
      office.getByRole('region', { name: 'Withdrawal clocks' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no copper event card exists with mortality, a vet bill and a countdown; the only multi-day surface is the generic withdrawal clock list',
    );
    await expect(
      office.getByRole('region', { name: 'Copper event' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A test would fail if the cattle-mineral choice stopped carrying its copper warning or if a second shear became possible.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await office.getByRole('tab', { name: 'Health' }).click();
    await expect(
      office.getByRole('region', { name: 'Mineral safety' }),
    ).toBeVisible();
    await expect(
      office.getByRole('button', { name: /Shear now/ }),
    ).toHaveCount(0);
    test.fail(
      true,
      'gap: the cattle-mineral choice carries no copper warning and no shear action exists, so this test cannot yet fail when either disappears',
    );
    await expect(office.getByRole('region', { name: 'Copper warning' })).toBeVisible(
      { timeout: 2_000 },
    );
  });
});
