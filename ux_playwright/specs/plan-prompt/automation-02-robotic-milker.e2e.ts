import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Robotic milker - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Dairy barn machine slot, an Automation
 * card, a "Milking covered today" chip on the herd, and service/power alerts.
 *
 * Analysis (Partially supported): the milker exists as an engine automation
 * asset with the exact 18,000,000¢ capital, 900,000¢ service, 6 kW load, 4 h
 * saved and 1.5 h residual labour, and the Equipment desk renders its
 * condition, rule state, service and resale beside a nightly log and power
 * panel; but the herd has no robot/manual/milked chip, there is no payback
 * panel, no "it stamps the day, it does not create milk" statement on the
 * milker card, and the manual milking fallback is not next to the robot card.
 *
 * Results (prompt_results/entity-readiness/automation/robotic-milker):
 * partially functional; findings 0 critical, 0 high, 5 medium, 7 low - the
 * stamp-only effect is honest and reaches the yield/mastitis formulas, but the
 * milker stamps dry or zero-head herds (RM-M1), service re-bills the annual fee
 * per wear cycle (RM-M2), labour is credited for worn or unbound assets
 * (RM-M3), schemas hide `linkedId`/`assetId` (RM-M4) and outage args are
 * rejected (RM-M5).
 */
const prompt = loadPrompt('plan-prompt/automation-02-robotic-milker.md');

