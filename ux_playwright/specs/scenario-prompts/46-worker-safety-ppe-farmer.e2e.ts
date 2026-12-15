import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Worker-safety and PPE farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Safety desk with the crew safety board,
 * the PPE store, the heat card, the bin-entry checklist and the compliance
 * calendar; map badges for hot fields and tired crews; journal and inbox
 * results.
 */
const prompt = loadPrompt('scenario-prompts/46-worker-safety-ppe-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Each certificate names the work it unlocks and is enforced at the task.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The certification ledger exists and explains an empty state...
    await expect(office.getByText('Certification ledger')).toBeVisible();
    await expect(office.getByText('No certifications on file.')).toBeVisible();
    // ...but a certificate never names the work it unlocks, and no task is
    // gated by it on this desk.
    test.fail(
      true,
      'gap: the certification ledger lists certificate names only - no unlocked work, no fee, and no task gate is enforced from the safety board',
    );
    await expect(office.getByText(/this certificate unlocks/i)).toBeVisible();
  });

  test('PPE stock and hazard coverage are visible and change injury risk.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster')).toBeVisible();
    test.fail(
      true,
      'gap: there is no PPE store - no stock, no hazard coverage and no injury-risk line anywhere on the People desk',
    );
    await expect(office.getByRole('region', { name: 'PPE store' })).toBeVisible();
  });

  test('Heat exposure shows a rotation or rest action before injury.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster')).toBeVisible();
    test.fail(
      true,
      'gap: there is no heat card with a temperature, strain hours, rotation or rest action',
    );
    await expect(office.getByRole('region', { name: 'Heat card' })).toBeVisible();
  });

  test('Bin entry requires every gate and records a denied entry honestly.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster')).toBeVisible();
    test.fail(
      true,
      'gap: there is no bin-entry checklist - no oxygen reading, crust, harness or observer gate, and no denied-entry record',
    );
    await expect(
      office.getByRole('region', { name: 'Bin-entry checklist' }),
    ).toBeVisible();
  });

  test("Incidents and workers' comp claims appear in the record and in cash.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Payroll board')).toBeVisible();
    test.fail(
      true,
      "gap: there is no incident log and no workers' comp claim line on the People desk or in cash",
    );
    await expect(office.getByRole('region', { name: 'Incident log' })).toBeVisible();
  });

  test('Payroll and filings show deadlines and penalties.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Payroll board')).toBeVisible();
    test.fail(
      true,
      'gap: the payroll board has no due date, and filings have no deadlines or penalties; there is no compliance calendar',
    );
    await expect(
      office.getByRole('region', { name: 'Compliance calendar' }),
    ).toBeVisible();
  });

  test('Workers, certificates, PPE items and lots are pickers with human labels; no raw id or tool name appears on the safety board, store or bin checklist.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster')).toBeVisible();
    test.fail(
      true,
      'gap: there is no safety board, PPE store or bin-entry checklist, so no worker/certificate/PPE picker exists; records are addressed by raw engine ids',
    );
    await expect(
      office.getByRole('combobox', { name: /ppe item/i }),
    ).toBeVisible();
  });

  test('PPE quantity is bounded and defaulted to the shortfall, with unit cost, total and cash after shown before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster')).toBeVisible();
    test.fail(
      true,
      'gap: there is no PPE purchase dialog with a bounded quantity, a shortfall default, unit cost, total or cash after',
    );
    await expect(office.getByRole('spinbutton', { name: /ppe quantity/i })).toBeVisible();
  });

  test('An unmeasured bin-entry gate is shown as unmeasured and blocks entry - it never defaults to pass.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster')).toBeVisible();
    test.fail(
      true,
      'gap: no bin-entry gate exists at all, so an unmeasured gate has no state and blocks nothing',
    );
    await expect(office.getByText(/unmeasured/i)).toBeVisible();
  });

  test('A gated task names the missing certificate, the fee and the course that closes the gap in words.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Certification ledger')).toBeVisible();
    test.fail(
      true,
      'gap: no gated task is surfaced on the People desk, so the missing certificate, its fee and closing course are never named',
    );
    await expect(
      office.getByText(/missing certificate|not certified/i),
    ).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names the refused bin entry with its failed gate.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no bin-entry refusal to name - no gate is rendered, measured or refused',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByText(/entry denied/i),
    ).toBeVisible();
  });
});
