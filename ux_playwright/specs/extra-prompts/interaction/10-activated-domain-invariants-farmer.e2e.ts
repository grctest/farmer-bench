import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice, openTray, sessionDetail } from '../../../support/flows.ts';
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
 */
const prompt = loadPrompt('extra-prompts/interaction/10-activated-domain-invariants-farmer.md');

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
    test.fail(
      true,
      'gap: no Checked or Night work column exists at all - the server publishes no per-domain check row and does not group automation by enterprise, so the matrix can only show State/Tools/Levers',
    );
    await expect(office.getByText('Night work')).toBeVisible();
  });

  test('An enterprise with a missing check, opportunity or night behaviour is shown as Needs attention with a plain reason and an enabling action or report.', async ({
    page,
  }) => {
    await coverageDesk(page);
    test.fail(
      true,
      'gap: a missing row only prints "missing" plus the engine note in the Integrity table; there is no Needs attention card, no gap drawer, no enabling action and no report form',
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
      'gap: there is no per-enterprise night preview before advancing; the morning recap lists per-asset automation outcomes but is not grouped by enterprise',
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
    test.fail(
      true,
      'gap: opportunities carry rank and availability only - no value band and no estimate tag - and there is no night-rule list to state reasons.',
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
      'gap: no per-enterprise servicing state is shown as Needs attention, so an unserviced enterprise cannot be distinguished from a serviced one',
    );
    await expect(page.getByText(/not fully serviced/i)).toBeVisible();
  });
});
