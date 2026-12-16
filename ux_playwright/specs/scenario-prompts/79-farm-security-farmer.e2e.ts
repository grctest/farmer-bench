import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Farm-security farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Security desk on the farmstead map; a site
 * coverage card; a control palette; a patrol card with the seven-day clock; an
 * alarm inbox; a deterrence breakdown; a power panel link; a theft log; a
 * season comparison; suggestion cards and journal entries.
 *
 * Analysis (Partially supported): a Security desk exists with installed
 * controls, an alarm inbox, a gate-access card that shows the deterrence and
 * exposure factors, a theft log and quick actions for the security tools, but
 * the desk simultaneously declares the deterrence meter, patrol clock and
 * power state unavailable, and there is no control palette with coverage and
 * power, no patrol card, no alarm response action on a row, no deterrence
 * breakdown and no season comparison.
 *
 * Results (prompt_results/agent-readiness-v6/farm-security-farmer):
 * partially functional; findings 0 critical, 2 high, 2 medium, 3 low - alarm
 * response has no effect on deterrence or loss (FS-1), the tech tree cannot pay
 * back within 365 days (FS-2), theft triggers yearly regardless of the 0.05
 * probability (FS-3), settlement ignores per-site patrol scope (FS-4), expired
 * controls consume the cap (FS-5), same-day patrols double charge (FS-6) and
 * power-loss has no alert (FS-7); the prior alarm-cap finding is resolved.
 */
const prompt = loadPrompt('scenario-prompts/79-farm-security-farmer.md');

