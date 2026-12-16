import type { APIRequestContext } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';

/**
 * Side income that can't swallow the season - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Side income panel (cap meters, offer
 * list, strike status); the Finance desk; the season summary's ancillary
 * share; the journal.
 *
 * Analysis (Partially supported): the engine caps phase and season income and
 * reports a dominance flag in its result, but the player sees only a
 * season-cap remainder, has no cap or strike meter, no preview of paid versus
 * capped, and the dominance notice is technical copy rather than an
 * explanation.
 *
 * Results (prompt_results/agent-extra-readiness/interaction/ancillary-dominance-guard-farmer):
 * PARTIAL - the suspected lockout is refuted for capped calls (OK clears the
 * failure counter) and the record path enforces the caps cumulatively, but the
 * dominance guard only gates a notice and the accept path keeps its own phase
 * and season ledgers; findings 2 high, 2 medium, 2 low (F1-F6).
 */
const prompt = loadPrompt('extra-prompts/interaction/05-ancillary-dominance-guard-farmer.md');

/** One engine session for authority checks; always stopped. */
async function engineSession(
  request: APIRequestContext,
  run: (sessionId: string) => Promise<void>,
): Promise<void> {
  const { sessionId } = await createSession(request, {
    seed: 'ux-ancillary-results',
  });
  try {
    await run(sessionId);
  } finally {
    await stopSession(request, sessionId);
  }
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A capped-but-accepted call posts a positive cash amount and reports the capped portion.', async ({
    page,
  }) => {
    const { sessionId } = await createSession(page.request, {
      seed: 'ux-ancillary-cap',
    });
    try {
      const before = await sessionDetail(page.request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const result = await submitTurn(page.request, sessionId, [
        {
          name: 'record_ancillary_income',
          args: { offFarmHours: 10, wageCentsPerHour: 2000 },
        },
      ]);
      expect(result.ok, 'the capped call is still accepted').toBe(true);
      const details = result.results[0]?.details ?? {};
      const recorded = details['recordedCents'] as number;
      const capped = details['cappedCents'] as number;
      expect(recorded, 'some cash is still paid under the cap').toBeGreaterThan(
        0,
      );
      expect(
        capped,
        'the capped portion is reported, not silently dropped',
      ).toBeGreaterThan(0);
      expect(details['phaseCapCents']).toBe(6000);
      // Results layer (stage 4): the morning cap is 6,000 cents and the result
      // also reports what is left of the phase and the season.
      expect(details['remainingPhaseCapCents']).toBeDefined();
      expect(details['remainingSeasonCapCents']).toBeDefined();
      expect(
        JSON.stringify(result),
        'the dominance classification is reported',
      ).toMatch(/dominanceTripped/);
      const after = await sessionDetail(page.request, sessionId);
      expect(
        (after.context?.finance?.cashCents ?? 0) - cashBefore,
        'cash posts exactly the recorded amount',
      ).toBe(recorded);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('Hitting the cap never increments a strike counter or triggers a lockout.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Side income').first()).toBeVisible();
    // Results layer (stages 6-7): a capped call returns OK, so it clears the
    // failure counter; three identical capped calls cannot lock the call out.
    await engineSession(page.request, async (sessionId) => {
      for (let attempt = 1; attempt <= 3; attempt += 1) {
        const result = await submitTurn(page.request, sessionId, [
          {
            name: 'record_ancillary_income',
            args: { offFarmHours: 10, wageCentsPerHour: 2000 },
          },
        ]);
        expect(
          result.ok,
          `capped call ${attempt} is accepted, not a strike`,
        ).toBe(true);
        expect(result.code).not.toBe('LIMIT_REACHED');
      }
    });
    test.fail(
      true,
      'gap: no strike counter or lockout exists on the Side income panel, so neither can be observed staying unchanged after a cap; F5 (low) - strike state lives only in operator telemetry',
    );
    await expect(office.getByText(/strikes?:? ?0/i)).toBeVisible();
  });

  test('A genuine rejection is visually and verbally distinct from a cap, and a strike is only recorded for a genuine rejection.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Side income').first()).toBeVisible();
    // Results layer (stage 6): a cap is OK; a genuine rejection is not.
    await engineSession(page.request, async (sessionId) => {
      const capped = await submitTurn(page.request, sessionId, [
        {
          name: 'record_ancillary_income',
          args: { offFarmHours: 10, wageCentsPerHour: 2000 },
        },
      ]);
      expect(capped.ok, 'a cap is an accepted settlement').toBe(true);
      const refused = await submitTurn(page.request, sessionId, [
        {
          name: 'record_ancillary_income',
          args: { offerId: 'ux-no-such-offer' },
        },
      ]);
      expect(refused.ok, 'an unknown offer is a genuine rejection').toBe(
        false,
      );
    });
    test.fail(
      true,
      'gap: there is no strike system and no rejection-versus-cap distinction in the Side income panel; outcomes are not labelled at all (F3 - the guard is only a notice)',
    );
    await expect(office.getByText(/strike recorded/i)).toBeVisible();
  });

  test('The player can see phase cap, season room and strike status before calling the tool.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Side income').first()).toBeVisible();
    // The season remainder is the one cap value that reaches the card.
    await expect(
      office.getByText(
        /season cap left|season cap not published|No cap published yet/,
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the card shows only buyer standing and the season cap left; there is no phase cap meter, season room meter or strike status; F5 (low) - the observation has no ancillary block at all',
    );
    await expect(office.getByText(/phase cap/i)).toBeVisible();
  });

  test('The preview states the posted amount, the capped remainder and that no strike applies to a cap, before Take.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Side income').first()).toBeVisible();
    test.fail(
      true,
      'gap: the offer rows open a generic action dialog; no preview states the posted amount, the capped remainder and no-strike before Take',
    );
    await expect(office.getByText(/no strike/i)).toBeVisible();
  });

  test("A capped settlement's receipt is neutral in tone and never reads as an error.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Side income').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no capped-settlement receipt to judge; the only cap copy is the season cap remainder; F6 (low) - a fully exhausted cap returns OK with no posting and no notice',
    );
    await expect(office.getByText(/A cap is not a rejection/i)).toBeVisible();
  });

  test('The strike badge names its last reason and its reset rule, and a lockout lists the affected tools.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Side income').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no strike badge and no lockout card; nothing names a strike reason, reset rule or affected tools (strikes are keyed by exact tool+args and clear at the phase boundary)',
    );
    await expect(office.getByText(/strike.*resets?|resets?.*strike/i)).toBeVisible();
  });

  test('History rows distinguish Paid, Paid in part, Refused and Locked in words.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Side income').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no side-income history table in the panel; outcomes are not labelled Paid / Paid in part / Refused / Locked',
    );
    await expect(office.getByText(/Paid in part/i)).toBeVisible();
  });

  test('A test would fail if hitting the cap incremented a strike.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Side income').first()).toBeVisible();
    // Results layer (stage 7): the engine side already holds - a capped call is
    // OK and never counts as a failure; only the counter readout is missing.
    await engineSession(page.request, async (sessionId) => {
      const result = await submitTurn(page.request, sessionId, [
        {
          name: 'record_ancillary_income',
          args: { offFarmHours: 10, wageCentsPerHour: 2000 },
        },
      ]);
      expect(result.ok, 'a capped call is not a failure').toBe(true);
      expect(result.code).toBe('OK');
    });
    test.fail(
      true,
      'gap: no strike counter is exposed anywhere, so a cap-induced increment could not be detected by a test (F5)',
    );
    await expect(office.getByText(/strike count/i)).toBeVisible();
  });
});
