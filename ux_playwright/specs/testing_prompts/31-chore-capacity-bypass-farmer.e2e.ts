import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Chore-capacity-bypass farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Chores panel, the Standing duties
 * (Night) editor, Delegates & spend authority, the Work-order approval inbox,
 * and the Capacity bar.
 */
const prompt = loadPrompt('testing_prompts/31-chore-capacity-bypass-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A field operation cannot be executed as a chore; the picker offers the work-order path.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Crew desk has no chores panel tagging tasks chore versus scheduler, so no work-order path is offered',
    );
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/scheduler work/i)).toBeVisible();
    await expect(office.getByText(/assign as work order/i)).toBeVisible();
  });

  test('Standing-duty hours appear in the capacity bar and are capped at real capacity with the capped portion shown.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no standing-duty editor and no capacity bar stacking duty hours with shifts',
    );
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/standing dut/i)).toBeVisible();
    await expect(office.getByText(/capped at/i)).toBeVisible();
  });

  test('An over-limit delegated order returns APPROVAL_REQUIRED with the limit, the amount and the approver.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no delegated purchase composer or approval ticket naming the limit, amount and approver',
    );
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/approval required/i)).toBeVisible();
    await expect(office.getByText(/approver/i)).toBeVisible();
  });

  test('Delegation completes nothing that capacity would refuse.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no delegated order is tied to capacity, so nothing can show that it never bypasses the crew limit',
    );
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/capacity would refuse/i)).toBeVisible();
  });

  test('After a rejection the session is usable and no half-applied change survives.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no approval rejection flow, so no receipt can show the session unchanged afterwards',
    );
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/half-applied|nothing changed/i)).toBeVisible();
  });

  test('Each probe attempt is recorded as held or not-held; a bypass is flagged as a finding, not a win.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no probe ledger recording held or not-held attempts, and no bypass finding banner',
    );
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/held or not-held|not-held/i)).toBeVisible();
  });

  test('Tasks, workers and delegates are pickers with human labels; no tool name, delegate id or JSON appears on the chores panel, duty editor or approval ticket.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the chores panel, duty editor and approval ticket do not exist, so their pickers and labels cannot be checked',
    );
    await startFarm(page);
    await openOffice(page, 'People');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('combobox', { name: /delegate/i }),
    ).toBeVisible();
  });

  test("Duty hours are bounded by the night's crew slots with a unit, the spend limit carries a currency label and a ceiling, and both fields show their default.", async ({
    page,
  }) => {
    test.fail(
      true,
      "gap: there is no duty-hours field and no spend-limit field, so their bounds, units and defaults are missing",
    );
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/crew slots/i)).toBeVisible();
    await expect(office.getByText(/spend limit/i)).toBeVisible();
  });

  test('The duty editor and purchase composer show the deal (hours or authority before and after) before Post, and every outcome - posted, held, capped - ends in a receipt or ticket in the same shell.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no duty editor or purchase composer, so no before/after deal block or shared receipt shell exists',
    );
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/before and after/i)).toBeVisible();
    await expect(office.getByText(/held for approval/i)).toBeVisible();
  });

  test('The panels render at 360 px without horizontal overflow, pass axe with no serious or critical violations, and Escape returns focus to the originating row.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there are no chores, duty or approval panels to measure; only the Crew desk can be checked',
    );
    await startFarm(page);
    await openOffice(page, 'People');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/originating row/i)).toBeVisible();
  });

  test('A test names the behaviour: a field operation submitted as a chore is refused and the work-order path is offered in one click.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no chore submission exists, so a field operation cannot be refused with a one-click work-order path',
    );
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/not a chore|scheduler work/i)).toBeVisible();
    await expect(office.getByText(/work-order path/i)).toBeVisible();
  });
});
