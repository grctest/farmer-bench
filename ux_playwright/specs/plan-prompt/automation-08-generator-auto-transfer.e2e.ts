import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Generator auto-transfer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Power card in the HUD, a Transfer switch
 * card in Holdings, a storm alert, and a "running on backup" badge on
 * dependent machines.
 *
 * Analysis (Partially supported): the Power & backup panel is the strongest
 * automation surface in the dashboard: grid status with text, generator
 * capacity and fuel, automation load, transfer-switch state, a backup-reserve
 * gauge with the two-night target labelled an estimate, paused automation,
 * alerts, and Refuel/Report-outage verbs, with the generator-versus-switch
 * distinction written out and a glossary entry for each; but there is no storm
 * drill, no per-machine "running on backup" badge, no list of stopped machines
 * with manual fallbacks, and the switch's own card never states that it is
 * notice-only.
 *
 * Results (prompt_results/entity-readiness/automation/generator-auto-transfer):
 * partially functional; findings 0 critical, 0 high, 5 medium, 6 low - the
 * purchase really installs 20 kW and a 200 L tank and the Night effect is
 * honestly notice-only, but the `security` rule kind is shared with the yard
 * camera and `assetId` is hidden (GN-M1), service re-bills the annual fee
 * (GN-M2), upkeep is charged for worn or unbound assets (GN-M3), schemas hide
 * `linkedId`/`assetId` (GN-M4) and outage args are rejected (GN-M5).
 */
const prompt = loadPrompt('plan-prompt/automation-08-generator-auto-transfer.md');

