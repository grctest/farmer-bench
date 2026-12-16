import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Ventilation controller - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Machinery card in Holdings, a Barn climate
 * widget, a frost-night alert, and the herd health chip.
 *
 * Analysis (Partially supported): the ventilation controller is a real asset
 * (1,800,000¢ capital, 120,000¢ annual maintenance, 4 kW, 0.75 h saved, 0.25 h
 * kept, 40-head gate, frost_heater rule) and its condition, power, rule state,
 * service and sell verbs appear on the Equipment automation card with a
 * nightly log; but there is no barn climate widget, no frost-tonight chip tied
 * to it, no herd-health chip beside the machine, and the only honest effect
 * sentence is the engine's generic "held confinement health steady", which
 * never mentions frost even though the rule summary promises frost protection.
 *
 * Results (prompt_results/entity-readiness/automation/ventilation-controller):
 * partially functional; findings 0 critical, 0 high, 5 medium, 6 low - the
 * `frost_heater` rule has no frost, weather or thermal-stress gate and is a
 * flat +0.5 health drip for confined herds (VC-M1); service re-bills the annual
 * fee per wear cycle (VC-M2), labour is credited for worn or unbound assets
 * (VC-M3), schemas hide `linkedId`/`assetId` (VC-M4) and outage args are
 * rejected (VC-M5).
 */
const prompt = loadPrompt('plan-prompt/automation-04-ventilation-controller.md');

/** The rule catalogue's own words for the frost rule. */
const FROST_RULE =
  'Turns on frost protection for the bound site when a frost is forecast.';

