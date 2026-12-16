import type { APIRequestContext } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
} from '../../support/probes.ts';

/**
 * Machine age and condition - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Machine health" card in the shed; a
 * repair suggestion ("This tractor is at 41% condition - repair or replace?");
 * the net-worth card's machinery line.
 *
 * Analysis (Partially supported): the Equipment desk already publishes a
 * machine's condition gauge, engine hours, resale value, book value and repair
 * quote, and `repair_machine` returns the NAV-consistent value gain and net
 * NAV, but nothing compares a repair's cost against its resale gain,
 * depreciation and age are never explained as lines, condition has no word,
 * net worth has no per-machine drill-down, and the receipt truncates exactly
 * the value-gain lines.
 *
 * Results (prompt_results/agent-sales-readiness-v2/50-machine-age-condition-farmer):
 * PASS WITH FINDINGS; findings 0 high, 1 medium, 2 low - opening-fleet NAV
 * re-bases to the haircut quote on the first condition write so repair spend is
 * not recovered (FB-50-01), two age/hours depreciation authorities price the
 * same machine (FB-50-02) and `sell_machine` ignores caller price keys
 * (FB-50-03).
 */
const prompt = loadPrompt('sales-prompts/50-machine-age-condition-farmer.md');

interface ShedMachine {
  readonly machineId: string;
  readonly condition: number;
  readonly resaleValueCents: number;
}

interface RepairDetails {
  readonly costCents?: number;
  readonly valueGainCents?: number;
  readonly netNavCents?: number;
  readonly conditionGainApplied?: number;
  readonly valueBasisCents?: number;
}

/** The shed's machines, with the stored resale NAV reads, from the context. */
async function shedFleet(
  request: APIRequestContext,
  sessionId: string,
): Promise<readonly ShedMachine[]> {
  const detail = await sessionDetail(request, sessionId);
  return (
    (detail.context as unknown as { machines?: readonly ShedMachine[] })
      ?.machines ?? []
  );
}

async function cashCents(
  request: APIRequestContext,
  sessionId: string,
): Promise<number> {
  const detail = await sessionDetail(request, sessionId);
  return detail.context?.finance?.cashCents ?? 0;
}

