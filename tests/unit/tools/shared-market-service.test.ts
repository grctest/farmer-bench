import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { PUBLISHED_CONTRACTOR_SERVICES } from '../../../src/farmbench/tools/registry/advanced-systems.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const state = buildStartingState(catalog);
const tool = findTool('get_shared_market');
if (tool === undefined) throw new Error('get_shared_market missing');

function market(args: Record<string, unknown>): Record<string, unknown> {
  const result = tool?.invoke(state, args, {
    catalog,
    seed: 'shared-market-service',
  });
  if (result === undefined)
    throw new Error('get_shared_market returned no result');
  return result.data as Record<string, unknown>;
}

// @lat: [[unit-tools#Tool unit tests#get_shared_market service argument]]
describe('get_shared_market service argument', () => {
  test('provider schema declares the service alias with the published enum', () => {
    const properties = (tool?.inputSchema?.['properties'] ?? {}) as Record<
      string,
      { readonly enum?: readonly string[] }
    >;
    expect(properties['service']?.enum).toEqual(PUBLISHED_CONTRACTOR_SERVICES);
  });

  test('boundary accepts every handler spelling and refuses an unknown service', () => {
    for (const key of ['service', 'contractorService', 'contractor_service']) {
      expect(validateToolArgs(tool, { [key]: 'tiling' }).ok, key).toBe(true);
    }
    expect(validateToolArgs(tool, { service: 'baling' }).ok).toBe(false);
    expect(validateToolArgs(tool, {}).ok).toBe(true);
  });

  test('the selected service drives the detailed contractor block', () => {
    const defaultBlock = market({})['contractor'] as {
      readonly service: string;
    };
    expect(defaultBlock.service).toBe('drill');
    for (const service of PUBLISHED_CONTRACTOR_SERVICES) {
      const block = market({ service })['contractor'] as {
        readonly service: string;
        readonly weeks: readonly { readonly service: string }[];
      };
      expect(block.service, service).toBe(service);
      expect(block.weeks.every((week) => week.service === service)).toBe(true);
    }
    const aliased = market({ contractorService: 'spraying' })['contractor'] as {
      readonly service: string;
    };
    expect(aliased.service).toBe('spraying');
  });
});