/** The farm office with the Security desk open. */
async function securityDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Security');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Each site shows controls, condition, power, patrol age and coverage gaps.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await securityDesk(page);
    await expect(office.getByRole('region', { name: 'Security desk' })).toBeVisible();
    // Power state and the patrol clock are explicitly unavailable.
    await expect(office.getByText(/Patrol clock: unavailable/i)).toBeVisible();
    await expect(office.getByText(/Power state: unavailable/i)).toBeVisible();
    test.fail(
      true,
      'gap: FS-7 (Low) - there is no per-site overview; the status payload does publish controls, alarms, patrol recency, deterrence, exposure and powered per control, yet the desk declares power and the patrol clock unavailable, and a power loss or coverage gap has no alert',
    );
    await expect(
      office.getByRole('region', { name: /site coverage/i }),
    ).toBeVisible();
  });

  test('A control shows what it covers, its cost and its power need before install.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await securityDesk(page);
    // The control catalogue is on the desk...
    await expect(office.getByText('Control catalogue').first()).toBeVisible();
    test.fail(
      true,
      'gap: FS-5 (Low) - the Control catalogue lists installed records only; the four-control catalog with coverage, cost, power need and persistence (365 days) is never shown before install, buying hides among quick actions, and expired controls are never pruned so the 12-record cap can be consumed forever',
    );
    await expect(office.getByText(/power need/i).first()).toBeVisible();
    await expect(office.getByText(/coverage/i).first()).toBeVisible();
  });

  test('An alarm can be investigated once, at a shown cost, and the resolved record stays inspectable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await securityDesk(page);
    await expect(office.getByText('Alarm inbox').first()).toBeVisible();
    test.fail(
      true,
      'gap: FS-1 (High) - the alarm inbox is empty at the start and rows are inert - no severity, raised day, response cost (800 cents) or Investigate button; investigating charges once (ALREADY_CONTAINED after) but no theft or deterrence path reads alarms, so the resolved record cannot stay inspectable and the response protects nothing',
    );
    await expect(office.getByText(/response cost/i).first()).toBeVisible();
    await expect(office.getByText(/investigate/i).first()).toBeVisible();
  });

  test('The deterrence breakdown lists each factor separately.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await securityDesk(page);
    // The desk admits the deterrence meter is unavailable...
    await expect(office.getByText(/Deterrence meter: unavailable/i)).toBeVisible();
    test.fail(
      true,
      'gap: FS-4 (Medium) - deterrence is a single unavailable note plus one combined factor on the gate card - there are no separate factor rows for cameras (0.25 loss share), condition, persistence, power or patrol recency (x0.9 within 7 days), and settlement calls the farm-wide factor without the site id',
    );
    await expect(office.getByText(/patrol recency/i).first()).toBeVisible();
  });

  test('A theft posts once with its severity, deterrence and loss.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await securityDesk(page);
    await expect(office.getByText('Theft and incident log').first()).toBeVisible();
    test.fail(
      true,
      'gap: FS-3 (Medium) - the theft log is filtered inbox text that prints the producing tool name; there is no theft with date, site, severity, deterrence at the time or posted loss, and theft is guaranteed once a year because the trigger ignores the 0.05 annual probability',
    );
    await expect(office.getByText(/posted loss/i).first()).toBeVisible();
  });

  test('The season comparison separates control cost, response cost and avoided loss.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await securityDesk(page);
    await expect(office.getByRole('region', { name: 'Security desk' })).toBeVisible();
    test.fail(
      true,
      'gap: FS-2 (High) - there is no protected-versus-unprotected season comparison on the Security desk, so control cost, response cost and avoided loss are never grouped; source arithmetic bounds the maximum avoided loss at about 2,375 cents a year against 605,000 cents of controls at one site',
    );
    await expect(
      office.getByRole('region', { name: /season comparison/i }),
    ).toBeVisible();
  });

  test('Any value the engine does not publish - a future theft chance, a hidden thief - shows an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await securityDesk(page);
    // Unpublished deterrence, patrol and power values are honestly unavailable...
    await expect(
      office.getByText(/unavailable - the theft deterrence factor/i),
    ).toBeVisible();
    await expect(office.getByText(/unavailable - patrol stamps/i)).toBeVisible();
    test.fail(
      true,
      'gap: there is no theft forecast or hidden-thief readout, so their unavailable state cannot be shown (the future theft chance and the hidden thief stay unpublished)',
    );
    await expect(office.getByText(/theft forecast|future theft/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or control id appears on the security desk; sites and controls are labelled choices.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await securityDesk(page);
    await expect(office.getByRole('region', { name: 'Security desk' })).toBeVisible();
    test.fail(
      true,
      'gap: the control catalogue prints raw control ids in mono, records keep engine kinds, and there is no labelled site or control choice (siteId is free text)',
    );
    await expect(
      office.getByRole('combobox', { name: /site|control/i }),
    ).toBeVisible();
  });

  test('Each control card shows coverage, cost, power need and condition, and a disabled control carries its reason.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await securityDesk(page);
    await expect(office.getByText('Control catalogue').first()).toBeVisible();
    test.fail(
      true,
      'gap: there are no control cards - the catalogue is empty at the start and shows condition only for installed records, with no coverage, cost, power need or disabled reason (an owned control should say "installed", an unpowered site "no power")',
    );
    await expect(office.getByText(/coverage/i).first()).toBeVisible();
  });

  test('The deterrence breakdown lists each factor separately, and an unpublished factor reads "not published", never 0.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await securityDesk(page);
    await expect(office.getByText(/Deterrence meter: unavailable/i)).toBeVisible();
    test.fail(
      true,
      'gap: no factor is listed, so an unpublished factor can never read "not published" instead of 0% - deterrence is clamped to 0.05..1 and only the combined value is shown',
    );
    await expect(
      office.getByRole('region', { name: /deterrence breakdown/i }),
    ).toBeVisible();
  });

  test('The review shows cost, coverage, power, response cost and deterrence change before commitment, and ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await securityDesk(page);
    await expect(office.getByRole('region', { name: 'Security desk' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no install, patrol or alarm review stage, and no in-dialog receipt restating cost, coverage, power, response cost and deterrence change',
    );
    await expect(office.getByRole('button', { name: 'Review' })).toBeVisible();
  });

  test('At 360 px the desk has no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape closes with focus returned to the site row.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await securityDesk(page);
    await expect(office.getByRole('region', { name: 'Security desk' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no site row dialog to open and close, so Escape cannot return focus to a site row',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: /site coverage/i }),
    ).toBeVisible();
  });
});
