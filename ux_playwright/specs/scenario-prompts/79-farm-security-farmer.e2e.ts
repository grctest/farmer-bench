import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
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
 */
const prompt = loadPrompt('scenario-prompts/79-farm-security-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Each site shows controls, condition, power, patrol age and coverage gaps.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Security desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no per-site overview - controls are a flat catalogue and the power state and patrol clock are explicitly unavailable',
    );
    await expect(
      office.getByRole('region', { name: /site coverage/i }),
    ).toBeVisible();
  });

  test('A control shows what it covers, its cost and its power need before install.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The control catalogue is on the desk...
    await expect(office.getByText('Control catalogue').first()).toBeVisible();
    // ...but it lists installed records only, with no coverage, cost or power.
    test.fail(
      true,
      'gap: the Control catalogue shows installed records only - no per-control coverage, cost or power need before install',
    );
    await expect(office.getByText(/power need/i).first()).toBeVisible();
  });

  test('An alarm can be investigated once, at a shown cost, and the resolved record stays inspectable.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Alarm inbox').first()).toBeVisible();
    test.fail(
      true,
      'gap: the alarm inbox is empty at the start and has no investigate action or response cost, and resolved records are not kept inspectable',
    );
    await expect(office.getByText(/response cost/i).first()).toBeVisible();
    await expect(office.getByText(/investigate/i).first()).toBeVisible();
  });

  test('The deterrence breakdown lists each factor separately.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The desk admits the deterrence meter is unavailable...
    await expect(office.getByText(/Deterrence meter/).first()).toBeVisible();
    // ...but lists no factor rows at all.
    test.fail(
      true,
      'gap: deterrence is a single unavailable note - there are no factor rows for cameras, condition, persistence, power or patrol recency',
    );
    await expect(office.getByText(/patrol recency/i).first()).toBeVisible();
  });

  test('A theft posts once with its severity, deterrence and loss.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Theft and incident log').first()).toBeVisible();
    test.fail(
      true,
      'gap: the theft log has no theft entry at the start and no severity, deterrence or posted loss columns',
    );
    await expect(office.getByText(/posted loss/i).first()).toBeVisible();
  });

  test('The season comparison separates control cost, response cost and avoided loss.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Security desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no protected-versus-unprotected season comparison on the Security desk',
    );
    await expect(
      office.getByRole('region', { name: /season comparison/i }),
    ).toBeVisible();
  });

  test('Any value the engine does not publish - a future theft chance, a hidden thief - shows an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Unpublished deterrence, patrol and power values are honestly unavailable...
    await expect(
      office.getByText(/unavailable - the theft deterrence factor/i),
    ).toBeVisible();
    await expect(
      office.getByText(/unavailable - patrol stamps/i),
    ).toBeVisible();
    // ...but a theft forecast or hidden thief has no surface to be unavailable on.
    test.fail(
      true,
      'gap: there is no theft forecast or hidden-thief readout, so their unavailable state cannot be shown',
    );
    await expect(office.getByText(/theft forecast|future theft/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or control id appears on the security desk; sites and controls are labelled choices.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Security desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the control catalogue prints raw control ids in mono and records keep engine kinds; there is no labelled site or control choice',
    );
    await expect(
      office.getByRole('combobox', { name: /site|control/i }),
    ).toBeVisible();
  });

  test('Each control card shows coverage, cost, power need and condition, and a disabled control carries its reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Control catalogue').first()).toBeVisible();
    test.fail(
      true,
      'gap: there are no control cards - the catalogue is an empty list at the start and shows condition only for installed records',
    );
    await expect(office.getByText(/coverage/i).first()).toBeVisible();
  });

  test('The deterrence breakdown lists each factor separately, and an unpublished factor reads "not published", never 0.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Deterrence meter/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no factor is listed, so an unpublished factor can never read "not published" instead of 0%',
    );
    await expect(
      office.getByRole('region', { name: /deterrence breakdown/i }),
    ).toBeVisible();
  });

  test('The review shows cost, coverage, power, response cost and deterrence change before commitment, and ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Security desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no install, patrol or alarm review stage and no in-dialog receipt restating cost, coverage, power, response cost and deterrence change',
    );
    await expect(office.getByRole('button', { name: 'Review' })).toBeVisible();
  });

  test('At 360 px the desk has no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape closes with focus returned to the site row.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Security desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no site row dialog to open and close, so Escape cannot return focus to a site row',
    );
    await expect(
      office.getByRole('region', { name: /site coverage/i }),
    ).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });
});
