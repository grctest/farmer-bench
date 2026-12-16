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
  batchRollsBack,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Lime-capable spreader - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Lime needed" card when a field is below
 * the pH target; a Lime Planner with a pH gauge and expected delta; a
 * kit-required card; a next-season pH response card.
 *
 * Analysis (Partially supported): the Lime card is the strongest equipment
 * surface in the dashboard, with a pH gauge against the target band, the
 * engine's tons-per-acre recommendation, expected pH delta, stale-lime badge,
 * kit state and one-click buy/kit paths, but the incorporation choice that
 * decides whether the pH step is 30% or full is not on the form, lime lots have
 * no freshness date, and the 7-day spreader lead has no tracker.
 *
 * Results (prompt_results/entity-readiness/equipment/lime-capable-spreader):
 * partially functional; the lime loop is source-verified end to end and
 * economics are not established; findings 1 high (LIME-WIDTH-CAPACITY the order
 * is planned at 6 m, not the 12.2 m spreader), 4 medium (LIME-HOPPER-CAP,
 * LIME-INVENTORY-OVERSOLD, COLD-EXPOSURE-CAP, USED-BASIS) and 2 low
 * (COLD-WEAR-VALUE, LAYUP-DEAD-BRANCH).
 */
const prompt = loadPrompt('plan-prompt/equipment-24-lime-capable-spreader.md');

/**
 * The Fields desk, which carries the Lime decision card. The opening farm owns
 * no lime spreader, so the card explains the kit requirement and shows the
 * field's pH verdict; that is the honest surface a lime test starts from.
 */
async function lime(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Fields');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Lime', exact: true }),
  ).toBeVisible();
  await expect(
    office.getByText(/The spreader needs the lime kit to carry lime/),
  ).toBeVisible();
  await expect(office.getByText('No lime kit installed')).toBeVisible();
  return office;
}

