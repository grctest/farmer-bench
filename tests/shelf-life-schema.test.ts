/** Shelf-life bonus is reachable from the provider-facing process_value_added_batch schema. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../src/farmbench/engine/facade.ts';
import type {
  FarmState,
  HerdState,
} from '../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
  type ToolSession,
} from '../src/farmbench/runner/dispatcher.ts';
import { validateToolArgs } from '../src/farmbench/runner/tool-validation.ts';
import {
  fallbackArgKeysFor,
  TOOL_ARG_KEYS_BY_NAME,
  toolArgSchema,
} from '../src/farmbench/tools/input-schema-fallbacks.ts';
import {
  exportToolSchemas,
  findTool,
} from '../src/farmbench/tools/registry.ts';

// @lat: [[unit-root#Top-level tests#shelf-life-schema]]
const TOOL = 'process_value_added_batch';
const BONUS_DAYS = 7;
const CHEESE_SHELF_LIFE_DAYS = 60;

function dairyHerd(): HerdState {
  return {
    id: 'H-D01',
    speciesId: 'dairy_cow',
    head: 10,
    valueCents: 2_000_000,
    feedReserveKg: 1_000,
    feedReserveValueCents: 30_000,
    waterReserveL: 1_000,
    healthPct: 100,
    productUnits: 220,
    manureKg: 0,
    lactationDay: 150,
    scc: 150,
    mastitis: 0,
    milkingsPerDay: 2,
    housing: 'confined',
  };
}

function withDairy(state: FarmState): FarmState {
  return {
    ...state,
    machinery: {
      ...state.machinery,
      machines: [
        ...state.machinery.machines,
        {
          machineId: 'M-PARLOR',
          equipmentId: 'milking_parlor',
          condition: 100,
          engineHours: null,
          resaleValueCents: 0,
          parlorStalls: 24,
        },
      ],
    },
    livestock: [
      ...state.livestock.filter((herd) => herd.speciesId !== 'dairy_cow'),
      dairyHerd(),
    ],
  };
}

async function stagedSession(seed: string): Promise<ToolSession> {
  const session = createSession(await createRun({ seed }));
  session.run = { ...session.run, state: withDairy(session.run.state) };
  return session;
}

async function processedBatch(
  seed: string,
  packaged: boolean | undefined,
): Promise<{
  shelfLifeDays: number;
  packagingState: { packaged: boolean; costCents: number } | undefined;
}> {
  const session = await stagedSession(seed);
  const built = await invokeTool(session, 'build_processing_line', {
    kind: 'cheese',
  });
  expect(built.code).toBe('OK');
  const lineId = (built.data as { id: string }).id;
  const collected = await invokeTool(session, 'manage_livestock', {
    action: 'collect',
    herdId: 'H-D01',
    product: 'milk',
    unit: 'kg',
  });
  expect(collected.code).toBe('OK');
  const lotId = (collected.data as { lotId: string }).lotId;
  const args: Record<string, unknown> = { lineId, lotId };
  if (packaged !== undefined) args['packaged'] = packaged;
  const processed = await invokeTool(session, TOOL, args);
  expect(processed.code).toBe('OK');
  const batch = session.run.state.extendedSystems?.valueAdded?.batches.find(
    (entry) => entry.sourceLotId === lotId,
  );
  expect(batch).toBeDefined();
  return {
    shelfLifeDays: batch?.shelfLifeDays ?? 0,
    packagingState: batch?.packagingState,
  };
}

describe('shelf-life bonus schema admission', () => {
  test('the per-tool and fallback key surfaces admit only the boolean flag', () => {
    expect(TOOL_ARG_KEYS_BY_NAME[TOOL]).toContain('packaged');
    expect(fallbackArgKeysFor(TOOL)).toContain('packaged');
    expect(toolArgSchema('packaged')).toEqual({ type: 'boolean' });
  });

  test('the exported closed schema admits packaged and rejects unknown keys', () => {
    const schema = exportToolSchemas().find((entry) => entry.name === TOOL);
    expect(schema).toBeDefined();
    expect(schema?.inputSchema['additionalProperties']).toBe(false);
    const properties = (schema?.inputSchema['properties'] ?? {}) as Record<
      string,
      unknown
    >;
    expect(properties['packaged']).toEqual({ type: 'boolean' });
    expect(Object.hasOwn(properties, 'shelfLifeDays')).toBe(false);

    const tool = findTool(TOOL);
    expect(tool).toBeDefined();
    if (tool === undefined) return;
    expect(validateToolArgs(tool, { packaged: true }).ok).toBe(true);
    expect(validateToolArgs(tool, { packaged: false }).ok).toBe(true);
    expect(validateToolArgs(tool, { packaged: 'yes' }).ok).toBe(false);
    expect(validateToolArgs(tool, { notAnArgument: true }).ok).toBe(false);
  });

  test('the provider flag reaches the engine seven-day shelf-life bonus', async () => {
    const plain = await processedBatch('shelf-life-plain', undefined);
    const packed = await processedBatch('shelf-life-packed', true);
    expect(plain.shelfLifeDays).toBe(CHEESE_SHELF_LIFE_DAYS);
    expect(packed.shelfLifeDays).toBe(CHEESE_SHELF_LIFE_DAYS + BONUS_DAYS);
    expect(plain.packagingState).toBeUndefined();
    expect(packed.packagingState?.packaged).toBe(true);
  });
});
