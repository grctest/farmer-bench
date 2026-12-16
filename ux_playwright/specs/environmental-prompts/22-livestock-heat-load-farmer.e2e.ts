import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  openTray,
  runAction,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Livestock heat load farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Animals desk heat card and thermal-band
 * chip, the Weather strip, the ration panel, the shelter drawer, the breeding
 * tab's heat note, Heat event cards in the journal, and the season recap.
 *
 * Analysis (Partially supported): the herd page shows a THI number, wind
 * chill, a heat threshold and heat/cold danger flags, and the shelter and
 * microclimate settings exist as engine tools; but there is no thermal-band
 * chip, no heat card with intake, milk and conception lines, no shelter drawer
 * with relief, cost and duration, no fertility heat note, and no heat recap.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/livestock-heat-load-farmer):
 * Partial - heat is live in the Night tick with real bands, intake loss and
 * priced shelter relief; findings 1 high, 4 medium, 3 low (HL-01..HL-08).
 */
const prompt = loadPrompt('environmental-prompts/22-livestock-heat-load-farmer.md');

/** One engine session for authority checks; always stopped. */
async function engineSession(
  page: Page,
  run: (sessionId: string) => Promise<void>,
): Promise<void> {
  const { sessionId } = await createSession(page.request);
  try {
    await run(sessionId);
  } finally {
    await stopSession(page.request, sessionId);
  }
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("The herd card separates the weather thermal band from the herd's observed heat response.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('group', { name: /^Herd / }).first(),
    ).toBeVisible();
    await office.getByRole('button', { name: /Open herd page/ }).first().click();
    await expect(
      office.getByRole('region', { name: 'Condition gauge' }),
    ).toBeVisible();
    // Results layer: the thermal block is published per herd.
    await engineSession(page, async (sessionId) => {
      const status = await submitTurn(page.request, sessionId, [
        { name: 'get_herd_status' },
      ]);
      expect(status.ok).toBe(true);
      expect(
        JSON.stringify(status),
        'the herd status carries the weather thermal block',
      ).toMatch(/thermal|heatThreshold|heatDanger/);
    });
    test.fail(
      true,
      'gap: THI, wind chill, threshold and danger flags are plain rows in the Grazing tab (not offered for the opening poultry herd) with no named band chip, and nothing labels which row is weather and which is the herd (HL-08: heat danger is reported from the THI band while fertility already falls from 27 C)',
    );
    await expect(office.getByText(/thermal band/i)).toBeVisible({
      timeout: 2_000,
    });
    await expect(office.getByText(/weather only/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Heat-adjusted intake is visible before feeding, and offered versus consumed reconciles.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    await page.getByRole('button', { name: /Open herd page/ }).first().click();
    const tabs = page.getByRole('tablist', { name: 'Herd page sections' });
    await expect(tabs).toBeVisible();
    await tabs.getByRole('tab', { name: 'Feed' }).click();
    const ration = page.getByRole('region', { name: 'Ration' }).first();
    await expect(ration).toBeVisible();
    // Results layer: the ration status is published, but with no consumed figure.
    await engineSession(page, async (sessionId) => {
      const status = await submitTurn(page.request, sessionId, [
        { name: 'get_herd_status' },
      ]);
      expect(status.ok).toBe(true);
      expect(JSON.stringify(status)).toContain('herdRationStatus');
    });
    test.fail(
      true,
      'gap: the Ration card shows completeness, components and a switch clock only - no heat-adjusted offer before feeding, no consumed figure and no spoilage reconciliation (HL-02: the heat intake cut never reduces feed demand or consumption; HL-01 double-counts the penalty for unmanaged layer flocks)',
    );
    await expect(ration.getByText(/heat.adjusted/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Shade and cooling show relief, cost and duration before confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const search = page.getByRole('textbox', { name: 'Search chores' });
    await search.fill('Shade');
    await expect(search).toHaveValue('Shade');
    test.fail(
      true,
      'gap: there is no shelter drawer, and no shade or cooling action previews relief, cost and duration - shelter is an All-tools form with no Guided verb (HL-06: ventilation relief has a setup fee but no operating cost or power gate)',
    );
    await expect(
      page.getByRole('region', { name: /shelter drawer/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The conception heat impact is attributed only where the engine publishes it; otherwise an unavailable state is shown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    await page.getByRole('button', { name: /Open herd page/ }).first().click();
    const tabs = page.getByRole('tablist', { name: 'Herd page sections' });
    await expect(tabs).toBeVisible();
    test.fail(
      true,
      'gap: the Breeding tab shows the timeline only (and is not offered for the opening poultry herd); no conception chance or heat share is projected, so no "Heat impact unavailable" state exists either (HL-03: three heat-fertility authorities disagree across reproduction paths)',
    );
    await expect(page.getByText(/heat impact unavailable/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A heat hazard warns while at least one mitigation action is still available.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: alerts appear as a generic block and no heat event card names what mitigation was in place, so no hazard warns beside an available action (HL-04 truncates husbandry notices to three; HL-05 forecast heat alerts use a hardcoded seed and cover only layers/feedlots)',
    );
    await expect(office.getByText(/heat hazard/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The season recap compares mitigated and unmitigated heat days with their cost.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await expect(
      page.getByRole('region', { name: /Journal turns/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the recap has a heat-dome row only - no mitigated versus unmitigated heat days and no cost lines',
    );
    await expect(page.getByText(/mitigated heat days/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A shelter or ration change ends in an in-dialog receipt with the herd, action, relief, cost and duration, and the settled herd response arrives separately labelled.', async ({
    page,
  }) => {
    await startFarm(page);
    const receipt = await runAction(page);
    expect(receipt.length, 'the receipt should say something').toBeGreaterThan(
      0,
    );
    test.fail(
      true,
      "gap: the generic receipt names the outcome but not the herd, relief, cost or duration, and no settled herd response arrives as a separate labelled update (HL-07: the heat-loss notice even points at predation control)",
    );
    expect(receipt, 'the receipt should carry the relief').toMatch(/relief/i);
  });

  test('The shelter drawer preselects the herd and paddock, uses bounded unit-labelled steppers for units and fans, and shows water draw read-only.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no shelter drawer - no herd or paddock preselected, no bounded shade-unit or fan steppers, no read-only water draw',
    );
    await expect(page.getByLabel(/fans/i)).toBeVisible({ timeout: 2_000 });
  });

  test('A shelter unit assigned elsewhere is a disabled option naming the other herd, with reassign offering its loss preview.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no shelter unit picker exists, so an assigned unit cannot appear disabled with the other herd named, and no reassign offers a loss preview',
    );
    await expect(office.getByText(/with the .* herd/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A missing fertility heat share reads "Heat impact unavailable", distinct from a zero penalty.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no fertility heat share is rendered at all, so there is no unavailable state to distinguish from a zero penalty or to keep the base chance visible (HL-08: the danger flag stays false through the band where fertility is lost)',
    );
    await expect(office.getByText(/heat impact unavailable/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The Animals desk at 360 px has no horizontal overflow, the shelter drawer is axe serious/critical clean, and the band chip is announced as its word plus "weather only".', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no shelter drawer and no band chip, so neither their axe run nor a "weather only" accessible name can be checked',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(page.getByText(/weather only/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test("A test names the behaviour: the ration's offered and consumed figures reconcile on one authoritative row.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    await page.getByRole('button', { name: /Open herd page/ }).first().click();
    const tabs = page.getByRole('tablist', { name: 'Herd page sections' });
    await expect(tabs).toBeVisible();
    await tabs.getByRole('tab', { name: 'Feed' }).click();
    const ration = page.getByRole('region', { name: 'Ration' }).first();
    await expect(ration).toBeVisible();
    test.fail(
      true,
      "gap: the ration card prints one completeness figure and no offered versus consumed pair, so there is no authoritative reconciliation row (HL-02: consumption never falls with heat intake)",
    );
    await expect(ration.getByText(/offered/i)).toBeVisible({ timeout: 2_000 });
  });
});
