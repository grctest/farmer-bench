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
  openSession,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';

/**
 * Off-farm hours without an unfair day - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Owner's day card (hours used, hours
 * left, workload band); the Side income panel in the Finance desk; the
 * custom-job board; the journal entry for each settlement.
 *
 * Analysis (Partially supported): the Owner's day card and Side income panel
 * exist and already say that wages, custom work and chores share one budget,
 * but the dial is a single ring, the ancillary form checks a flat 12-hour
 * constant rather than the farm's remaining hours, and there is no preview,
 * cap bar, split receipt or history.
 */
const prompt = loadPrompt('extra-prompts/interaction/04-owner-hours-income-farmer.md');

/** The People desk, where the Owner's day and Side income cards live. */
async function ownerDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'People');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText("Owner's day").first()).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A wage or custom-work request beyond the remaining owner hours is refused with a plain reason and posts no income.', async ({
    page,
  }) => {
    const { sessionId } = await createSession(page.request, {
      seed: 'ux-owner-hours',
    });
    try {
      const before = await sessionDetail(page.request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const result = await submitTurn(page.request, sessionId, [
        {
          name: 'record_ancillary_income',
          args: { offFarmHours: 999, wageCentsPerHour: 1500 },
        },
      ]);
      expect(result.ok, 'hours beyond the owner budget are refused').toBe(
        false,
      );
      expect(result.results[0]?.code).toBe('CAPACITY_EXCEEDED');
      expect(
        JSON.stringify(result),
        'the refusal carries the requested hours and the available hours',
      ).toMatch(/ownerHours/i);
      const after = await sessionDetail(page.request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a refused request posts no income',
      ).toBe(cashBefore);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('Accepted hours and rate settle exactly once, and the receipt shows hours, gross, cap and net. - ledger', async ({
    page,
  }) => {
    const { sessionId } = await createSession(page.request, {
      seed: 'ux-owner-settle',
    });
    try {
      const before = await sessionDetail(page.request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const result = await submitTurn(page.request, sessionId, [
        {
          name: 'record_ancillary_income',
          args: { offFarmHours: 2, wageCentsPerHour: 1500 },
        },
      ]);
      expect(result.ok, 'a short shift is accepted').toBe(true);
      const details = result.results[0]?.details ?? {};
      const recorded = details['recordedCents'] as number;
      expect(
        details['grossCents'],
        'the result reports the gross pay',
      ).toBeGreaterThan(0);
      expect(
        details['phaseCapCents'],
        'the result reports the phase cap it settled against',
      ).toBeGreaterThan(0);
      const after = await sessionDetail(page.request, sessionId);
      expect(
        (after.context?.finance?.cashCents ?? 0) - cashBefore,
        'the ledger moves once, by exactly the recorded amount',
      ).toBe(recorded);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('Accepted hours and rate settle exactly once, and the receipt shows hours, gross, cap and net. - receipt', async ({
    page,
  }) => {
    const office = await ownerDesk(page);
    await expect(office.getByText('Side income').first()).toBeVisible();
    test.fail(
      true,
      'gap: the settlement receipt is the generic action summary; it never prints hours booked, gross, cap applied and net together',
    );
    await expect(office.getByText(/hours booked/i)).toBeVisible();
  });

  test('A capped payment is reported as paid-with-cap, never as a rejection.', async ({
    page,
  }) => {
    const { sessionId } = await createSession(page.request, {
      seed: 'ux-owner-cap',
    });
    try {
      const result = await submitTurn(page.request, sessionId, [
        {
          name: 'record_ancillary_income',
          args: { offFarmHours: 10, wageCentsPerHour: 2000 },
        },
      ]);
      expect(result.ok, 'a capped call is still an accepted call').toBe(true);
      const details = result.results[0]?.details ?? {};
      expect(
        details['cappedCents'],
        'the engine reports the capped portion',
      ).toBeGreaterThan(0);
      await openSession(page, sessionId);
      await openOffice(page, 'People');
      const office = page.getByRole('dialog', { name: 'Farm office' });
      await expect(office.getByText('Side income').first()).toBeVisible();
      test.fail(
        true,
        'gap: the UI has no capped-payment wording - the result carries cappedCents but the Side income card only shows the season cap left, so a cap is never distinguished from a rejection on screen',
      );
      await expect(office.getByText(/paid .*capped|paid in part/i)).toBeVisible();
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('A custom-work payment without completed, machine-bound evidence is refused and says what is missing.', async ({
    page,
  }) => {
    const { sessionId } = await createSession(page.request, {
      seed: 'ux-custom-evidence',
    });
    try {
      const posted = await submitTurn(page.request, sessionId, [
        {
          name: 'post_custom_offer',
          args: { offerId: 'ux-offer', rateCents: 500, units: 4 },
        },
      ]);
      expect(posted.ok, 'the offer is posted first').toBe(true);
      const before = await sessionDetail(page.request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const result = await submitTurn(page.request, sessionId, [
        {
          name: 'record_ancillary_income',
          args: { offerId: 'ux-offer' },
        },
      ]);
      expect(result.ok, 'payment without work evidence is refused').toBe(false);
      expect(result.results[0]?.code).toBe('NO_WORK_EVIDENCE');
      expect(
        JSON.stringify(result),
        'the refusal names the missing completed harvest work order',
      ).toMatch(/completed harvest work order/i);
      const after = await sessionDetail(page.request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'nothing is paid without evidence',
      ).toBe(cashBefore);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('The preview shows hours left before and after, gross, cap and net before the shift is accepted.', async ({
    page,
  }) => {
    const office = await ownerDesk(page);
    await expect(office.getByText('Side income').first()).toBeVisible();
    test.fail(
      true,
      'gap: the action dialog previews engine fields, but no shift preview shows hours left before -> after with gross, cap and net',
    );
    await expect(office.getByText(/hours left before|hours after/i)).toBeVisible();
  });

  test('The settlement receipt splits paid and capped amounts and cites the ledger line.', async ({
    page,
  }) => {
    const office = await ownerDesk(page);
    await expect(office.getByText('Side income').first()).toBeVisible();
    test.fail(
      true,
      'gap: receipts are generic result summaries; the paid/capped split and a ledger line id are not shown',
    );
    await expect(office.getByText(/ledger line/i)).toBeVisible();
  });

  test("The hours dial's text equivalent and the tool's reported hours agree, or the difference is explained.", async ({
    page,
  }) => {
    const office = await ownerDesk(page);
    const equivalent = office.getByText(/Text equivalent: used \d+/);
    await expect(equivalent, 'the dial prints a text equivalent').toBeVisible();
    const sentence = await equivalent.innerText();
    const header = await office
      .getByText(/\d+ of \d+ owner hours used|\d+ owner hours used/)
      .first()
      .innerText();
    const usedInText = Number(sentence.match(/used (\d+)/)?.[1]);
    const usedInHeader = Number(
      header.match(/(\d+)(?: of \d+)? owner hours used/)?.[1],
    );
    expect(usedInText, 'the text equivalent matches the visible dial').toBe(
      usedInHeader,
    );
    test.fail(
      true,
      'gap: the dial is never reconciled with the get_owner_status tool output, so a disagreement would have no explanation',
    );
    await expect(office.getByText(/the tool reports/i)).toBeVisible();
  });

  test('The custom-job acceptance shows the evidence checklist before the accept control.', async ({
    page,
  }) => {
    const office = await ownerDesk(page);
    await expect(office.getByText('Side income').first()).toBeVisible();
    test.fail(
      true,
      'gap: the custom-job board has no accept control and no evidence checklist; offers show a licence badge and a Record the job button only',
    );
    await expect(office.getByText(/required before payment/i)).toBeVisible();
  });

  test('A test would fail if a request beyond the remaining owner hours posted income.', async ({
    page,
  }) => {
    const { sessionId } = await createSession(page.request, {
      seed: 'ux-owner-hours-guard',
    });
    try {
      const before = await sessionDetail(page.request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const result = await submitTurn(page.request, sessionId, [
        {
          name: 'record_ancillary_income',
          args: { offFarmHours: 100, wageCentsPerHour: 2000 },
        },
      ]);
      expect(result.ok, 'over-budget work is refused').toBe(false);
      const after = await sessionDetail(page.request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'cash is unchanged by the refused request',
      ).toBe(cashBefore);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });
});
