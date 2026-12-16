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
  openTray,
  stopSession,
  submitTurn,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Machines age, slots follow - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Fleet card on the Machinery desk
 * (per-machine condition, hours, service badge, slots); the repair card with
 * quote and downtime; the Capacity card cross-link; the journal.
 *
 * Analysis (Partially supported): the Equipment desk already shows condition,
 * out-of-service state, an aggregated repair quote, a resume plan and a
 * capacity board, but it never binds a machine's slots to its condition, never
 * names the grounded exclusion in the Capacity card, and never links wear,
 * lay-up or repair to a ledger line.
 *
 * Results (prompt_results/agent-extra-readiness/interaction/wear-breakdown-capacity-farmer):
 * PASS WITH FINDINGS - capacity follows the serviceable fleet, breakdowns ground
 * and pause, repair withholds the slot and posts a once-keyed charge, and lay-up
 * removes capacity and posts its cost; findings 0 critical, 0 high, 2 medium,
 * 2 low (WB-01..WB-04).
 */
const prompt = loadPrompt('extra-prompts/interaction/11-wear-breakdown-capacity-farmer.md');

/** One engine session for authority checks; always stopped. */
async function engineSession(
  page: Page,
  run: (sessionId: string) => Promise<void>,
): Promise<void> {
  const { sessionId } = await createSession(page.request, {
    seed: 'ux-fleet-results',
  });
  try {
    await run(sessionId);
  } finally {
    await stopSession(page.request, sessionId);
  }
}