/** Open the Equipment desk, where the Automation card and Power panel live. */
async function equipment(page: Page): Promise<Locator> {
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: /Nightly farm log/ }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can buy, bind and service the controller without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Automation', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no ventilation controller asset exists and buy_automation has no catalog chore, so there is no buy, bind or service flow and no rule drawer',
    );
    await expect(
      office.getByRole('region', { name: /Rule drawer/ }),
    ).toBeVisible();
  });

  test('Purchase and service show a preview and confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText(FROST_RULE)).toBeVisible();
    test.fail(
      true,
      'gap: no controller purchase or service dialog exists - capital (1,800,000 c), the 4 kW draw and the 120,000¢ fee are never previewed before confirmation; VC-M2 re-bills 120,000 c per ~100-night wear cycle (~558k/year against the advertised 120,000)',
    );
    await expect(office.getByText(/120,000/)).toBeVisible();
  });

  test('Frost-night outcomes appear in the log and inbox.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(
      office.getByRole('heading', { name: /Nightly farm log \(0\)/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the log is empty and no frost-night outcome reaches the inbox - the effect message never says which herd or what changed, and the last-run join can miss a rule night (VC-L1 also omits the last execution from get_automation_status)',
    );
    await expect(office.getByText(/Frost protection/)).toBeVisible();
  });

  test('The rule-bound state is visible and an unbound controller does nothing.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    // The catalogue row is honest about no standing rule today...
    await expect(office.getByText(FROST_RULE)).toBeVisible();
    await expect(office.getByText('no rule').first()).toBeVisible();
    test.fail(
      true,
      'gap: the unbound state is only a catalogue badge - there is no controller card reading "No rule - idle", and the only effect line is the vague "held confinement health steady"; VC-M1 (Medium): the effect reads no weather, frost event, temperature or thermallyStressed value, so the frost-heater rule is a flat +0.5 health drip for confined herds every Night',
    );
    await expect(office.getByText(/No rule - idle/)).toBeVisible();
  });

  test('Power loss stops it and names the next action.', async ({ page }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(
      office.getByRole('heading', { name: 'Power & backup' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: with no controller asset there is no stopped state and no named next action - the power panel reports aggregate load only; the power gate itself is live (4 kW against backup, `power_unavailable` notice)',
    );
    await expect(office.getByText(/Check power/)).toBeVisible();
  });

  test('Condition decay and the service alert are visible.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Automation', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no installed controller means no condition gauge with the 10% marker and no service alert on the HUD; the engine decs one point per executed night and alerts at AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10',
    );
    await expect(
      office.getByRole('progressbar', { name: 'Condition' }),
    ).toBeVisible();
  });

  test('The 40-head minimum and cap are enforced clearly.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Automation', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the 40-head gate (SCALE_NOT_MET) and the 20-asset cap (RECORD_CAP_EXCEEDED) appear only after a refusal; the cap header renders only once an asset exists',
    );
    await expect(office.getByText(/40 head/)).toBeVisible();
    await expect(office.getByText(/of 20|asset cap/i)).toBeVisible();
  });

  test('Labour saved and remaining appear in the crew panel.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(
      page.getByText(/employed · wages, skills, and standing duties/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the crew panel carries no automation labour line - 0.75 h saved and 0.25 h kept live only in the Equipment desk header; VC-M3 credits the saving and charges 450 c/night upkeep for a worn or rule-unbound controller',
    );
    await expect(page.getByText(/0\.75 h\/day saved/)).toBeVisible();
  });

  test('Resale updates cash and NAV once.', async ({ page }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(
      office.getByRole('heading', { name: 'Power & backup' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no controller asset exists, so no resale line, single cash update or NAV removal is shown; the engine prices resale at capital x condition and posts once, but VC-L4 leaves the bound rule pointing at the sold asset',
    );
    await expect(office.getByText(/resale/i).first()).toBeVisible();
  });

  test('The controller card shows the bound barn and herd, the `frost_heater` rule as bound or unbound in player words, the 4 kW load and the condition with the 10% marker.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    // The plain rule sentence exists in the catalogue...
    await expect(office.getByText(FROST_RULE)).toBeVisible();
    test.fail(
      true,
      'gap: no controller card names a bound barn or herd, shows the 4 kW chip and a condition gauge with the 10% marker - the asset card prints a raw target id and raw rule kind; VC-M4 hides `assetId` from the provider schema',
    );
    await expect(office.getByText(/4 kW/)).toBeVisible();
  });

  test('Buy and Service preview the cash line, the power change and the exact frost-night effect before confirmation, and the receipt settles each once.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText(FROST_RULE)).toBeVisible();
    test.fail(
      true,
      'gap: the generic tool-index forms preview nothing about cash, power or the exact frost-night effect, and no receipt settles each once; VC-L5 also leaves the engine service function without the 100%-condition guard',
    );
    await expect(office.getByText(/cash before/i)).toBeVisible();
    await expect(office.getByText(/health \+\d/)).toBeVisible();
  });

  test('An unbound, unpowered or worn controller is shown as idle with the reason, and the night log never claims a health gain it did not apply.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('no rule').first()).toBeVisible();
    test.fail(
      true,
      'gap: a capped herd is a silent no-op - the effect returns no notes when health is 100, yet the execution still records asset_executed:ventilation_controller, and no idle-with-reason chip exists (VC-L2 adds no note when no confined herd needs health)',
    );
    await expect(office.getByText(/Idle -/)).toBeVisible();
  });

  test('The climate widget reads temperature, humidity and heat index with units, and a missing reading says "not available" rather than 0.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText(FROST_RULE)).toBeVisible();
    test.fail(
      true,
      'gap: there is no barn climate widget at all - no temperature, humidity or heat index row, and no "not available" state; only the outdoor weather strip and the herd THI exist elsewhere, so the widget must say "outdoor" rather than invent a barn sensor',
    );
    await expect(
      office.getByRole('region', { name: /Barn climate/ }),
    ).toBeVisible();
    await expect(office.getByText(/not available/i).first()).toBeVisible();
  });

  test('At 360 px the widget and dialogs do not overflow horizontally, and axe is clean with the rule picker open.', async ({
    page,
  }) => {
    await startFarm(page);
    await equipment(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no climate widget and no rule picker dialog to open, and the rule Edit/Cancel pair shares one line instead of wrapping',
    );
    await axeClean(page, { dialog: true });
    await expect(
      page.getByRole('dialog').getByRole('combobox', { name: /rule/i }),
    ).toBeVisible();
  });
});
