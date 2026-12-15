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
 */
const prompt = loadPrompt('extra-prompts/interaction/05-ancillary-dominance-guard-farmer.md');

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
    test.fail(
      true,
      'gap: no strike counter or lockout exists in the engine or the Side income panel, so neither can be observed staying unchanged after a cap',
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
    test.fail(
      true,
      'gap: there is no strike system and no rejection-versus-cap distinction in the Side income panel; outcomes are not labelled at all',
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
      'gap: the card shows only buyer standing and the season cap left; there is no phase cap meter, season room meter or strike status',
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
      'gap: there is no capped-settlement receipt to judge; the only cap copy is the season cap remainder',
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
      'gap: there is no strike badge and no lockout card; nothing names a strike reason, reset rule or affected tools',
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
    test.fail(
      true,
      'gap: no strike counter is exposed anywhere, so a cap-induced increment could not be detected by a test',
    );
    await expect(office.getByText(/strike count/i)).toBeVisible();
  });
});
