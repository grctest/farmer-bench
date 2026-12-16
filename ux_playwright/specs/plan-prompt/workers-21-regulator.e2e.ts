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
 *
 * Results (prompt_results/entity-readiness/workers/regulator): partially
 * functional; findings 1 high, 2 medium, 5 low; REG-04 omits report_type from
 * file_report's provider schema, REG-05 never applies the published reputation
 * hit to zero-penalty obligations, and REG-06 makes regulator standing a
 * one-way ratchet.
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
    // Engine authority (stage 2): the filing handler dispatches on
    // report_type, so a schema-driven call must be able to send it.
    const { sessionId } = await createSession(page.request);
    try {
      const filed = await submitTurn(page.request, sessionId, [
        {
          name: 'file_report',
          args: { report_type: 'construction_review', year_index: 0 },
        },
      ]);
      expect(
        filed.ok,
        'file_report should accept report_type from the provider schema',
      ).toBe(true);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: there is no regulator card, standing panel or filing action with a cost - Programs only lists program records; REG-04 makes file_report unable to receive report_type at the provider or dispatch boundary, so the documented filing interaction is inexpressible',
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
      'gap: violations never appear as objects - the engine stores kind, day, field and fine but the player sees a count or a hint phrase at most, with no fix or response verb; REG-05 also leaves zero-penalty obligations with no applied reputation hit',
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
      'gap: the rider is in the Manure hub only - no screen shows how a standing change moves prices, terms or the rider premium; the engine prices regulator standing at a bounded +/-1.25% on every buyer\'s price and terms (regulatorComplianceFactor) but never on the rider',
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
      'gap: no filing or inspection workflow exists, so lateness has no consequence or recovery action in the UI; a missed lease notice publishes reputationHit -1 but applies none (REG-05), and the filing that would cure it is not expressible (REG-04)',
    );
    await expect(office.getByText(/late filing/i).first()).toBeVisible();
  });

  test('A resolved violation is not double-counted.', async ({ page }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    await expect(office.getByText('Relationship board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no violation item to resolve or dispute, so single counting cannot be shown - only counterparty rows dedupe by id; REG-03 writes the MMP late hit outside the single violation writer and REG-07 leaves its violationMarks undeclared and unvalidated',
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
    // Engine authority (stage 1): the regulator is a seeded reputation key
    // with a persisted score and band, not a catalog person.
    const { sessionId } = await createSession(page.request);
    try {
      const turn = await submitTurn(page.request, sessionId, [
        { name: 'get_reputation', args: { counterpartyId: 'regulator' } },
      ]);
      expect(turn.ok, `the regulator standing should answer: ${turn.code}`).toBe(
        true,
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('No raw tool name, JSON or filing id appears on the compliance center; filings are named by kind and period.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Programs');
    await plainLanguage(page);
    test.fail(
      true,
      'gap: there is no compliance center, and program records are listed by raw id rather than kind and period; the published standing view also reports only one filing family (REG-08) and a coarse next tool (REG-01)',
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
      'gap: there is no filing preview or standing panel - the late penalty is auto-posted at Night with no cause shown before or after; REG-04 blocks the filing itself and REG-05 skips the published hit for zero-penalty obligations',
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
