/** Acceptance tests for the cross-cutting Medium/Low schema and observation fixes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { noticeEnablingTool } from '../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#midfixes-cross-schema]]
const catalog = await loadCatalogBundle();

const schemas = new Map(
  exportToolSchemas().map((entry) => [entry.name, entry] as const),
);

function schemaFor(name: string): Record<string, unknown> {
  const schema = schemas.get(name);
  expect(schema).toBeDefined();
  return schema?.inputSchema ?? {};
}

function anyOfPaths(value: unknown): string[] {
  const paths: string[] = [];
  const walk = (node: unknown) => {
    if (node === null || typeof node !== 'object') return;
    const record = node as Record<string, unknown>;
    if (Array.isArray(record['required'])) {
      paths.push((record['required'] as string[]).join('|'));
    }
    for (const child of Object.values(record)) walk(child);
  };
  walk(value);
  return paths;
}

describe('cross-cutting required-argument alternatives', () => {
  test('perform_species_chore requires a chore id at the schema boundary', () => {
    const paths = anyOfPaths(schemaFor('perform_species_chore'));
    expect(paths).toContain('choreId');
    expect(paths).toContain('chore');
    expect(findTool('perform_species_chore')?.inputSchemaGenerated).toBe(true);
  });

  test('manage_predation requires a control only for install, not for status', async () => {
    const clauses = (schemaFor('manage_predation')['allOf'] ??
      []) as readonly Record<string, unknown>[];
    expect(clauses.some((clause) => 'if' in clause && 'then' in clause)).toBe(
      true,
    );
    const run = await createRun({ seed: 'midfix-predation-required' });
    const session = createSession(run);
    const status = await invokeTool(session, 'manage_predation', {
      action: 'status',
    });
    expect(status.code).toBe('OK');
    const missing = await invokeTool(session, 'manage_predation', {
      action: 'install',
      herdId: 'HERD-1',
    });
    expect(missing.code).toBe('VALIDATION_ERROR');
  });

  test('manage_consultation request requires specialist, topic and brief', async () => {
    const run = await createRun({ seed: 'midfix-consult-required' });
    const session = createSession(run);
    const missing = await invokeTool(session, 'manage_consultation', {
      action: 'request',
    });
    expect(missing.code).toBe('VALIDATION_ERROR');
    const status = await invokeTool(session, 'manage_consultation', {
      action: 'status',
    });
    expect(status.code).not.toBe('VALIDATION_ERROR');
  });
});

describe('cross-cutting information observation terms', () => {
  test('advice reads publish the catalog lag, cost and precision', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        infoNetwork: {
          ...base.extendedSystems?.infoNetwork,
          adviceReads: [
            {
              id: 'read-1',
              sourceId: 'extension_bulletin',
              topic: 'price',
              value: 500,
              errorBand: 25,
              observedAt: { yearIndex: 1, day: 1 },
              expiresAt: { yearIndex: 1, day: 10 },
            },
          ],
          pendingAdviceRequests: [
            {
              id: 'pending-1',
              sourceId: 'extension_bulletin',
              topic: 'price',
              requestedAt: { yearIndex: 1, day: 1 },
              dueAt: { yearIndex: 1, day: 4 },
              expiresYearIndex: 1,
              expiresDay: 14,
              costCents: 0,
              ownerHours: 0.25,
              noise: 0,
              fidelity: 1,
              signalRef: 'signal-1',
            },
          ],
        },
      } as unknown as FarmState['extendedSystems'],
    } as FarmState;
    const info = buildObservation(state, { seed: 'midfix' }).info;
    const read = info?.adviceReads.find((item) => item.id === 'read-1');
    expect(read?.lagDays).toBe(3);
    expect(read?.costCents).toBe(0);
    expect(read?.ownerHours).toBe(0.25);
    expect(read?.accuracy).toBe(0.78);
    expect(read?.bias).toBe(0.02);
    expect(info?.pendingAdvice[0]?.signalRef).toBe('signal-1');
    expect(info?.pendingAdvice[0]?.dueAt.day).toBe(4);
  });
});

describe('cross-cutting automation observation alerts', () => {
  function withAutomation(): FarmState {
    const base = buildStartingState(catalog);
    return {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        automationAssets: {
          assets: [
            {
              id: 'feeder-1',
              kind: 'auto_feeder',
              conditionPct: 5,
              enabled: true,
            },
          ],
          rules: [],
        },
        power: {
          gridUp: true,
          outageDaysRemaining: 0,
          generatorKw: 10,
          generatorFuelL: 1,
        },
      } as unknown as FarmState['extendedSystems'],
    } as FarmState;
  }

  test('service-due assets appear in observation with their enabling tool', () => {
    const observation = buildObservation(withAutomation(), { seed: 'midfix' });
    const alert = observation.alerts.find((item) =>
      item.id.startsWith('automation:condition:service:'),
    );
    expect(alert?.enablingTool).toBe('service_automation');
    expect(noticeEnablingTool('AUTOMATION_SERVICE_DUE')).toBe(
      'service_automation',
    );
    expect(noticeEnablingTool('AUTOMATION_ASSET_WORN_OUT')).toBe(
      'service_automation',
    );
  });

  test('a thin generator reserve is published with refuel_generator', () => {
    const observation = buildObservation(withAutomation(), { seed: 'midfix' });
    const alert = observation.alerts.find((item) =>
      item.id.startsWith('power:low_reserve:'),
    );
    expect(alert?.enablingTool).toBe('refuel_generator');
  });

  test('no automation seam produces no phantom asset alert', () => {
    const observation = buildObservation(buildStartingState(catalog), {
      seed: 'midfix',
    });
    expect(
      observation.alerts.some((item) =>
        item.id.startsWith('automation:condition:'),
      ),
    ).toBe(false);
  });
});