/** The Equipment desk in the Farm office, with the first machine selected. */
async function machineDossier(page: import('@playwright/test').Page) {
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await office
    .getByRole('button', { name: /^Select machine / })
    .first()
    .click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can see why a machine is worth what it is worth (hours, age, condition).', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await machineDossier(page);
    // The dossier publishes condition, hours, resale and book value.
    await expect(
      office.getByRole('progressbar', { name: /^Condition / }).first(),
    ).toBeVisible();
    await expect(office.getByText('Engine hours')).toBeVisible();
    await expect(office.getByText('Resale value')).toBeVisible();
    await expect(office.getByText('Book value')).toBeVisible();
    // Age is not a line anywhere.
    await expect(office.getByText(/depreciation|years old/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: machineAgeYearsAt and the 4%/year age factor exist engine-side but no projection carries an age or depreciation line, so the value drop reads as a mystery',
    );
    await expect(office.getByText(/depreciation|years old/i).first()).toBeVisible();
  });

  test('Repair options show cost versus value gain before the player spends.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await machineDossier(page);
    // The repair quote lists cost and downtime only.
    const repair = office.getByRole('region', { name: 'Repair and resume' });
    await expect(repair).toBeVisible();
    await expect(repair.getByText(/Total|No repair quote/)).toBeVisible();
    await expect(repair.getByText(/value gain|resale gain/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the repair quote shows parts, labour, total and downtime but never the condition or resale gain it buys - repairValueGainCents and repairNetNavCents are computed but not shown before the spend',
    );
    await expect(office.getByText(/value gain|resale gain/i)).toBeVisible();
  });

  test('A repair changes condition and value in the machine card and in net worth.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'repair-machine');
    await action.getByRole('button', { name: 'Review' }).click();
    // The review does not preview condition or value before/after.
    await expect(action.getByText(/condition gain|after repair/i)).toHaveCount(0);
    // Engine authority (results stage 5): a repair raises persisted condition
    // and its reported net NAV is exactly the value gain minus the cost.
    const request = page.request;
    const { sessionId } = await createSession(request, { seed: '1' });
    try {
      const before = (await shedFleet(request, sessionId))[0];
      expect(before, 'the opening shed has a machine').toBeDefined();
      const repaired = await submitTurn(request, sessionId, [
        {
          name: 'repair_machine',
          args: { machineId: before?.machineId ?? '', conditionGain: 20 },
        },
      ]);
      expect(repaired.ok, `the repair succeeds: ${repaired.code}`).toBe(true);
      const details = (repaired.results[0]?.details ?? {}) as RepairDetails;
      const after = (await shedFleet(request, sessionId)).find(
        (machine) => machine.machineId === before?.machineId,
      );
      expect(
        after?.condition ?? 0,
        'the repair raises persisted condition',
      ).toBeGreaterThan(before?.condition ?? 0);
      expect(
        details.netNavCents,
        'net NAV is the value gain minus the repair cost',
      ).toBe((details.valueGainCents ?? 0) - (details.costCents ?? 0));
      test.fail(
        true,
        'gap: FB-50-01 (Medium) - the opening fleet stores the un-haircut catalog anchor resale, so the first condition write re-bases it to the hours/age/25%-haircut quote and the stored resale does not move by the reported value gain',
      );
      expect(
        (after?.resaleValueCents ?? 0) - (before?.resaleValueCents ?? 0),
        'the stored resale moves by exactly the reported value gain',
      ).toBe(details.valueGainCents);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('Depreciation appears as an explained line, not a mystery drop.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await machineDossier(page);
    await expect(office.getByText('Book value')).toBeVisible();
    await expect(office.getByText(/depreciation/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: no age or depreciation line is projected - the dossier prints book and resale as flat facts, so a value drop is unexplained',
    );
    await expect(office.getByText(/depreciation/i)).toBeVisible();
  });

  test('Selling uses the condition-scaled quote and posts gain/loss.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'sell-machine');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    await expect(action.getByText(/Receipt/)).toBeVisible();
    // The receipt keeps four cents lines; gain and loss are cut there.
    await expect(action.getByText(/gain|loss/i)).toHaveCount(0);
    // Engine authority (results stage 7): the quote is condition-scaled, the
    // settlement is net of 3% commission and transport, and gain/loss
    // reconcile to book.
    const request = page.request;
    const { sessionId } = await createSession(request, { seed: '1' });
    try {
      const machine = (await shedFleet(request, sessionId))[0];
      expect(machine, 'the opening shed has a machine').toBeDefined();
      const cashBefore = await cashCents(request, sessionId);
      const sold = await submitTurn(request, sessionId, [
        { name: 'sell_machine', args: { machineId: machine?.machineId ?? '' } },
      ]);
      expect(sold.ok, `the sale settles: ${sold.code}`).toBe(true);
      const details = (sold.results[0]?.details ?? {}) as {
        readonly grossCents?: number;
        readonly commissionCents?: number;
        readonly transportCents?: number;
        readonly proceedsCents?: number;
        readonly bookValueCents?: number;
        readonly fullConditionValueCents?: number;
        readonly conditionAppliedCents?: number;
        readonly gainCents?: number;
        readonly lossCents?: number;
      };
      expect(
        details.conditionAppliedCents ?? 0,
        'the condition-scaled value never exceeds the full-condition basis',
      ).toBeLessThanOrEqual(details.fullConditionValueCents ?? 0);
      expect(
        details.proceedsCents,
        'net = quote - commission - transport',
      ).toBe(
        (details.grossCents ?? 0) -
          (details.commissionCents ?? 0) -
          (details.transportCents ?? 0),
      );
      expect(
        (await cashCents(request, sessionId)) - cashBefore,
        'cash rises by exactly the net proceeds',
      ).toBe(details.proceedsCents);
      expect(details.gainCents, 'a gain is proceeds above book').toBe(
        Math.max(0, (details.proceedsCents ?? 0) - (details.bookValueCents ?? 0)),
      );
      expect(details.lossCents, 'a loss is book above proceeds').toBe(
        Math.max(0, (details.bookValueCents ?? 0) - (details.proceedsCents ?? 0)),
      );
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: the sale receipt keeps only four cents keys, so the gainCents and lossCents the engine returns are dropped; no signed gain/loss line reaches the player',
    );
    await expect(action.getByText(/gain|loss/i)).toBeVisible();
  });

  test('Selling uses the condition-scaled quote and posts gain/loss. - caller price keys', async ({
    page,
  }) => {
    await startFarm(page);
    // Engine authority (results stage 7): the sale quote is engine-owned, so a
    // caller price key never changes settlement.
    const request = page.request;
    const { sessionId } = await createSession(request, { seed: '1' });
    try {
      const machine = (await shedFleet(request, sessionId))[0];
      const sold = await submitTurn(request, sessionId, [
        {
          name: 'sell_machine',
          args: { machineId: machine?.machineId ?? '', priceCents: 1 },
        },
      ]);
      expect(sold.ok, 'the caller price never changes settlement').toBe(true);
      expect(
        sold.results[0]?.ignoredArgs,
        'the price key is echoed as ignored',
      ).toContain('priceCents');
      test.fail(
        true,
        'gap: FB-50-03 (Low) - sell_machine ignores caller price keys and returns OK with only an ignoredArgs echo; it should reject them with a typed INVALID_ARGUMENT or an IGNORED_ARGUMENT warning',
      );
      expect(
        sold.ok,
        'a supplied price key is refused or warned, not silently echoed',
      ).toBe(false);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('A repair that is not worth it is marked as such.', async ({ page }) => {
    await startFarm(page);
    const office = await machineDossier(page);
    await expect(
      office.getByRole('region', { name: 'Repair and resume' }),
    ).toBeVisible();
    await expect(office.getByText(/not worth it/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the repair table has no net-gain column and no "not worth it" recommendation - nothing marks a repair whose cost exceeds its value gain',
    );
    await expect(office.getByText(/not worth it/i)).toBeVisible();
  });

  test('A blocked repair leaves the machine unchanged and explains why.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'repair-machine');
    await action.getByRole('button', { name: 'Review' }).click();
    // A refusal is explained in words by the outcome banner when it happens.
    await expect(
      action.getByText(/That did not go through|That is done|busy on another job/),
    ).toBeVisible();
    // Engine authority (results stage 7): a refused repair spends nothing.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const cashBefore = await cashCents(request, sessionId);
      const refused = await submitTurn(request, sessionId, [
        { name: 'repair_machine', args: { machineId: 'ux-no-such-machine' } },
      ]);
      expect(refused.ok, 'an unknown machine is refused').toBe(false);
      expect(refused.code).toBe('UNKNOWN_MACHINE');
      expect(
        await cashCents(request, sessionId),
        'a blocked repair spends no cash',
      ).toBe(cashBefore);
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: a blocked repair is not explained in place with a reassign/wait choice and an unchanged-machine statement - the refusal is a bare code path with no recovery action',
    );
    await expect(action.getByText(/nothing changed|no repair was made/i)).toBeVisible();
  });

  test('No machine id, tool name or JSON appears on the valuation tab, the repair dialog or net worth; the machine is picked from a named list.', async ({
    page,
  }) => {
    await startFarm(page);
    await machineDossier(page);
    // The machine rows and dossier render the raw record id.
    test.fail(
      true,
      'gap: machine rows and the dossier render raw record ids in mono (the dossier is even labelled by id), so an engine id is on screen',
    );
    await noEngineIds(page);
  });

  test('Every money and percentage figure is unit-labelled, and an unappraised machine says so rather than showing zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await machineDossier(page);
    // Money carries $, the condition gauge carries % in its value text.
    await expect(office.getByText(/^\$/).first()).toBeVisible();
    await expect(
      office.getByRole('progressbar', { name: /^Condition / }).first(),
    ).toHaveAttribute('aria-valuetext', /^\d+% of 100/);
    test.fail(
      true,
      'gap: there is no "not appraised yet" label with an Appraise action - a machine without a condition simply omits the gauge, so absence is not distinguished from zero',
    );
    await expect(office.getByText(/not appraised yet/i)).toBeVisible();
  });

  test('The repair dialog shows cost, condition gain, book and resale gain and cash after before the player confirms.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'repair-machine');
    await action.getByRole('button', { name: 'Review' }).click();
    // The review restates cost and downtime only.
    await expect(action.getByText(/cost|repair/i).first()).toBeVisible();
    await expect(action.getByText(/cash after/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the repair Review lists cost and downtime only - no condition gain, no book/resale gain and no cash-after block',
    );
    await expect(action.getByText(/cash after/i)).toBeVisible();
    await expect(action.getByText(/condition gain/i)).toBeVisible();
  });

  test('The repair ends in an in-dialog receipt with "Repair another", and the net-worth line reconciles to it.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'repair-machine');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    await expect(action.getByText(/Receipt/)).toBeVisible();
    await expect(
      action.getByRole('button', { name: /repair another/i }),
    ).toHaveCount(0);
    test.fail(
      true,
      'gap: the receipt is the generic outcome with a "Do another", no "Repair another", and no net-worth line to reconcile to',
    );
    await expect(
      action.getByRole('button', { name: /repair another/i }),
    ).toBeVisible();
  });

  test('The repair flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'repair-machine');
    // The generic dialog is focusable and closes on Escape.
    await action.getByLabel(/machine/i).focus();
    await expect(action.getByLabel(/machine/i)).toBeFocused();
    test.fail(
      true,
      'gap: the repair flow is a generic form with no dedicated valuation/repair dialog to keyboard through, and there is no valuation tab',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
