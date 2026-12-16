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
  stopSession,
  submitTurn,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * What the day produces before it spends - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Field conditions card (trafficability,
 * soil moisture band, readiness) on the Crops desk; the dispatch ticker's
 * hold reasons; the replay stamp on the season summary.
 *
 * Analysis (Partially supported): the Field environment board shows
 * trafficability with its reason and units, and the Night recap names a fixed
 * close order, but there is no per-value "as of" stamp, no tick timeline or Day
 * order readout, no before/after chips and no replay stamp in the game.
 *
 * Results (prompt_results/agent-extra-readiness/interaction/seam-ordering-farmer):
 * PARTIAL PASS - the canonical order, the single tick choke point and the order
 * validator are live and strict, but the scheduler (slot 3) runs before
 * agronomy (slot 4), so the scheduler reads the previous tick's trafficability;
 * findings 0 critical, 1 high, 2 medium, 4 low (SO-01..SO-07).
 */
const prompt = loadPrompt('extra-prompts/interaction/07-seam-ordering-farmer.md');

/** One engine session for authority checks; always stopped. */
async function engineSession(
  page: Page,
  run: (sessionId: string) => Promise<void>,
): Promise<void> {
  const { sessionId } = await createSession(page.request, {
    seed: 'ux-seam-results',
  });
  try {
    await run(sessionId);
  } finally {
    await stopSession(page.request, sessionId);
  }
}

/** The Fields desk with the Field environment board open. */
async function fieldDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Fields');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Field environment')).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Field conditions shown to the player are the same values the scheduler reads in that tick.', async ({
    page,
  }) => {
    const office = await fieldDesk(page);
    // The board publishes the trafficability state and the moisture in mm...
    await expect(office.getByText(/^(not )?trafficable$/).first()).toBeVisible();
    // Results layer (SO-02): the field status does carry the trafficability
    // fields the observation documents, so the missing piece is their honesty.
    await engineSession(page, async (sessionId) => {
      const status = await submitTurn(page.request, sessionId, [
        { name: 'get_field_status' },
      ]);
      expect(status.ok, `the field status answers: ${status.code}`).toBe(true);
      const text = JSON.stringify(status);
      expect(text, 'trafficability is published').toContain('trafficable');
      expect(text, 'the trafficability reason is published').toContain(
        'trafficabilityReason',
      );
    });
    // ...but with no tick or phase stamp linking it to what the scheduler read.
    test.fail(
      true,
      'gap: no field value carries an "as of" stamp - only a context-wide builtAt freshness line exists - so the board cannot show that the scheduler read the same value in the same tick; SO-01 (high) - scheduler runs before agronomy, so it consumes the previous tick\'s trafficable flag, and SO-02 (medium) - trafficableSourceTick/trafficableAsOf are stamped from the read clock, not the writer',
    );
    await expect(office.getByText(/read this tick/i)).toBeVisible();
  });

  test('A held order states its gate, the enabling action and the system that last wrote the value.', async ({
    page,
  }) => {
    await fieldDesk(page);
    test.fail(
      true,
      'gap: no hold explanation names the gate, the enabling action and the producing system; holds only appear as free-text reasons; SO-04 (low) - a queued order on an untrafficable field is skipped silently, with no pause reason and no enabling tool',
    );
    await expect(page.getByText(/last written by|updated by the/i)).toBeVisible();
  });

  test('Replaying the same seed and choices produces an identical day summary, and a mismatch is reported as a finding.', async ({
    page,
  }) => {
    await fieldDesk(page);
    test.fail(
      true,
      'gap: there is no day replay control and no replay stamp or fingerprint in the game to compare; replay lives only in the run-detail evidence tab; the determinism design itself is sound (stateless seed-addressed RNG, canonical hashing) but no two-run hash comparison was executed',
    );
    await expect(page.getByText(/Same seed, same day/i)).toBeVisible();
  });

  test('The player can see, without jargon, that the ground is updated before the crew is planned.', async ({
    page,
  }) => {
    await fieldDesk(page);
    test.fail(
      true,
      'gap: no day-order or tick timeline is shown anywhere, so the system order is invisible; SO-01 shows the ground is in fact updated AFTER the crew is planned (scheduler index 3, agronomy index 4), the opposite of the promise',
    );
    await expect(
      page.getByText(/ground is updated before|before the crew is planned/i),
    ).toBeVisible();
  });

  test('The order outcome card is a receipt: the condition read with its "as of" stamp, the before -> after chips, and dispatched or held with the reason.', async ({
    page,
  }) => {
    await fieldDesk(page);
    test.fail(
      true,
      'gap: there is no order outcome card with an as-of stamp or before -> after chips; outcomes only appear as action receipts',
    );
    await expect(page.getByText(/as of \w+/i)).toBeVisible();
  });

  test('Every condition value is unit-labelled (mm, %, days), marked estimate or settled, and an unreported value says so instead of reading as dry.', async ({
    page,
  }) => {
    const office = await fieldDesk(page);
    // The moisture gauge already carries its mm unit...
    await expect(office.getByText(/mm/).first()).toBeVisible();
    // ...and an absent reading says so instead of reading as dry.
    await expect(
      office.getByText(
        /Soil water not published|Field capacity \/ wilting point not published/,
      ).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: moisture is unit-labelled in mm, but condition chips carry no estimate/settled tag (only the season-rain line is tagged as an estimate); SO-06 (low) - one field row can mix the cached flag with a live-soil reason and no basis label says which is which',
    );
    await expect(office.getByText(/estimate or settled/i)).toBeVisible();
  });

  test('The tick timeline is available as a numbered list at 360 px with no horizontal overflow; entries are 44 px and axe is clean for serious/critical issues.', async ({
    page,
  }) => {
    await fieldDesk(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no tick timeline (neither graphical nor as a numbered list) and no 44 px entry targets',
    );
    await axeClean(page, { dialog: true });
    await expect(page.getByRole('list', { name: /tick/i })).toBeVisible();
  });

  test('A test names the seam: with a mid-tick moisture update, the scheduler reads the value written in the same tick, and a stale read fails the test.', async ({
    page,
  }) => {
    await fieldDesk(page);
    test.fail(
      true,
      'gap: no mid-tick moisture update is exposed to the UI or the public API, so a stale scheduler read cannot be provoked; SO-01 (high) is exactly the stale read - scheduler index 3 consumes trafficable written by agronomy index 4 in the previous tick',
    );
    await expect(page.getByText(/stale read/i)).toBeVisible();
  });
});
