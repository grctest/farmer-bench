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
 * Beef cow-calf herd - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Cattle card on the map with herd head,
 * BCS, calving countdown and alerts; a Herd detail screen; calving-watch and
 * breeding suggestions.
 *
 * Analysis (Partially supported): the herd page has breeding, grazing and
 * health tabs with calving dates and a sale gate, but there is no calving
 * watch, no colostrum timer card, no sire choice, and no cull or wean
 * recommendation.
 */
const prompt = loadPrompt('plan-prompt/animals-03-beef-cow-calf.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can buy, feed, breed, calve, wean and sell without reading JSON or a tool name.', async ({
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
    await expect(
      office.getByRole('region', { name: 'Condition gauge' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no calving watch - a due date is one reproduction row with a days-left badge, the assist and colostrum verbs are generic catalog entries, and the readouts print tool names',
    );
    await expect(
      office.getByRole('region', { name: 'Breeding calendar' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Breeding, calving assist, colostrum and sale each have a preview and confirmation where irreversible.', async ({
    page,
  }) => {
    await startFarm(page);
    const chore = page
      .locator('button[data-game-action]:not([disabled])')
      .first();
    await chore.click();
    const action = page.getByRole('dialog');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(
      action.getByRole('button', { name: /^(Do it|Run check)$/ }),
    ).toBeHidden();
    await page.keyboard.press('Escape');
    await expect(action).toBeHidden();
    test.fail(
      true,
      'gap: only the shared action dialog is proven; no breeding, calving-assist, colostrum or sale dialog exists on the herd page',
    );
    await expect(
      page.getByRole('dialog', { name: /Assist calving/ }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Calving and sale outcomes land in the journal/inbox and can be inspected.', async ({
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
    await office.getByRole('tab', { name: 'History' }).click();
    await expect(
      office.getByRole('region', { name: 'Linked records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no calving event or calf sale exists on the opening flock, so neither outcome can be inspected',
    );
    await expect(
      office.getByRole('region', { name: 'Calving event card' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test("A cow's eligibility to breed shows the age/BCS reason when blocked.", async ({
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
      'gap: breeding eligibility is learned from a rejected call (BREEDING_NOT_READY, REBREEDING_TOO_SOON), not from disabled rows with reasons before the player tries',
    );
    await expect(
      office.getByRole('region', { name: 'Breeding eligibility' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Sire choice shows plain-language EPD differences and a conception-risk band.', async ({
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
      'gap: breed accepts sireId and method but the frontend maps no field for it, so a sire can only be typed into "More arguments" - no EPD copy and no conception band',
    );
    await expect(
      office.getByRole('region', { name: 'Sire picker' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The colostrum window is a visible, urgent timer with one action.', async ({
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
      'gap: the colostrum window exists only as an alert message - no calf card or timer UI renders it, and the opening flock has no newborn',
    );
    await expect(
      office.getByRole('region', { name: 'Colostrum window' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Heat stress is shown before it silently reduces conception.', async ({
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
      'gap: THI is a bare number with a colour tone and no "heat stress - moderate" text band, even though the herd publishes its threshold',
    );
    await expect(office.getByText(/heat stress/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Open or low-condition cows get a cull recommendation with a quote.', async ({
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
      'gap: the Sell tab is a list of linked records and the cull quote block is empty - cullQuote exists but no recommendation states the open days or condition with a quote',
    );
    await expect(office.getByText(/cull recommendation/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A calf sale and a cull-cow sale show distinct grades and prices.', async ({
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
      office.getByRole('region', { name: 'Sale gate' }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the sell tab has one empty cull quote block and no separate calf-sale and cull-cow quotes',
    );
    await expect(
      office.getByRole('region', { name: 'Calf quote' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Pasture rotation and hay reserve are visible and actionable.', async ({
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
      'gap: pasture rotation, hay reserve and the herd are split across three cards - "pasture days left" is never one number, and the pasture card offers no hay-reserve or rotation action',
    );
    await expect(office.getByRole('region', { name: 'Hay reserve' })).toBeVisible(
      { timeout: 2_000 },
    );
  });

  test('A failed action changes nothing and names the next step.', async ({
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

  test('Every number (head count, BCS, litres, days) is bounded, unit-labelled and defaulted; conception chance is labelled an estimate, never a promise.', async ({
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
      'gap: the generic action form shows no bounded head/BCS/litre/day controls and no conception-chance estimate',
    );
    await unitsOnNumbers(page);
    await expect(action.getByText(/head.*BCS.*litres.*days/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The breed and sell dialogs show cash before -> after and the consequence (calving date, calf value) before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const chore = page
      .locator('button[data-game-action]:not([disabled])')
      .first();
    await chore.click();
    const action = page.getByRole('dialog');
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(
      action.getByRole('button', { name: /^(Do it|Run check)$/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the review step shows no cash before -> after line and no calving-date or calf-value consequence',
    );
    await expect(action.getByText(/cash before\s*(->|→)\s*after/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Calving and sale results end on an in-dialog receipt and also land in the journal/inbox.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: the generic receipt carries no calving or sale settlement line and no calf reference',
    );
    const receipt = await runAction(page);
    expect(receipt.length, 'the receipt should say something').toBeGreaterThan(
      0,
    );
    await expect(
      page.getByRole('dialog').getByRole('region', { name: 'Calving receipt' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Disabled rows (ineligible cow, overgrazed paddock, closing colostrum window) each state their reason in text beside the control.', async ({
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
      'gap: there are no per-cow, paddock or colostrum rows to disable, let alone ones that state a reason beside the control',
    );
    await expect(
      office.getByRole('region', { name: 'Disabled rows' }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A test would fail if the colostrum countdown disappeared or if a calf loss stopped naming its cause.', async ({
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
      'gap: no colostrum countdown exists to disappear and no calf-loss record exists to stop naming its cause',
    );
    await expect(
      office.getByRole('region', { name: 'Calf loss cause' }),
    ).toBeVisible({ timeout: 2_000 });
  });
});
