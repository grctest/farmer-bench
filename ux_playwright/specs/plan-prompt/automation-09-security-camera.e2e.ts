import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Security camera - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Protect the farm" task card with a
 * four-step checklist, a camera detail card, a night report entry, and a
 * low-condition follow-up card.
 *
 * Analysis (Partially supported): the camera exists as a real automation asset
 * with the exact 400,000¢ capital, 30,000¢ annual service, 0.5 kW load and
 * 0.1 h/day labour effect, and the Equipment desk shows its condition gauge,
 * rule chip, service fee and nightly notice beside the power panel; but no
 * screen presents it as a security asset: there is no camera card with a
 * bound-rule toggle and a single next action, no per-asset night report that
 * says "Ran" or "Skipped: no power", no theft-loss comparison or labelled
 * deterrence breakdown, and the Security desk declares the already-published
 * deterrence factor "unavailable".
 *
 * Results (prompt_results/entity-readiness/automation/security-camera):
 * partially functional; findings 0 critical, 0 high, 6 medium, 6 low - the
 * deterrence seam is real (CAMERA_LOSS_SHARE = 0.25, times controls, fresh
 * patrol and exposure, clamped to [0.05, 1]) and the Night effect is honestly
 * notice-only, but an unbound camera never wears (SC-M6), `security` is shared
 * with the transfer switch (SC-M1), service re-bills the annual fee (SC-M2),
 * labour is credited for worn or unbound cameras (SC-M3), schemas hide
 * `linkedId`/`assetId` (SC-M4) and outage args are rejected (SC-M5).
 */
const prompt = loadPrompt('plan-prompt/automation-09-security-camera.md');

/** The rule catalogue's own words for the security rule. */
const SECURITY_RULE =
  'Runs the overnight security pass. The camera effect is notice-only and does not itself reduce theft.';

/** Open the Equipment desk, where the Automation card and Power panel live. */
async function equipment(page: Page): Promise<Locator> {
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: /Nightly farm log/ }),
  ).toBeVisible();
  return office;
}

