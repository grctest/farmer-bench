// @lat: [[unit-engine#Engine unit tests#husbandry pen cleaning]]
/** The pen-cleaning alert advertises a manage_livestock action that must dispatch. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  PEN_CLEANING_INTERVAL_DAYS,
  penCleaningDueDays,
  recordCareTask,
} from '../../src/farmbench/engine/care.ts';
import {
  parseToolReference,
  registeredToolNames,
  validateToolReference,
} from '../../src/farmbench/engine/enabling-tool-integrity.ts';
import { ROUTINE_PROCEDURES } from '../../src/farmbench/engine/routine-husbandry.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { speciesChoreAlerts } from '../../src/farmbench/engine/species-husbandry.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { MANAGE_LIVESTOCK_ACTIONS } from '../../src/farmbench/tools/livestock/registry-livestock.ts';
import { buyLivestock } from '../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import { TOOL_REGISTRY } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'husbandry-pen-cleaning';

function invoke(name: string, state: FarmState, args: Record<string, unknown>) {
  const tool = TOOL_REGISTRY.find((candidate) => candidate.name === name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

describe('pen cleaning advertised action', () => {
  test('the alert action is dispatched and stamps the bedding clock', () => {
    const bought = buyLivestock(
      buildStartingState(catalog),
      { speciesId: 'feedlot', head: 10 },
      { catalog, seed: SEED },
    );
    expect(bought.code).toBe('OK');
    const herdId = (bought.data as Record<string, unknown>)['herdId'];
    if (typeof herdId !== 'string') throw new Error('no bought herd id');
    const stamped = recordCareTask(
      bought.state,
      herdId,
      'clean',
      bought.state.clock,
    );
    const later: FarmState = {
      ...stamped,
      clock: {
        ...stamped.clock,
        day: stamped.clock.day + PEN_CLEANING_INTERVAL_DAYS + 1,
      },
    };
    const alert = speciesChoreAlerts(later).find(
      (entry) => entry.id === `species:${herdId}:pen_cleaning`,
    );
    expect(alert).toBeDefined();
    const reference = alert?.enablingTool ?? '';
    expect(
      validateToolReference(reference, registeredToolNames(TOOL_REGISTRY)).ok,
    ).toBe(true);
    const parsed = parseToolReference(reference);
    expect(parsed.tool).toBe('manage_livestock');
    expect(parsed.action).toBe('pen_cleaning');
    expect(
      (MANAGE_LIVESTOCK_ACTIONS as readonly string[]).includes(
        parsed.action ?? '',
      ),
    ).toBe(true);

    const herd = later.livestock.find((entry) => entry.id === herdId);
    if (herd === undefined) throw new Error('herd vanished');
    const priceCents = ROUTINE_PROCEDURES.pen_cleaning.costCents * herd.head;
    const cleaned = invoke('manage_livestock', later, {
      herdId,
      action: parsed.action,
    });
    expect(cleaned.code).toBe('OK');
    expect(cleaned.state.finance.cashCents).toBe(
      later.finance.cashCents - priceCents,
    );
    const cleanedHerd = cleaned.state.livestock.find(
      (entry) => entry.id === herdId,
    );
    if (cleanedHerd === undefined) throw new Error('herd vanished');
    expect(cleanedHerd.care?.lastBeddingDay).toBe(later.clock.day);
    expect(
      cleanedHerd.care?.recentTasks.some(
        (task) => task.task === 'pen_cleaning',
      ),
    ).toBe(true);
    expect(penCleaningDueDays(cleanedHerd, cleaned.state.clock)).toBeNull();

    const repeat = invoke('manage_livestock', cleaned.state, {
      herdId,
      action: parsed.action,
    });
    expect(repeat.code).toBe('PRECONDITION_FAILED');
    expect(repeat.state.finance.cashCents).toBe(
      cleaned.state.finance.cashCents,
    );
  });
});
