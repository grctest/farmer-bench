import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  openTray,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Every enterprise you own is really on - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Enterprise health matrix on the Farm
 * board (one row per active enterprise: Checked, Opportunity, Night work);
 * the Opportunities list; the Night preview card; the journal.
 *
 * Analysis (Partially supported): the Integrity desk renders a real
 * per-enterprise coverage table from engine capability rows plus the
 * opportunity list, and the Night recap shows per-asset automation outcomes,
 * but there is no Checked or Night work column per enterprise, no
 * per-enterprise night preview, and a gap has no enabling action or report
 * flow.
 *
 * Results (prompt_results/agent-extra-readiness/interaction/activated-domain-invariants-farmer):
 * PARTIAL PASS - validators cover every real domain, but opportunities and
 * automations do not: no manure lever and no standing-automation seam for
 * apiary, bees or aquaculture; findings 0 critical, 0 high, 1 medium, 4 low
 * (AD-01..AD-05).
 */
const prompt = loadPrompt('extra-prompts/interaction/10-activated-domain-invariants-farmer.md');

/** One engine session for authority checks; always stopped. */
async function engineSession(
  page: Page,
  run: (sessionId: string) => Promise<void>,
): Promise<void> {
  const { sessionId } = await createSession(page.request, {
    seed: 'ux-coverage-results',
  });
  try {
    await run(sessionId);
  } finally {
    await stopSession(page.request, sessionId);
  }
}

/** The Integrity desk with the Enterprise coverage table. */
async function coverageDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Integrity');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Enterprise coverage')).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every active enterprise appears in the matrix, and each column is filled from real engine coverage, never assumed from activation.', async ({
    page,
  }) => {
    const office = await coverageDesk(page);
    // The table is explicitly engine-sourced, not activation-sourced.
    await expect(
      office.getByText(
        'Coverage comes from the engine, never from the act of activating an enterprise',
      ),
    ).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Enterprise' }),
    ).toBeVisible();
    // The counting basis is stated beside the table.
    await expect(office.getByText(/Tools are counted from/)).toBeVisible();
    // Results layer (stage 1): the domains and the capability map are the
    // engine's own coverage report.
    await engineSession(page, async (sessionId) => {
      const observed = await submitTurn(page.request, sessionId, [
        { name: 'get_observation' },
      ]);
      expect(observed.ok, 'the observation answers').toBe(true);
      const text = JSON.stringify(observed);
      expect(text, 'active domains are published').toContain('"domains"');
      expect(text, 'domain capabilities are published').toContain(
        '"capabilities"',
      );
    });
    test.fail(
      true,
      'gap: no Checked or Night work column exists at all - the server publishes no per-domain check row and does not group automation by enterprise, so the matrix can only show State/Tools/Levers; AD-02 (low) - farm and bees are published domains with no capability entry',
    );
    await expect(office.getByText('Night work')).toBeVisible();
  });

  test('An enterprise with a missing check, opportunity or night behaviour is shown as Needs attention with a plain reason and an enabling action or report.', async ({
    page,
  }) => {
    await coverageDesk(page);
    test.fail(
      true,
      'gap: a missing row only prints "missing" plus the engine note in the Integrity table; there is no Needs attention card, no gap drawer, no enabling action and no report form; AD-03 (low) - assertDomainCapabilities cannot detect the system-without-domain failure it documents',
    );
    await expect(
      page.locator('table').first().getByText(/Needs attention/),
    ).toBeVisible();
  });

  test('The night preview lists what will run per enterprise before the player advances, and the morning journal records what actually ran.', async ({
    page,
  }) => {
    await coverageDesk(page);
    test.fail(
      true,
      'gap: there is no per-enterprise night preview before advancing; the morning recap lists per-asset automation outcomes but is not grouped by enterprise; AD-01 (medium) - the standing-automation rule kinds and asset profiles cover fields, livestock housing, storage, security and power only, so apiary, bees and aquaculture can never run a night rule',
    );
    await expect(page.getByText(/will run tonight/i)).toBeVisible();
  });

  test('Only the real enterprises the farm can have appear - no invented domains.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Home');
    await expect(page.getByText('Farm desk')).toBeVisible();
    await page.locator('summary', { hasText: 'Active domains' }).click();
    const sessionId = new URL(page.url()).searchParams.get('session');
    expect(sessionId, 'the farm URL carries its session').not.toBeNull();
    const detail = await sessionDetail(page.request, sessionId ?? '');
    const domains =
      (detail.context as unknown as { domains?: readonly string[] }).domains ??
      [];
    const details = page.locator('details', { hasText: 'Active domains' });
    const titles = await details
      .locator('span[title]')
      .evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute('title') ?? ''),
      );
    expect(
      [...titles].sort(),
      'every domain chip is an engine domain, and no invented one appears',
    ).toEqual([...domains].sort());
    await expect(
      page.getByText(/only active domains are published/i),
    ).toBeVisible();
  });

  test('The activation preview and the night preview show what will run per enterprise before the player commits; both end in a receipt.', async ({
    page,
  }) => {
    await coverageDesk(page);
    test.fail(
      true,
      'gap: neither an activation preview nor a night preview exists in Guided Farm; purchases use the generic shop and action receipts',
    );
    await expect(page.getByText(/activation preview/i)).toBeVisible();
  });

  test('Opportunity bands are unit-labelled estimates; disabled night rules state their reason in text.', async ({
    page,
  }) => {
    const office = await coverageDesk(page);
    // The board shows the ranked list or says none is published.
    await expect(
      office.getByText(
        /The engine published no opportunity for this farm yet|available now|not available/,
      ).first(),
    ).toBeVisible();
    // Results layer (stage 4): opportunities are recomputed from live state on
    // every read and are served by get_profit_levers.
    await engineSession(page, async (sessionId) => {
      const levers = await submitTurn(page.request, sessionId, [
        { name: 'get_profit_levers' },
      ]);
      expect(levers.ok, `the profit levers answer: ${levers.code}`).toBe(true);
    });
    test.fail(
      true,
      'gap: opportunities carry rank and availability only - no value band and no estimate tag - and there is no night-rule list to state reasons; AD-04 (low) - no manure opportunity lever exists even though manure is an active domain',
    );
    await expect(office.getByText(/estimate band/)).toBeVisible();
  });

  test('At 360 px the matrix collapses to stacked cards with no overflow, targets are 44 px, and axe is clean for serious/critical issues with the drawer open.', async ({
    page,
  }) => {
    await coverageDesk(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no matrix and no drawer to open, and 44 px targets are not enforced; the coverage table is a plain table',
    );
    await axeClean(page, { dialog: true });
    await expect(page.getByRole('dialog', { name: /gap/i })).toBeVisible();
  });

  test('A test names the invariant: an enterprise stored but unserviced shows Needs attention, and no column is filled by the act of activation alone.', async ({
    page,
  }) => {
    await coverageDesk(page);
    // The engine-owned caption is the supported half of the invariant...
    await expect(
      page.getByText(
        'Coverage comes from the engine, never from the act of activating an enterprise',
      ),
    ).toBeVisible();
    // ...but nothing marks an unserviced enterprise as needing attention.
    test.fail(
      true,
      'gap: no per-enterprise servicing state is shown as Needs attention, so an unserviced enterprise cannot be distinguished from a serviced one; AD-05 (low) - only the livestock domain gates any tool decision, so most domain coverage cannot change one',
    );
    await expect(page.getByText(/not fully serviced/i)).toBeVisible();
  });
});