/** The rule catalogue's own words for the milking rule. */
const MILKING_RULE =
  'Runs the milking pass for the bound dairy herd. The milker stamps the day; it creates no milk by itself.';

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
  test('A student can buy, bind and service the milker without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Automation', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no milker asset exists on the opening farm and buy_automation has no catalog chore, so there is no buy, bind or service flow and no rule drawer',
    );
    await expect(
      office.getByRole('region', { name: /Rule drawer/ }),
    ).toBeVisible();
  });

  test('The purchase shows a payback preview and requires confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText(MILKING_RULE)).toBeVisible();
    test.fail(
      true,
      'gap: no milker purchase dialog exists, so no payback estimate with assumptions is shown before confirmation; RM-M2 also re-bills the 900,000 c annual fee per ~100-night wear cycle (~4.19M/year against the advertised 900,000)',
    );
    await expect(office.getByText(/payback/i)).toBeVisible();
  });

  test('Nightly outcomes appear in the log and inbox.', async ({ page }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(
      office.getByRole('heading', { name: /Nightly farm log \(0\)/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the nightly log is empty and no milker outcome reaches the inbox - the last-run join can even read "Not published" after a successful rule night (it looks for `asset:<id>` while rule nights record the rule id), and get_automation_status omits the last execution (RM-L7)',
    );
    await expect(office.getByText(/Robotic milker/)).toBeVisible();
  });

  test('The UI never claims the robot creates milk; it marks the milking day.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    // The rule catalogue already states the stamp-only nature in words...
    await expect(office.getByText(MILKING_RULE)).toBeVisible();
    await expect(office.getByText(/creates no milk by itself/)).toBeVisible();
    test.fail(
      true,
      'gap: the stamp-only sentence lives only in the rule catalogue - no milker card states what it does and does not do, and no herd chip marks the milking day; the engine stamp is confirmed honest (no milk lot is minted; it feeds missedMilkingFactor and mastitis risk) but it also stamps dry or zero-head herds and always counts as applied (RM-M1)',
    );
    await expect(office.getByText(/What it does not do/i)).toBeVisible();
  });

  test('A power cut or worn condition stops it and offers manual milking.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(
      office.getByRole('heading', { name: 'Power & backup' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Equipment desk never links to the Dairy milking verbs, so an outage on the milker card offers no "Milk manually" button; RM-L2 also splits the gates - collect treats a condition>0 robot as a parlor substitute without checking power, while Night requires power but not condition',
    );
    await expect(
      office.getByRole('button', { name: /Milk manually/ }),
    ).toBeVisible();
  });

  test('The 40-head minimum and the asset cap are enforced clearly.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Automation', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the 40-head gate (SCALE_NOT_MET on dairy-cow head) and the 20-asset cap (RECORD_CAP_EXCEEDED) appear only after a refusal - the purchase form and card show neither',
    );
    await expect(office.getByText(/40 head/)).toBeVisible();
    await expect(office.getByText(/of 20|asset cap/i)).toBeVisible();
  });

  test('Labour saved and residual labour appear in the crew panel.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(
      page.getByText(/employed · wages, skills, and standing duties/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the crew panel has no automation labour line - 4 h saved and 1.5 h kept live only in the Equipment desk header; RM-M3 also credits the saving and charges 2,700 c/night upkeep for a worn or rule-unbound milker',
    );
    await expect(page.getByText(/4 h\/day saved/)).toBeVisible();
    await expect(page.getByText(/1\.5 h still needed/)).toBeVisible();
  });

  test('Resale updates cash and NAV once.', async ({ page }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(
      office.getByRole('heading', { name: 'Power & backup' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no milker asset exists, so no resale line, single cash update or NAV removal is shown; the engine prices resale at capital x condition and posts once, but RM-L5 leaves the bound rule pointing at the sold asset',
    );
    await expect(office.getByText(/resale/i).first()).toBeVisible();
    await expect(office.getByText(/NAV/).first()).toBeVisible();
  });

  test('The herd shows a clear "not milked" state when both paths fail.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Milk room')).toBeVisible();
    test.fail(
      true,
      'gap: the herd milking chip only reports done/due/missed - it never distinguishes robot, manual or not milked, and the robot path is not named; RM-M1 lets a dry or zero-head herd be stamped as milked',
    );
    await expect(office.getByText(/Not milked - action needed/)).toBeVisible();
  });

  test('The purchase dialog shows full price, upkeep, the 6 kW load, labour saved and kept, and a payback labelled estimate with its assumptions.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText(MILKING_RULE)).toBeVisible();
    test.fail(
      true,
      'gap: no purchase dialog exists - the 18,000,000¢ capital, 900,000¢ service, 6 kW load, 4 h saved, 1.5 h kept and the payback estimate with assumptions are never shown; with per-cycle repairs the cash upkeep exceeds the notional labour credit',
    );
    await expect(office.getByText(/18,000,000|180,000\.00/)).toBeVisible();
    await expect(office.getByText(/payback .*estimate/i)).toBeVisible();
  });

  test('Every money and power figure is unit-labelled and formatted; no raw rule name or asset id appears on a player surface.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText(MILKING_RULE)).toBeVisible();
    test.fail(
      true,
      'gap: the rule row prints the raw engine kind (set_milking) in monospace, and no money/power figures are shown for the milker at all; the profile is 6 kW and RM-M4 hides `assetId` from the provider schema',
    );
    await expect(office.getByText(/6 kW/)).toBeVisible();
  });

  test('Buying, binding and servicing end on an in-dialog receipt; nightly outcomes post to the log and inbox.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(
      office.getByRole('heading', { name: /Nightly farm log/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no milker buy, bind or service action has a receipt (asset, rule, herd, next stamp), and the log has no milker outcome to post',
    );
    await expect(office.getByText(/next night/i)).toBeVisible();
  });

  test('The herd chip distinguishes "milked by robot", "milked manually" and "not milked", each with the next action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Milk room')).toBeVisible();
    test.fail(
      true,
      'gap: no herd chip distinguishes robot, manual and not milked - MilkingPanel shows done/due/missed only, and lastMilkDay/missedMilkings are not projected',
    );
    await expect(office.getByText(/Milked today by robot/)).toBeVisible();
    await expect(office.getByText(/Milked manually/)).toBeVisible();
  });

  test('A test would fail if the UI claimed the robot creates milk or if a power cut stopped offering manual milking.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    // The no-milk claim is already stated in the rule catalogue...
    await expect(office.getByText(/creates no milk by itself/)).toBeVisible();
    test.fail(
      true,
      'gap: with no robot and no manual-milking link in the Equipment desk, neither invariant can be exercised end to end; RM-L2 is the concrete counterexample - the collect gate accepts an unpowered robot while the Night gate refuses it',
    );
    await expect(
      office.getByRole('button', { name: /Milk manually/ }),
    ).toBeVisible();
  });
});
