/** Acceptance tests for the provider-visible consultation alias and apiary routing. */
import '../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { consultationsFor } from '../src/farmbench/engine/consultation.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import { consultationAliasToolEntries } from '../src/farmbench/tools/registry/consultation.ts';
import {
  exportToolSchemas,
  findTool,
} from '../src/farmbench/tools/registry.ts';

// @lat: [[unit-root#Top-level tests#consultation-alias]]
const SEED = 'consultation-alias';
const BRIEF =
  'A detailed agronomic brief naming the field, crop stage, scouting counts and the specific treatment decision requested for this season.';

async function base(): Promise<FarmState> {
  return buildStartingState(await loadCatalogBundle());
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): { code: string; state: FarmState; data: unknown } {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED }) as {
    code: string;
    state: FarmState;
    data: unknown;
  };
}

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

describe('provider-visible consultation alias', () => {
  test('exportToolSchemas enumerates request_consultation', () => {
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'request_consultation',
    );
    if (schema === undefined) throw new Error('missing alias schema');
    const schemaText = JSON.stringify(schema.inputSchema);
    for (const key of ['specialistId', 'topic', 'brief']) {
      expect(schemaText).toContain(key);
    }
  });

  test('alias survives findTool and routes to the canonical handler', async () => {
    const alias = findTool('request_consultation');
    expect(alias).toBeDefined();
    const booked = invoke('request_consultation', await base(), {
      action: 'request',
      specialistId: 'agronomist',
      topic: 'crop',
      brief: BRIEF,
    });
    expect(booked.code).toBe('OK');
    expect(consultationsFor(booked.state)).toHaveLength(1);
  });

  test('alias entry delegates to request without duplicating the dispatcher', async () => {
    const tool = consultationAliasToolEntries.find(
      (entry) => entry.tool.name === 'request_consultation',
    )?.tool;
    if (tool === undefined) throw new Error('missing alias entry');
    const withHerd: FarmState = {
      ...(await base()),
      livestock: [
        { id: 'H-DAIRY', speciesId: 'dairy_cow', head: 20, valueCents: 100_000 },
      ],
    };
    const booked = tool.invoke(withHerd, {
      specialistId: 'nutritionist',
      topic: 'nutrition',
      brief: BRIEF,
    });
    expect(booked.code).toBe('OK');
    expect(consultationsFor(booked.state)[0]?.specialistId).toBe(
      'nutritionist',
    );
  });
});

describe('apiary action routing', () => {
  test('manage_bees description advertises cancel_contract', () => {
    expect(findTool('manage_bees')?.description).toContain('cancel_contract');
  });

  test('cancel_contract routes to the apiary contract handler', async () => {
    const result = invoke('manage_bees', await base(), {
      action: 'cancel_contract',
      contractId: 'missing-contract',
    });
    expect(result.code).toBe('NOT_FOUND');
    expect(dataOf(result)['reason']).toBe(
      'pollination contract is unavailable',
    );
  });
});
