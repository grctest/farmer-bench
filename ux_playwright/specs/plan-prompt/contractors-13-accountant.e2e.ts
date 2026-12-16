import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Accountant - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Finance -> Professionals -> Accountant; tax
 * desk with election cards; lender package checklist row "Accountant
 * projection"; pending-engagement card with a day countdown; engagement
 * report.
 *
 * Analysis (Partially supported): the tax sheet, the raw election and filing
 * tools, the lender shelf and the accountant's state-derived projection
 * deliverable exist, but there is no accountant entry, no engagement tracker,
 * no election comparison, no projection document and no package checklist;
 * the projection is only an invisible key in the applications list.
 *
 * Results (prompt_results/entity-readiness/contractors/accountant):
 * partially functional; findings 4 medium, 4 low - ACT-01 the reply writes the
 * year's tax-election and filed-return markers itself, pre-empting
 * set_tax_election/file_tax_return and their validation, ACT-02 the projection
 * key is yearless so old projections satisfy later lender packages, ACT-03 the
 * 24-consult cap is lifetime, ACT-04 a seek_second_opinion accountant reply
 * cannot be resolved.
 */
const prompt = loadPrompt('plan-prompt/contractors-13-accountant.md');

async function openInfo(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Info');
  return page.getByRole('dialog', { name: 'Farm office' });
}

async function openMoney(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Money');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can engage the accountant, wait the five days, apply an election and attach the projection to the lender package.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Consult replies')).toBeVisible();
    test.fail(
      true,
      'gap: there is no accountant engagement, tax-election desk or lender-package attach flow; consults are generic records',
    );
    await expect(office.getByRole('button', { name: 'Request engagement' })).toBeVisible();
  });

  test('The fee posts once; a duplicate request does not double-bill.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    // Engine authority: the 20,000c fee posts once, the reply takes five days
    // and an identical second request is refused without a second charge.
    const { sessionId } = await createSession(page.request, { seed: '42' });
    try {
      const before = await sessionDetail(page.request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const day = before.context?.session.day ?? 0;
      const args = {
        action: 'request',
        specialistId: 'accountant',
        topic: 'finance',
        brief: 'Which election should I apply before the lender review?',
      };
      const first = await submitTurn(page.request, sessionId, [
        { name: 'manage_consultation', args },
      ]);
      expect(
        first.ok,
        `the accountant consult should book: ${first.code}`,
      ).toBe(true);
      const details = first.results[0]?.details as
        | { costCents?: number; arrivalDay?: number }
        | undefined;
      expect(details?.costCents).toBe(20000);
      expect(details?.arrivalDay, 'a five-day reply lag').toBe(day + 5);
      const afterFirst = await sessionDetail(page.request, sessionId);
      const cashAfterFirst = afterFirst.context?.finance?.cashCents ?? 0;
      expect(cashBefore - cashAfterFirst, 'the fee posts exactly once').toBe(
        20000,
      );
      const duplicate = await submitTurn(page.request, sessionId, [
        { name: 'manage_consultation', args },
      ]);
      expect(duplicate.ok, 'a duplicate request is refused').toBe(false);
      expect(duplicate.code).toBe('DUPLICATE_CONSULT');
      const afterDuplicate = await sessionDetail(page.request, sessionId);
      expect(
        afterDuplicate.context?.finance?.cashCents,
        'the duplicate does not double-bill',
      ).toBe(cashAfterFirst);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: no engagement fee line or duplicate-request dedupe notice is rendered on the desk - the engine rejects a repeated requestKey (consultation.ts:418-449) but the form hides it under More arguments (ACT-03: the cap is lifetime)',
    );
    await expect(office.getByText(/Already requested - reply on Day/)).toBeVisible();
  });

  test('The reply day and the lender deadline are visible before committing.', async ({
    page,
  }) => {
    const office = await openMoney(page);
    await expect(office.getByText('Lender shelf')).toBeVisible();
    await expect(office.getByText(/Covenant check day \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: neither the reply day nor the lender review deadline is shown before a consult is requested - the lender shelf publishes only the next covenant check day, no review window or countdown',
    );
    await expect(office.getByText(/lender review window/)).toBeVisible();
  });

  test('A late engagement is warned about, and a stale projection is marked in the package.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: no "arrives after the lender window closes" warning and no stale projection row exist',
    );
    await expect(
      office.getByText(/This will arrive after the lender window closes/),
    ).toBeVisible();
  });

  test('Election cards explain the trade-off in plain language with dollar impacts.', async ({
    page,
  }) => {
    const office = await openMoney(page);
    await expect(office.getByText('Tax sheet')).toBeVisible();
    await expect(office.getByText('Return not filed')).toBeVisible();
    await expect(office.getByText('Tax due', { exact: true })).toBeVisible();
    await expect(office.getByText('Balance due', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no §179 / bonus / MACRS election cards are rendered with plain titles and dollar impacts - the Tax sheet shows the year position only, though taxElectionState computes the comparison; ACT-01: the accountant reply writes the election marker itself, pre-empting set_tax_election\'s validation',
    );
    await expect(office.getByText('Deduct now (§179)')).toBeVisible();
  });

  test('The projection is inspectable as a document and as a table.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: no accountant projection document or its data table is rendered - ACT-02: the projection key is yearless and never expires, so a year-1 projection satisfies every later lender package',
    );
    await expect(office.getByText(/prepared by accountant/i)).toBeVisible();
  });

  test('Failed or cancelled engagements leave cash and NAV intact.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: engagements cannot be cancelled or failed from the desk, and no cash/NAV-unchanged statement exists',
    );
    await expect(office.getByText(/cash and NAV are unchanged/i)).toBeVisible();
  });

  test('No hidden machine, worker, field or herd dependency is implied.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: there is no accountant panel that states no crew, machine, field or herd is bound',
    );
    await expect(office.getByText(/no crew or machine is needed/i)).toBeVisible();
  });

  test('The engagement and election receipts stay in-dialog until dismissed, and a duplicate request is deduped with no second charge.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Consult replies')).toBeVisible();
    test.fail(
      true,
      'gap: no engagement or election receipt is rendered, so neither staying in-dialog nor dedupe can be observed',
    );
    await expect(office.getByText(/Already requested/)).toBeVisible();
  });

  test('The reply day and the lender deadline sit side by side before Confirm, and a late reply is warned, not discovered.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: no pre-confirm block compares the reply day with the lender deadline',
    );
    await expect(office.getByText(/Reply day/).first()).toBeVisible();
  });

  test('Election inputs are bounded, unit-labelled and defaulted from the asset; every dollar effect is labelled an estimate and the hint is labelled advice.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: no election inputs, no estimate label on dollar effects and no advice-labelled hint exist',
    );
    await expect(office.getByText(/tax effect/i)).toBeVisible();
  });

  test('The projection is readable as a document and as a data table at 360 px with no page overflow, targets meet 44 px, and every card is keyboard reachable.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await noOverflow360(page, { dialog: true });
    await expect(office.getByRole('tab', { name: 'Inbox' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no projection document or election card to read at 360 px',
    );
    await expect(office.getByText(/projection document/i)).toBeVisible();
  });

  test('Axe is clean for serious/critical, card names match visible titles, and a test names the five-day lag and the no-double-bill rule.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await axeClean(page, { dialog: true });
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: the five-day lag and the no-double-bill rule are not stated on screen to be named',
    );
    await expect(office.getByText(/replies in 5 days/)).toBeVisible();
  });
});
