/** Deduped acceptance regressions for contractor labels and proof-of-loss evidence. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  CONTRACTOR_SERVICE_IDS,
  CONTRACTOR_SERVICE_LABELS,
} from '../../src/farmbench/engine/contractor-capacity.ts';
import { acreageReportKey } from '../../src/farmbench/engine/programs.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#midfixes-contract-capacity-programs]]
const SEED = 'midfixes-contract-capacity-programs';
const catalog = await loadCatalogBundle();

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): { code: string; state: FarmState; data: unknown } {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED }) as {
    code: string;
    state: FarmState;
    data: unknown;
  };
}

describe('midfixes: contractor service discovery labels', () => {
  test('every published service has a stable display label', () => {
    for (const service of CONTRACTOR_SERVICE_IDS) {
      expect(CONTRACTOR_SERVICE_LABELS[service]).toBeString();
      expect(CONTRACTOR_SERVICE_LABELS[service].length).toBeGreaterThan(0);
    }
    expect(CONTRACTOR_SERVICE_LABELS.tiling).toBe('Tile drainage installation');
  });
});

describe('midfixes: crop proof-of-loss needs recorded evidence', () => {
  test('a caller cannot self-attest a crop proof through the document tool', () => {
    const state = buildStartingState(catalog);
    const result = invoke('close_program_documents', state, {
      requiredDocuments: ['proof_of_loss:corn'],
      documents: ['proof_of_loss:corn'],
    });
    expect(result.code).toBe('NO_LOSS_RECORD');
    expect(result.state).toBe(state);
  });

  test('a recorded field event and filed acreage allow the crop proof', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      events: [
        {
          id: 'EV-FLOOD',
          eventId: 'flood',
          name: 'Flood',
          day: base.clock.day,
          yearIndex: base.clock.yearIndex,
          phase: base.clock.phase,
          startTick: base.clock.ticks,
          expiresAtTick: base.clock.ticks + 40,
          severity: 'high',
          affectedSystems: ['fields'],
        },
      ],
      programsState: {
        applications: [
          ...(base.programsState?.applications ?? []),
          acreageReportKey({
            yearIndex: base.clock.yearIndex,
            crop: 'corn',
            filedAcres: 40,
          }),
        ],
        funds: base.programsState?.funds ?? {},
      },
    };
    const accepted = invoke('close_program_documents', state, {
      requiredDocuments: ['proof_of_loss:corn'],
      documents: ['proof_of_loss:corn'],
    });
    expect(accepted.code).toBe('OK');
  });
});
