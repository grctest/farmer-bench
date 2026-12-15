import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { plainLanguage } from '../../support/probes.ts';

/**
 * Three-enterprise shared-capacity farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Capacity board on the farmstead map with
 * three enterprise lanes, a shared-resource strip, a contention dialog, a
 * shared-asset card and a settlement split table; suggestion cards when one
 * lane waits too long; journal and inbox lines for every arbitration and
 * settlement.
 */
const prompt = loadPrompt('scenario-prompts/105-three-enterprise-shared-capacity-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Hands, fleet hours and power are shown as one shared pool across all three enterprises.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no Capacity board or shared-resource strip; the People desk shows a crew count but no pooled hands-hours, fleet-hours and power across three lanes',
    );
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/hands-hours/i)).toBeVisible();
  });

  test('A losing work order shows why it lost and when it can resume.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no contention or arbitration surface exists, so a losing order never shows a reason or a resume time',
    );
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/waiting for hands/i)).toBeVisible();
  });

  test('The shared cooler or generator is debited once per use, visible in the card.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no shared-asset card tying the cooler or generator to enterprise use, so a single debit per use is not visible',
    );
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/debited once/i)).toBeVisible();
  });

  test('Each enterprise settles once and NAV counts every asset bucket once.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no per-enterprise settlement split or asset-bucket reconciliation on the Capacity board',
    );
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/asset bucket/i)).toBeVisible();
  });

  test('Per-enterprise shared cost shows "unavailable" if the engine does not publish a split.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no settlement split table exists, so a shared cost cannot be labelled unavailable per enterprise',
    );
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/not split/i)).toBeVisible();
  });

  test('Retiring an enterprise releases its share and leaves no orphaned orders.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: enterprises cannot be activated or retired in the UI, so releasing a share and checking for orphaned orders is impossible',
    );
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/orphaned/i)).toBeVisible();
  });

  test('No tool name, JSON or enterprise id on the Capacity board; lanes read "Dairy", "Greenhouse" and "Apiary".', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no Capacity board with Dairy, Greenhouse and Apiary lanes; the People desk still prints tool names and raw ids',
    );
    await startFarm(page);
    await openOffice(page, 'People');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Greenhouse lane|Capacity board/i)).toBeVisible();
  });

  test("Every number is bounded and unit-labelled: hands-hours, kW, litres and dollars, with tabular figures and the day's totals beside each demand.", async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there are no enterprise demands or day totals to bound and label; no hands-hours, kW or litre strip exists',
    );
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/hands-hours/i)).toBeVisible();
  });

  test('The deal is visible before commitment: the contention preview names the winner, the wait and the risk before a priority changes.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no contention preview or priority control exists, so the winner, wait and risk are never shown before a change',
    );
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/contention preview/i)).toBeVisible();
  });

  test('Arbitration ends in an in-dialog result with the shared debit once, and a per-enterprise cost shows "unavailable" rather than a guess.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: arbitration has no in-dialog result, shared debit or per-enterprise cost line',
    );
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/arbitration/i)).toBeVisible();
  });

  test("360 px has no horizontal overflow and axe is clean; a test names the loser's resume path.", async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Capacity board does not exist, so its 360 px layout, axe state and the loser resume path cannot be tested',
    );
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/resume path/i)).toBeVisible();
  });
});