/** Open the Security desk, which owns the theft and deterrence story. */
async function security(page: Page): Promise<Locator> {
  await openOffice(page, 'Security');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Gate access')).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can buy, bind and power a camera without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    // The rule is explained in plain words in the catalogue...
    await expect(office.getByText(SECURITY_RULE)).toBeVisible();
    test.fail(
      true,
      'gap: no camera asset exists and buy_automation has no catalog chore, so there is no buy, bind or power flow in the Guided UI; SC-M1 shares the `security` rule kind with the transfer switch, so with both installed an unbound rule is ambiguous',
    );
    await expect(
      office.getByRole('region', { name: /Rule drawer/ }),
    ).toBeVisible();
  });

  test('The camera card always shows condition, power, bound rule and the single best next action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText(SECURITY_RULE)).toBeVisible();
    test.fail(
      true,
      'gap: there is no camera card - the generic asset row shows a condition gauge and raw rule badge but no power source and no single next action; SC-M6: condition only decays when a rule executes the camera, so an unbound camera deters at full share forever',
    );
    await expect(office.getByRole('region', { name: /Yard camera/ })).toBeVisible();
  });

  test('The purchase preview includes capital, yearly service and power load before confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Automation', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the purchase path is a generic tool-index form - the 400,000¢ capital, 30,000¢ yearly service and 0.5 kW load are never previewed together; SC-M2 re-bills 30,000 c per wear cycle (~140k/year against the advertised 30,000)',
    );
    await expect(office.getByText(/400,000/)).toBeVisible();
    await expect(office.getByText(/0\.5 kW/)).toBeVisible();
  });

  test('Deterrence is explained as shared across camera, other controls and patrol freshness; copy never implies a guarantee.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    // The rule summary already refuses to overclaim the camera's effect...
    await expect(office.getByText(/does not itself reduce theft/)).toBeVisible();
    test.fail(
      true,
      'gap: no surface explains deterrence as shared across camera, controls and patrol freshness, and no labelled contributions or clamped range exist; the engine multiplies the 0.25 camera share by control coverage x condition, a fresh patrol (x0.9) and theft exposure, then clamps to [0.05, 1]',
    );
    await expect(office.getByText(/shared/i).first()).toBeVisible();
  });

  test('A service-due warning appears at the documented threshold with a one-click service action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Automation', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: there is no installed camera to wear, so no service-due warning at 10% and no one-click service appear on the HUD or a camera card; the 10% threshold and the condition alert exist in the engine',
    );
    await expect(
      office.getByRole('progressbar', { name: 'Condition' }),
    ).toBeVisible();
  });

  test('The night report explains every skipped execution and never silently drops protection.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    // The log exists but is empty; the notice classification is the gap.
    await expect(
      office.getByRole('heading', { name: /Nightly farm log \(0\)/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the security notice is classified as "Delivered" even though the camera is notice-only (AUTOMATION_ASSET_EFFECTS.security_camera = "notice_only") and changes no state, and no per-asset night report says "Ran" or "Skipped: no power"',
    );
    await expect(office.getByText(/Monitored - no state change/)).toBeVisible();
  });

  test('Selling previews the resale value and unbinds the rule without leaving a dangling duty.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(
      office.getByRole('heading', { name: 'Power & backup' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no camera asset exists, so no resale preview and no unbound-rule statement is shown before the sale; resale is condition-scaled and posted once, but SC-L4 leaves the bound rule pointing at the sold asset',
    );
    await expect(office.getByText(/unbinds/i)).toBeVisible();
  });

  test('The theft-loss comparison is visible in the journal and can be reopened later.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    const turns = page.getByRole('region', { name: /Journal turns/ });
    await expect(turns).toBeVisible();
    test.fail(
      true,
      'gap: no theft-loss history or 30-day comparison is published or posted to the journal; the only theft trace is free-text inbox filtering, although the theft Night settles `lossBySeverity * theftDeterrenceFactor` in cash',
    );
    await expect(turns.getByText(/theft/i)).toBeVisible();
  });

  test('The purchase dialog shows capital, yearly service, the 0.5 kW load and the asset count against the cap, and the receipt settles them once.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Automation', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no camera purchase dialog exists with the capital, yearly service, 0.5 kW and the asset count against the cap; the cap (20 assets) appears only on refusal',
    );
    await expect(office.getByText(/\d+ of \d+/).first()).toBeVisible();
  });

  test('Deterrence contributions are labelled by source and the outcome is a range, never a settled multiplier or a guarantee.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await security(page);
    // One deterrence number is rendered in the Gate access card...
    await expect(office.getByText(/Theft exposure/)).toBeVisible();
    test.fail(
      true,
      'gap: only one deterrence number is projected - no per-source rows (camera, lighting, patrol, exposure, clamp) and no range or shared-deterrence sentence is shown; SC-L6 also saturates the 0.25 share at one camera, so a second adds nothing',
    );
    await expect(office.getByText(/Camera ×/)).toBeVisible();
  });

  test('A missing condition, power or reserve reading says "not available", never 0 or a full bar.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await security(page);
    // The desk is honest that power state is not resolved in the dashboard...
    await expect(office.getByText(/Power state:/)).toBeVisible();
    test.fail(
      true,
      'gap: the desk lists power state as unavailable rather than naming an unpowered camera; a missing reading has no "not available" treatment on a camera card, and an unpowered camera silently stops counting toward deterrence',
    );
    await expect(office.getByText(/not available/i).first()).toBeVisible();
  });

  test('At 360 px the card, night report and dialogs do not overflow horizontally, and axe is clean with the purchase dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await equipment(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no purchase dialog to open, and no camera card or night table to lay out',
    );
    await axeClean(page, { dialog: true });
    await expect(
      page.getByRole('dialog').getByRole('region', { name: /Yard camera/ }),
    ).toBeVisible();
  });

  test('Deterrence contributions are labelled by source and the outcome is a range, never a settled multiplier or a guarantee. - the Security desk never denies a factor it publishes', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await security(page);
    // The desk both renders one factor and denies the others...
    await expect(
      office.getByText(/Deterrence meter: unavailable/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Security desk renders theftDeterrenceFactor in Gate access yet tells the player the factor is "not a dashboard value" and that the desk "cannot show" it; the night notice is labelled Delivered for a notice-only effect, and patrol freshness is computed but not projected',
    );
    await expect(office.getByText(/not a dashboard value/)).toHaveCount(0);
    await expect(office.getByText(/deterrence factor \d/).first()).toBeVisible();
  });

  test('The camera card always names condition, power source, bound rule and one next action, and a disabled action carries its reason in text.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText(SECURITY_RULE)).toBeVisible();
    test.fail(
      true,
      'gap: there is no camera card - the generic asset row has a condition gauge and a rule badge but no power source and no single next action, and a disabled verb carries only a hover title; SC-M4 hides `assetId` from the provider schema',
    );
    await expect(
      office.getByRole('region', { name: /Yard camera/ }),
    ).toBeVisible();
  });
});
