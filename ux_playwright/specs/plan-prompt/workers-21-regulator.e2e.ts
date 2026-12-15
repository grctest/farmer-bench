import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Regulator counterparty - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Regulator card, the Compliance center,
 * inspection notices, violation alerts and the standing panel.
 *
 * Analysis (Partially supported): the regulator is projected as a standing row
 * and the Programs and Certification desks carry real filing, audit,
 * spot-check and deadline data, but there is no regulator card, no three-tab
 * compliance center, no violation card with cause, severity, fine and fix, no
 * rider tied to standing, and no filing preview of cost, standing delta and
 * late penalty.
 */
const prompt = loadPrompt('plan-prompt/workers-21-regulator.md');

/** Open the Farm office on one desk and return the dialog. */
async function desk(page: Page, tab: string): Promise<Locator> {
  await openOffice(page, tab);
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can see standing, file a report and understand the cost without reading JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    // Standing is a real band and gauge on the counterparty.
    await expect(office.getByRole('heading', { name: 'Standing' })).toBeVisible();
    const programs = await desk(page, 'Programs');
    await expect(
      programs.getByRole('heading', { name: 'Quick actions' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no regulator card, standing panel or filing action with a cost - Programs only lists program records',
    );
    await expect(
      programs.getByRole('button', { name: /^file/i }).first(),
    ).toBeVisible();
  });

  test('A violation names its cause, severity, fine and fix.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    // Causes are listed, but violations are only a count in plan lines.
    await expect(
      office.getByRole('heading', { name: 'Standing causes' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: violations never appear as objects - the engine stores kind, day, field and fine but the player sees a count or a hint phrase at most, with no fix or response verb',
    );
    await expect(office.getByText(/severity/i).first()).toBeVisible();
    await expect(office.getByText(/^Fix\b/i).first()).toBeVisible();
  });

  test('Standing visibly affects prices, terms or the insurance rider.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Manure');
    await office.getByRole('tab', { name: 'Compliance' }).click();
    // The pollution rider is published on the Manure hub...
    await expect(office.getByText(/Rider:/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the rider is in the Manure hub only - no screen shows how a standing change moves prices, terms or the rider premium',
    );
    await expect(office.getByText(/premium/i).first()).toBeVisible();
    await expect(office.getByText(/standing/i).first()).toBeVisible();
  });

  test('Late filings and inspections have visible consequences and recovery actions.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Programs');
    await expect(
      office.getByRole('heading', { name: 'Program records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no filing or inspection workflow exists, so lateness has no consequence or recovery action in the UI',
    );
    await expect(office.getByText(/late filing/i).first()).toBeVisible();
  });

  test('A resolved violation is not double-counted.', async ({ page }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    await expect(office.getByText('Relationship board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no violation item to resolve or dispute, so single counting cannot be shown - only counterparty rows dedupe by id',
    );
    await expect(
      office.getByRole('region', { name: /violation card/i }),
    ).toBeVisible();
  });

  test('The regulator is presented as a working counterparty with no persona.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    await expect(office.getByText('Relationship board')).toBeVisible();
    await expect(office.getByText(/regulator/i).first()).toBeVisible();
    await expect(
      office.getByText(/wife|husband|children|birthday|home life/i),
    ).toHaveCount(0);
  });

  test('No raw tool name, JSON or filing id appears on the compliance center; filings are named by kind and period.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Programs');
    await plainLanguage(page);
    test.fail(
      true,
      'gap: there is no compliance center, and program records are listed by raw id rather than kind and period',
    );
    await expect(office.getByText('Compliance center').first()).toBeVisible();
    await expect(office.getByText(/filing.*period/i).first()).toBeVisible();
  });

  test('Filing cost, standing delta, penalty and due date are previewed before filing, and every penalty posted is traceable to a cause on the standing panel.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Programs');
    await expect(
      office.getByRole('heading', { name: 'Record details' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no filing preview or standing panel - the late penalty is auto-posted at Night with no cause shown before or after',
    );
    await expect(
      office.getByRole('region', { name: /standing panel/i }),
    ).toBeVisible();
  });

  test('A filed report or resolved violation ends in an in-dialog receipt and the card updates in place, with no double-counting.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Programs');
    await expect(
      office.getByRole('heading', { name: 'Quick actions' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no filing or violation response flow exists, and the generic receipt shows money lines only - no posted standing delta and no in-place card update',
    );
    await expect(
      office.getByRole('button', { name: 'File another' }),
    ).toBeVisible();
  });

  test('Missing data (no rider quote yet) reads "not published", never a zero premium.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Manure');
    await office.getByRole('tab', { name: 'Compliance' }).click();
    // The rider says it is unpublished instead of inventing a zero premium.
    await expect(
      office.getByText(/Rider: (not published|none|\$[1-9])/).first(),
    ).toBeVisible();
    await expect(office.getByText(/Rider: \$0/)).toHaveCount(0);
  });

  test('At 360 px the center stacks without horizontal overflow, axe is clean of serious/critical violations, and a test names the late-filing penalty.', async ({
    page,
  }) => {
    await startFarm(page);
    await desk(page, 'Programs');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no compliance center and the late-filing penalty is not surfaced before it is posted',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/late filing/i).first()).toBeVisible();
  });
});
