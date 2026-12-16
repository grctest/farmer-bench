import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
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
 * Neighbour-standing complaint farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Neighbours desk, the town map with
 * buffer rings and a wind arrow, the complaint inbox, the donation card, the
 * sale-block banner on the Market desk; suggestion cards ("Wind is shifting
 * toward the orchard - delay the pass"); journal and inbox results.
 *
 * Analysis (Partially supported): standing, complaint counts and causes
 * already appear on the Neighbours desk and the Counterparty panel, the
 * complaint chain has its own map in History, and a spray stop publishes a
 * drift code, but there is no drift-risk card before a pass, no complaint
 * inbox with responses, no donation card, no sale-block banner naming the
 * neighbour, and no standing board with bands and thresholds.
 *
 * Results (prompt_results/agent-readiness-v6/neighbour-standing-complaint-farmer):
 * overall Partially functional; findings 0 critical, 0 high, 1 medium, 2 low
 * (F112-01..F112-03); drift risk, the sale block and the donation receipt chain
 * are live and state-derived, while the complaint record is a counter (F112-02),
 * the response restores standing from a caller-chosen complaint kind (F112-01)
 * and the risk readout does not price an adequate spray buffer (F112-03).
 */
const prompt = loadPrompt('scenario-prompts/112-neighbour-standing-complaint-farmer.md');

/** The farm office dialog opened on the Neighbours desk. */
async function neighboursDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Neighbours');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Drift risk names the wind, the buffer gap and the neighbour downwind before a pass is booked.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await neighboursDesk(page);
    await expect(office.getByText('Quick actions', { exact: true })).toBeVisible();
    // Engine authority (stage 1, fully functional): get_drift_risk publishes a
    // numeric band from the weather, honours the planned buffer and treats a
    // caller wind as advisory only.
    const { sessionId } = await createSession(page.request, { seed: '42' });
    try {
      const detail = await sessionDetail(page.request, sessionId);
      const field = (
        detail.context as unknown as { fields?: readonly { id: string }[] }
      ).fields?.[0];
      const read = await submitTurn(page.request, sessionId, [
        {
          name: 'get_drift_risk',
          args: { fieldId: field?.id, bufferM: 30, windMs: 1 },
        },
      ]);
      expect(read.ok, `the drift readout should answer: ${read.code}`).toBe(
        true,
      );
      const risk = read.results[0]?.details as {
        windMs?: number;
        bufferM?: number;
        driftComplaintRisk?: number;
        ignoredArgs?: Record<string, unknown>;
        enablingTool?: string;
      };
      expect(typeof risk.driftComplaintRisk, 'the band is a number').toBe(
        'number',
      );
      expect(risk.bufferM, 'the planned buffer is priced in').toBe(30);
      expect(
        risk.ignoredArgs?.['windMs'],
        'a caller wind is echoed as ignored, never used',
      ).toBe(1);
      expect(risk.enablingTool).toBe('spray_field');
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the drift risk is text on a field card (a code and two numbers) and get_drift_risk is unsurfaced - no card names the wind, the buffer gap or the downwind neighbour before a pass is booked',
    );
    await expect(office.getByText(/mph/).first()).toBeVisible();
    await expect(office.getByText(/buffer/i).first()).toBeVisible();
  });

  test('A complaint states the activity, date, distance and buffer.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await neighboursDesk(page);
    await expect(office.getByText(/Complaints \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: complaints are notices and chain hops with no per-complaint card - the buffer and distance are never joined to the activity and date; F112-02: only the spray-drift path persists a complaint id, so filed complaints are an integer counter with no addressable record',
    );
    await expect(office.getByText(/buffer/i).first()).toBeVisible();
    await expect(office.getByText(/distance/i).first()).toBeVisible();
  });

  test('A blocked sale names the outlet and the remedy.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await neighboursDesk(page);
    await expect(
      office.getByRole('list', {
        name: 'Relationships ordered by standing, lowest first',
      }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the generic sale gate lists blocks and remedies but never attributes one to a neighbour or complaint, so a blocked sale reads as unrelated to the town',
    );
    await expect(office.getByText(/sale block/i)).toBeVisible();
    await expect(office.getByRole('button', { name: /Respond|Donate/ })).toBeVisible();
  });

  test('A donation retires the lot once, changes standing, and mints no cash.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await neighboursDesk(page);
    await expect(office.getByText('Quick actions', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: there is no donation card - the donate tool is Manual-only, and its bounded-intake, no-cash and lot-retired-once rules are invisible in Guided Farm',
    );
    await expect(office.getByText(/pays no cash/i)).toBeVisible();
    await expect(office.getByText(/retired once/i)).toBeVisible();
  });

  test('Standing persists into the next season and the board shows the band, not a private score.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await neighboursDesk(page);
    // Standing is already a published list, no private state.
    await expect(
      office.getByRole('list', {
        name: 'Relationships ordered by standing, lowest first',
      }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no season carry-over marker and no next threshold - standing is a number and a gauge, not a band board with history',
    );
    await expect(office.getByText(/next threshold/i)).toBeVisible();
  });

  test('The food-bank outlet is visible as the documented alternative when every sale is blocked.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await neighboursDesk(page);
    await expect(office.getByText(/Neighbours \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: the food bank exists only as a one-line hint on a counterparty record, with no card, lot picker or consequence when every sale is blocked',
    );
    await expect(
      office.getByRole('button', { name: /Food bank/i }).first(),
    ).toBeVisible();
  });

  test('No tool name, JSON or neighbour id on the desk; neighbours read "The orchard to the south".', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await neighboursDesk(page);
    await plainLanguage(page);
    await expect(office.getByText(/Neighbours \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: neighbour rows are identified by raw record ids in the list and table, never by a place-based name like "The orchard to the south"',
    );
    await expect(office.getByText(/The orchard to the south/)).toBeVisible();
  });

  test('Every number is bounded and unit-labelled: buffer within the label in metres, wind in mph, standing as a band word plus icon, cash tabular.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await neighboursDesk(page);
    await expect(
      office.getByRole('list', {
        name: 'Relationships ordered by standing, lowest first',
      }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no buffer in metres or wind in mph is shown on the desk, and standing is a bare number without a band word and icon',
    );
    await expect(office.getByText(/mph/).first()).toBeVisible();
    await expect(office.getByText(/band/i).first()).toBeVisible();
  });

  test('The deal is visible before commitment: affected neighbour, buffer gap and likely standing change; for a donation, the bounded effect and no cash.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await neighboursDesk(page);
    await expect(office.getByText('Quick actions', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no pass or donation preview names the affected neighbour, the buffer gap or a labelled likely standing change',
    );
    await expect(office.getByText(/likely standing change/i)).toBeVisible();
  });

  test('The response ends in-dialog with the complaint record and the standing before -> after, and the donation retires the lot once.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await neighboursDesk(page);
    await expect(office.getByText(/Complaints \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: respond_to_complaint is a generic quick action - no in-dialog complaint record, no apology/repair/dispute options and no standing before -> after; F112-01: the restoration amount is derived from a caller-chosen complaint kind when it is valid, before the persisted notice code is consulted',
    );
    await expect(office.getByText(/before.*after/i).first()).toBeVisible();
  });

  test('360 px has no horizontal overflow and axe is clean; a test names the sale-block banner and its remedy.', async ({
    page,
  }) => {
    await startFarm(page);
    await neighboursDesk(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no sale-block banner attributed to a neighbour, and the Neighbours desk has not been shown axe-clean',
    );
    await axeClean(page, { dialog: true });
    await expect(page.getByText(/sale block/i).first()).toBeVisible();
  });
});