/** Open the Equipment desk, where the Power & backup card lives. */
async function equipment(page: Page): Promise<Locator> {
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Power & backup' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can buy the switch, bind the rule and respond to an outage without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    // The power block is always present with its honest state...
    await expect(office.getByText('Grid & backup')).toBeVisible();
    test.fail(
      true,
      'gap: no transfer switch asset exists, so there is no buy, bind-rule or outage-response flow - only the manual report_grid_outage form; GN-M1: `security` is shared with the yard camera, so with both installed an unbound rule is ambiguous',
    );
    await expect(
      office.getByRole('region', { name: /Transfer switch/ }),
    ).toBeVisible();
  });

  test('Purchase, refuel and service show a preview and confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Grid & backup')).toBeVisible();
    test.fail(
      true,
      'gap: no purchase, refuel or service dialog for the switch exists with a preview before confirmation - refuel is a bare litres number and the generic preview reports no resulting nights; GN-M2 re-bills 160,000 c per outage-wear cycle on top of the annual charge',
    );
    await expect(
      office.getByRole('spinbutton', { name: /litres/i }),
    ).toBeVisible();
  });

  test('Outage and fuel events appear in the journal/inbox and are inspectable.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    const turns = page.getByRole('region', { name: /Journal turns/ });
    await expect(turns).toBeVisible();
    test.fail(
      true,
      'gap: no outage or fuel event is posted to the journal for inspection; the power seam posts fuel burn and exhaustion, but no player-readable outage receipt is kept',
    );
    await expect(turns.getByText(/outage/i)).toBeVisible();
  });

  test('The two-night reserve line is visible on the fuel gauge.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Grid & backup')).toBeVisible();
    test.fail(
      true,
      'gap: the backup-reserve gauge only renders when the power seam is published with a reserve; there is no fuel gauge drawn with a two-night line on the opening farm (GENERATOR_LOW_RESERVE_NIGHTS = 2 is engine truth)',
    );
    await expect(office.getByText(/two-night/i)).toBeVisible();
  });

  test('Machines on backup are listed, and machines that stopped are listed with manual fallbacks.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Grid & backup')).toBeVisible();
    test.fail(
      true,
      'gap: the power card lists paused automation only as bare ids with kW, with no backup list of running machines and no stopped-machines list with manual fallbacks; `powerAvailable` gates every powered automation',
    );
    await expect(office.getByText(/running on backup/i)).toBeVisible();
  });

  test('The transfer switch is clearly distinguished from the generator infrastructure asset.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Grid & backup')).toBeVisible();
    test.fail(
      true,
      'gap: the distinction is one paragraph inside the power card (and only when the power seam is published); there is no separate transfer-switch card with its condition beside generator capacity - the two generator concepts share a word but not a record',
    );
    await expect(
      office.getByRole('region', { name: 'Transfer switch' }),
    ).toBeVisible();
  });

  test("The switch's notice-only nature is stated, with the real benefit attributed to powered machines.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Grid & backup')).toBeVisible();
    test.fail(
      true,
      'gap: no switch card states that it is notice-only and produces no product, and no benefit is attributed to specific machines that keep running - only a glossary entry and an engine message carry it; AUTOMATION_ASSET_EFFECTS.generator_auto_transfer = "notice_only" is honest in the engine',
    );
    await expect(office.getByText(/does not produce a product/i)).toBeVisible();
  });

  test('Power loss and worn condition are recoverable with named actions.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Grid & backup')).toBeVisible();
    test.fail(
      true,
      'gap: no switch exists to lose power or wear out, so no named recovery action (refuel, service, bind) is offered on its card; a worn switch really disables backup through `generatorUsable`, and OUTAGE_FUEL_EXHAUSTED names refuel_generator',
    );
    await expect(office.getByText(/switch is worn out/i)).toBeVisible();
  });

  test('Resale updates cash and NAV once.', async ({ page }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(
      office.getByRole('heading', { name: 'Power & backup' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no switch asset exists, so no resale line, single cash update or NAV removal is shown; resale clears generatorKw, generatorFuelL and autoTransfer once, but GN-L5 leaves the bound rule pointing at the sold asset',
    );
    await expect(office.getByRole('region', { name: 'Resale' })).toBeVisible();
  });

  test('Refuel is bounded by tank capacity, unit-labelled in litres, and previews the cost and resulting reserve nights before confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Grid & backup')).toBeVisible();
    test.fail(
      true,
      'gap: refuel is an unbounded bare number - the tank capacity (200 L) is not in the power seam, there is no fill-to-reserve default and no reserve-nights preview; the burn is 0.05 L/kW-night with a 1 L floor, so a 20 kW unit burns 1 L/night (GN-L1 burns by capacity, not carried load)',
    );
    await expect(office.getByText(/reserve .* nights/i)).toBeVisible();
  });

  test('The two-night reserve line is visible on the gauge, and reserve nights are labelled an estimate until measured.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Grid & backup')).toBeVisible();
    test.fail(
      true,
      'gap: no reserve gauge with the two-night planning line and an "(estimate)" label is rendered without a published power seam with reserve; the gauge is the strongest existing surface when the seam is published',
    );
    await expect(office.getByText(/planning guide/i)).toBeVisible();
  });

  test('A missing fuel reading says "fuel not available" rather than 0 nights, and the drill step list is usable with a keyboard and a screen reader.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Grid & backup')).toBeVisible();
    test.fail(
      true,
      'gap: no "fuel not available" state exists and there is no storm drill step list at all - the only outage control is a form asking for a day count; GN-M5 rejects the advertised `extend`/`cause` arguments',
    );
    await expect(office.getByText(/fuel not available/i)).toBeVisible();
  });

  test('At 360 px the Power card and dialogs do not overflow horizontally, and axe is clean with the refuel dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await equipment(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no refuel dialog to open, so its 360 px layout and axe result cannot be checked',
    );
    await axeClean(page, { dialog: true });
    await expect(
      page.getByRole('dialog').getByRole('region', { name: 'Refuel dialog' }),
    ).toBeVisible();
  });

  test("The transfer switch's notice-only nature is stated on its card, and the backup list attributes the benefit to the machines that keep running.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Grid & backup')).toBeVisible();
    test.fail(
      true,
      'gap: no transfer-switch card states the notice-only nature, and no backup list attributes the benefit to named machines - the switch power badge can even read 0 kW without the explainer beside it',
    );
    await expect(office.getByText(/notice-only/i)).toBeVisible();
    await expect(
      office.getByRole('region', { name: /Backup machines/ }),
    ).toBeVisible();
  });
});