/** Open a tool from the office's full tool index by its player label. */
async function openTool(page: Page, label: string): Promise<Locator> {
  await page.getByRole('button', { name: 'More tools' }).click();
  const index = page.getByRole('dialog', { name: 'All farm tools' });
  await expect(index).toBeVisible();
  await index.getByRole('textbox', { name: 'Search tools' }).fill(label);
  await index.locator('ul button').first().click();
  const action = page
    .getByRole('dialog')
    .filter({ has: page.getByRole('button', { name: 'Review' }) });
  await expect(action).toBeVisible();
  return action;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can lime a deficient field without reading JSON or a tool name.', async ({
    page,
  }) => {
    const office = await lime(page);
    await plainLanguage(page);
    const spread = office.getByRole('button', { name: 'Spread lime' });
    await expect(spread).toBeVisible();
    await expect(spread).toBeDisabled();
    test.fail(
      true,
      'gap: no spreader is owned, so Spread lime is refused with "Add the lime kit to a spreader first" and the card offers no guided path to buy one',
    );
    await expect(office.getByRole('button', { name: /Add lime kit/ })).toBeVisible();
  });

  test('The kit requirement is explained and fixable in one click.', async ({
    page,
  }) => {
    const office = await lime(page);
    test.fail(
      true,
      'gap: the kit requirement is explained, but no spreader is owned so no one-click Add lime kit action is offered; the engine refusal is LIME_SPREADER_REQUIRED with enablingTool configure_machine (buy_machine when no spreader is owned)',
    );
    await expect(
      office.getByRole('button', { name: /Add lime kit/ }),
    ).toBeVisible();
  });

  test('The expected pH delta is shown before tons are spent.', async ({
    page,
  }) => {
    const office = await lime(page);
    // The pH gauge and the engine recommendation are real.
    await expect(office.getByText('pH · F-001', { exact: true })).toBeVisible();
    await expect(
      office.getByText(/t\/ac recommended|No lime needed to reach the target|No lime rate recommended/),
    ).toBeVisible();
    if ((await office.getByText(/\d t\/ac recommended/).count()) > 0) {
      await expect(
        office.getByText(/\(est\. \+\d/),
        'the pH delta is labelled a forecast',
      ).toBeVisible();
    } else {
      await expect(
        office.getByText(/No lime needed to reach the target|No lime rate recommended/),
      ).toBeVisible();
    }
  });

  test('Stale lime and an already-sufficient field produce plain warnings.', async ({
    page,
  }) => {
    const office = await lime(page);
    await expect(
      office.getByText(
        /Acidic - lime will help|In band - lime is unlikely to pay|At ceiling - cannot lime/,
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: sufficiency is only a verdict badge and staleness a boolean badge with no lot date - neither reaches the spread preview as a warning',
    );
    await expect(
      office.getByText(/already in the target band/i),
    ).toBeVisible();
  });

  test('The 7-day lead is visible before purchase and tracked after.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Shop', exact: true }).click();
    const shop = page.getByRole('dialog', { name: 'Farm shop' });
    await shop.getByRole('button', { name: 'equipment', exact: true }).click();
    await shop
      .locator('ul button', { hasText: 'Lime-capable spreader' })
      .first()
      .click();
    // The dealer row states the lead before purchase.
    await expect(shop.getByText('7 day lead')).toBeVisible();
    await shop.getByRole('button', { name: 'Close' }).click();
    // Engine authority (stage 2): a new spreader is 2,400,000 c and unusable
    // until the seven-day lead clears.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const bought = await submitTurn(request, sessionId, [
        { name: 'buy_machine', args: { equipmentId: 'lime_capable_spreader' } },
      ]);
      expect(
        bought.ok,
        `the spreader should be orderable: ${bought.code}`,
      ).toBe(true);
      expect(bought.results[0]?.details?.['purchasePriceCents']).toBe(2_400_000);
      expect(bought.results[0]?.details?.['leadTimeDays']).toBe(7);
      expect(
        bought.results[0]?.details?.['delivered'],
        'the spreader is not usable before its lead clears',
      ).toBe(false);
    } finally {
      await stopSession(request, sessionId);
    }
    await openOffice(page, 'Fields');
    test.fail(
      true,
      'gap: the lead is a shop fact - nothing compares the 7-day delivery with the field window or tracks the arrival afterwards',
    );
    await expect(
      page.getByRole('region', { name: 'Delivery tracker' }),
    ).toBeVisible();
  });

  test('Lime tons, hours, diesel and cash change exactly once.', async ({
    page,
  }) => {
    await lime(page);
    test.fail(
      true,
      'gap: no lime receipt shows tons, hours, diesel and cash settling exactly once',
    );
    await expect(
      page.getByRole('region', { name: 'Settled lime receipt' }),
    ).toBeVisible();
  });

  test('The lime log and pH response are inspectable.', async ({ page }) => {
    const office = await lime(page);
    test.fail(
      true,
      'gap: only a limeStatus badge exists - no lime log and no measured pH response are kept',
    );
    await expect(office.getByRole('region', { name: 'Lime log' })).toBeVisible();
  });

  test('Retrying a rejected job does not double-charge or double-apply.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: a failed batch is not rolled back for the player - no receipt carries the rolledBack flag, so a retry cannot be shown to avoid a double post',
    );
    await batchRollsBack(page);
  });

  test('No raw tool name, JSON or id appears on the lime surface; the lime lot is chosen by name with its freshness date, and the field by name with its pH.', async ({
    page,
  }) => {
    const office = await lime(page);
    await expect(office.getByText('pH · F-001', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: there is no lime lot picker at all - inventory is one summed tonnage badge with no lot names or freshness dates, and the field row leads with its code',
    );
    await expect(office.getByRole('combobox', { name: /lime lot/i })).toBeVisible();
  });

  test('Tons are bounded (recommendation band and the hopper only if it binds), unit-labelled and defaulted to the recommendation.', async ({
    page,
  }) => {
    await lime(page);
    const action = await openTool(page, 'Apply lime');
    const tons = action.getByRole('spinbutton', { name: /tons/i });
    await expect(tons).toBeVisible();
    await expect(tons).toHaveAttribute('min', '0');
    test.fail(
      true,
      'gap: the tons field has no recommendation-band maximum and no default from the engine rate, and the hopper load count is never shown',
    );
    await expect(tons).toHaveValue(/\d/);
  });

  test('The pH delta is labelled a forecast, and an untested field shows "pH not tested" instead of a mid-band marker.', async ({
    page,
  }) => {
    const office = await lime(page);
    await expect(office.getByText('pH · F-001', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: an untested field renders no gauge at all (only a "No pH reported" badge), so there is no "pH not tested" marker to misread as mid-band',
    );
    await expect(office.getByText('pH not tested')).toBeVisible();
  });

  test('The kit requirement is explained and fixable in one click, and the receipt keeps the settled tons, date and pH forecast.', async ({
    page,
  }) => {
    await lime(page);
    test.fail(
      true,
      'gap: no lime receipt keeps the settled tons, application date or pH forecast',
    );
    await expect(
      page.getByRole('region', { name: 'Lime receipt' }),
    ).toBeVisible();
  });

  test('At 360 px the planner has no horizontal overflow and axe is clean; a test names the kit refusal path (refused, kit added, then allowed).', async ({
    page,
  }) => {
    const office = await lime(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the kit refusal path cannot complete - no spreader is owned, so the kit can never be added and Spread lime can never be allowed (LIME_SPREADER_REQUIRED, enablingTool configure_machine); LIME-WIDTH-CAPACITY also plans every lime order at the legacy 6 m width rather than the spreader\'s published 12.2 m',
    );
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('button', { name: 'Spread lime' }),
    ).toBeEnabled();
  });
});