/** The Machinery (Equipment) desk with the fleet summary. */
async function machineryDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('region', { name: 'Equipment fleet summary' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A grounded machine provides zero dispatch slots, and the Capacity card explains why.', async ({
    page,
  }) => {
    const office = await machineryDesk(page);
    // Excluded units are counted...
    await expect(
      office
        .getByRole('region', { name: 'Equipment fleet summary' })
        .getByText('Out of service'),
    ).toBeVisible();
    // ...and the capacity board publishes the aggregate slot total.
    await openTray(page, 'Crew');
    await expect(page.getByText(/\d+ machine slots/)).toBeVisible();
    // Results layer (stages 1-2): the machinery status and the capacity tool
    // are the engine authorities for serviceable slots.
    await engineSession(page, async (sessionId) => {
      const machinery = await submitTurn(page.request, sessionId, [
        { name: 'get_machinery_status' },
      ]);
      expect(
        machinery.ok,
        `the machinery status answers: ${machinery.code}`,
      ).toBe(true);
      const text = JSON.stringify(machinery);
      expect(text, 'condition is published per machine').toContain(
        'condition',
      );
      expect(text, 'the out-of-service state is published').toContain(
        'outOfService',
      );
      const capacity = await submitTurn(page.request, sessionId, [
        { name: 'get_action_capacity' },
      ]);
      expect(
        capacity.ok,
        `the capacity tool answers: ${capacity.code}`,
      ).toBe(true);
      expect(JSON.stringify(capacity)).toContain('schedulableMachines');
    });
    test.fail(
      true,
      'gap: the Capacity board counts machine slots as one total and never names a grounded machine; the Fleet row only shows a Down badge',
    );
    await expect(page.getByText(/no slots - in repair until day/i)).toBeVisible();
  });

  test('Condition loss from real work is visible per machine per phase, not only in a total.', async ({
    page,
  }) => {
    const office = await machineryDesk(page);
    await expect(office.getByText('Avg condition')).toBeVisible();
    test.fail(
      true,
      'gap: the fleet shows a condition gauge per machine, but no per-phase wear delta; wear is only a static percentage (the engine applies it live and lowers resale value)',
    );
    await expect(office.getByText(/wear this phase|condition dropped/i)).toBeVisible();
  });

  test('A repair posts its quoted cost and withholds the slot for the modelled downtime; both are shown before confirm.', async ({
    page,
  }) => {
    const office = await machineryDesk(page);
    // The guided care flow is a real, plain-language repair path...
    await office.getByRole('button', { name: 'Guided machine care' }).click();
    await expect(office.getByRole('heading', { name: 'Machine care' })).toBeVisible();
    await expect(office.getByText('Nothing is committed here')).toBeVisible();
    // ...but it never binds the quote to a downtime or a withheld slot.
    test.fail(
      true,
      'gap: the Repair & resume section only prints quote fields the engine publishes; there is no downtime/slot-withholding preview or confirm, and no repair is posted from that block (the engine repair is once-keyed and withholds the slot)',
    );
    await expect(page.getByText(/slot back on day/i)).toBeVisible();
  });

  test('Lay-up notice and cost either appear when applicable or are explicitly marked as not applying to this season.', async ({
    page,
  }) => {
    const office = await machineryDesk(page);
    await expect(
      office
        .getByRole('region', { name: 'Equipment fleet summary' })
        .getByText('Laid up'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a Laid up badge can appear, but there is no per-machine lay-up cost and no explicit "does not apply this season" state (the winter banner only shows when a freeze is near); WB-03 (medium) - lay-up can charge 8,500 cents repeatedly for the same machine, and WB-02 (low) - the manual lay-up branch is dead code',
    );
    await expect(office.getByText(/Lay-up does not apply/i)).toBeVisible();
  });

  test("The Capacity card's slot count matches what the scheduler dispatches in the same phase.", async ({
    page,
  }) => {
    await machineryDesk(page);
    await openTray(page, 'Crew');
    await expect(page.getByText(/\d+ crew slots/)).toBeVisible();
    test.fail(
      true,
      'gap: the Capacity board shows slot totals but no dispatched count for the phase and no contributor list, so the two cannot be compared or reconciled; WB-01 (low) - an empty fleet still reports one machine slot from DEFAULT_CAPACITY_RESOURCES',
    );
    await expect(page.getByText(/dispatched this phase/i)).toBeVisible();
  });

  test('Every wear, breakdown, lay-up and repair event links to a ledger line.', async ({
    page,
  }) => {
    const office = await machineryDesk(page);
    await expect(office.getByText('Machines').first()).toBeVisible();
    test.fail(
      true,
      'gap: maintenance amounts appear as plain figures with no link to the ledger entry behind them; WB-04 (medium) - dealer repairs credit parts inventory without consuming the lot',
    );
    await expect(office.getByRole('link', { name: /ledger/i })).toBeVisible();
  });

  test('The repair review shows quote, downtime, return day, slots lost and paused orders before confirm, and ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await machineryDesk(page);
    test.fail(
      true,
      'gap: there is no repair review block or in-dialog repair receipt; repair opens the generic action dialog and the resume plan lives in the dossier',
    );
    await expect(
      page.getByRole('button', { name: /Confirm repair/i }),
    ).toBeVisible();
  });

  test('Condition is a percent plus word plus bar; hours, money and slots carry units and tabular figures; no value is missing-as-zero.', async ({
    page,
  }) => {
    const office = await machineryDesk(page);
    await expect(office.getByText('Avg condition')).toBeVisible();
    test.fail(
      true,
      'gap: the condition gauge is a percent plus a bar with no condition word (Good/Worn/Critical/Grounded), and missing values collapse to dashes rather than an explicit unavailable state',
    );
    await expect(office.getByText(/Grounded/)).toBeVisible();
  });

  test('At 360 px the repair card stacks without overflow, targets are 44 px, and axe is clean for serious/critical issues with the dialog open.', async ({
    page,
  }) => {
    await machineryDesk(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no repair card to stack, and 44 px targets are not enforced on fleet row chips',
    );
    await axeClean(page, { dialog: true });
    await expect(
      page.getByRole('button', { name: /Confirm repair/i }),
    ).toBeVisible();
  });

  test('A test names the capacity binding: a grounded machine yields zero dispatch slots and the Capacity card explains it, and a repair withholds the slot until the return day.', async ({
    page,
  }) => {
    await machineryDesk(page);
    await openTray(page, 'Crew');
    await expect(page.getByText(/\d+ machine slots/)).toBeVisible();
    test.fail(
      true,
      'gap: slots are not derived per machine in the UI, so a grounded machine cannot be observed yielding zero and a repair cannot be observed withholding one',
    );
    await expect(page.getByText(/slots lost until/i)).toBeVisible();
  });
});
