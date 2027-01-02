/** Regression contracts for the observability-fidelity audit findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { canonicalHash } from '../../../src/farmbench/core/canonical.ts';
import { createRun, snapshot } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { resolveRunConfig } from '../../../src/farmbench/engine/run-config.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import {
  applyAgentObservability,
  applyObservability,
  OBSERVABILITY_LEVELS,
} from '../../../src/farmbench/runner/observability.ts';
import {
  applyRunProvenanceToState,
  mergeRunProvenance,
  runProvenanceFromState,
} from '../../../src/farmbench/runner/run-provenance.ts';
import {
  runAdvancedSystemsExploitChecks,
  runObservabilityNeutralityProbe,
} from '../../../src/farmbench/validity/exploits.ts';

const catalog = await loadCatalogBundle();

const hashOf = (value: unknown): string =>
  canonicalHash(JSON.parse(JSON.stringify(value ?? null)));

function mentionsAny(value: unknown, needles: readonly string[]): string[] {
  const text = JSON.stringify(value ?? null);
  return needles.filter((needle) => text.includes(needle));
}

interface ObservationRead {
  readonly fields: readonly {
    readonly soilWaterMm: number;
    readonly soilTemperatureC: number;
  }[];
  readonly herds: readonly { readonly healthPct: number }[];
}

interface FieldStatusRead {
  readonly fields: readonly {
    readonly soilWaterMm?: number;
    readonly soilTempC: number;
  }[];
}

interface HerdStatusRead {
  readonly herds: readonly { readonly healthPct: number }[];
}

describe('observability fidelity contracts', () => {
  test('noisy read tools agree with get_observation and keep absolute metrics in band', async () => {
    const run = await createRun({ seed: '1' });
    const noisy = createSession(run, undefined, undefined, {
      observability: 'noisy',
    });
    const observation = (await invokeTool(noisy, 'get_observation', {}))
      .data as ObservationRead;
    const fieldStatus = (
      await invokeTool(noisy, 'get_field_status', {
        field_id: 'F-001',
      })
    ).data as FieldStatusRead;
    const herdStatus = (await invokeTool(noisy, 'get_herd_status', {}))
      .data as HerdStatusRead;
    expect(fieldStatus.fields[0]?.soilWaterMm).toBeUndefined();
    expect(fieldStatus.fields[0]?.soilTempC).toBe(
      observation.fields[0]?.soilTemperatureC,
    );
    expect(herdStatus.herds[0]?.healthPct).toBe(
      observation.herds[0]?.healthPct,
    );
  });

  test('noisy metrics use published bands and clamp health to 0..100', () => {
    const fieldPayload = {
      fields: [{ id: 'F-001', soilTemperatureC: 20, soilWaterMm: 140 }],
    };
    const herdPayload = { herds: [{ id: 'H-001', healthPct: 100 }] };
    let minHealth = Infinity;
    let maxHealth = -Infinity;
    let minTemp = Infinity;
    let maxTemp = -Infinity;
    for (let index = 0; index < 300; index += 1) {
      const seed = `band-${index}`;
      const herd = applyAgentObservability(herdPayload, {
        level: 'noisy',
        seed,
      }) as HerdStatusRead;
      const field = applyAgentObservability(fieldPayload, {
        level: 'noisy',
        seed,
      }) as unknown as {
        readonly fields: readonly { readonly soilTemperatureC: number }[];
      };
      const health = herd.herds[0]?.healthPct ?? 0;
      const temp = field.fields[0]?.soilTemperatureC ?? 0;
      minHealth = Math.min(minHealth, health);
      maxHealth = Math.max(maxHealth, health);
      minTemp = Math.min(minTemp, temp);
      maxTemp = Math.max(maxTemp, temp);
    }
    expect(minHealth).toBeGreaterThanOrEqual(97);
    expect(maxHealth).toBeLessThanOrEqual(100);
    expect(minTemp).toBeGreaterThanOrEqual(19);
    expect(maxTemp).toBeLessThanOrEqual(21);
  });

  test('missing omits dependent views and alerts for omitted records', async () => {
    const run = await createRun({ seed: 'probe-seed-3' });
    const raw = buildObservation(run.state, { seed: run.seed });
    const view = applyObservability(raw, {
      level: 'missing',
      seed: 'probe-seed-3',
    });
    expect(view.fields).toHaveLength(0);
    expect(view.herds).toHaveLength(0);
    expect(mentionsAny(view, ['F-001', 'H-001'])).toEqual([]);
    expect(
      view.alerts.filter((alert) => JSON.stringify(alert).includes('H-001')),
    ).toEqual([]);
  });

  test('read-tool payloads carry no fidelity metadata and canonical state is invariant', async () => {
    const run = await createRun({ seed: '1' });
    let bootHash: string | undefined;
    for (const level of OBSERVABILITY_LEVELS) {
      const session = createSession(run, undefined, undefined, {
        observability: level,
      });
      const sessionHash = snapshot(session.run).stateHash;
      bootHash ??= sessionHash;
      expect(sessionHash).toBe(bootHash);
      for (const call of [
        { name: 'get_observation', args: {} },
        { name: 'get_field_status', args: { field_id: 'F-001' } },
        { name: 'get_herd_status', args: {} },
        { name: 'get_finance', args: {} },
      ]) {
        const result = (await invokeTool(session, call.name, call.args))
          .data as Record<string, unknown>;
        expect(result.observability, `${call.name}:${level}`).toBeUndefined();
      }
      expect(snapshot(session.run).stateHash).toBe(sessionHash);
    }
  });

  test('identical writes mutate the same canonical state at every level', async () => {
    const run = await createRun({ seed: '1' });
    let afterMutation: string | undefined;
    for (const level of OBSERVABILITY_LEVELS) {
      const session = createSession(run, undefined, undefined, {
        observability: level,
      });
      const result = await invokeTool(session, 'order_input', {
        product: 'seed-corn_early',
        quantity: 100,
      });
      expect(result.ok).toBe(true);
      expect(
        (result.data as Record<string, unknown>).observability,
      ).toBeUndefined();
      const hash = snapshot(session.run).stateHash;
      afterMutation ??= hash;
      expect(hash).toBe(afterMutation);
    }
  });

  test('observability neutrality check derives its verdict from a real probe', () => {
    const probe = runObservabilityNeutralityProbe();
    expect(probe).toEqual({
      hiddenStateVisible: false,
      stateChangedByObservation: false,
    });
    const checks = runAdvancedSystemsExploitChecks();
    const result = checks.results.find(
      (entry) => entry.botId === 'observability-state-neutrality',
    );
    expect(result?.marginHeld).toBe(true);
    expect(
      runAdvancedSystemsExploitChecks({
        observability: {
          hiddenStateVisible: true,
          stateChangedByObservation: false,
        },
      }).violations,
    ).toEqual(['observability-state-neutrality']);
  });

  test('fidelity survives JSON persistence for all four levels and keeps the state hash', async () => {
    const run = await createRun({ seed: '1' });
    const baseHash = canonicalHash(run.state);
    for (const level of OBSERVABILITY_LEVELS) {
      const stamped = applyRunProvenanceToState(
        { ...run.state } as typeof run.state,
        mergeRunProvenance(undefined, { observabilityLevel: level }),
      );
      expect(canonicalHash(stamped)).toBe(baseHash);
      const reloaded = JSON.parse(JSON.stringify(stamped));
      expect(runProvenanceFromState(reloaded).observabilityLevel).toBe(level);
      const session = createSession(
        { ...run, state: reloaded },
        undefined,
        undefined,
        {},
      );
      expect(session.observability).toBe(level);
    }
  });

  test('published fidelity knobs change the transform and missing is a valid level', () => {
    const config = resolveRunConfig(catalog, { observability: 'missing' });
    expect(config.observability).toBe('missing');
    expect(config.missingRecordPct).toBe(20);

    const observation = {
      yearIndex: 0,
      day: 1,
      phase: 'morning',
      tick: 0,
      date: { yearIndex: 0, runDay: 1 },
      fields: [
        {
          id: 'F-001',
          soilWaterMm: 140,
          soilTemperatureC: 20,
          gddAccrued: 120,
        },
      ],
      herds: [],
      workOrders: [],
      notices: [],
      alerts: [],
      deadlines: [],
      readiness: { herdCare: [] },
      activity: { transcript: [], postings: [], events: [] },
      noticeCount: 0,
    } as never;
    const defaultNoisy = applyObservability(observation, {
      level: 'noisy',
      seed: 'knobs',
    });
    const louderNoisy = applyObservability(observation, {
      level: 'noisy',
      seed: 'knobs',
      knobs: { noisePct: 24 },
    });
    expect(louderNoisy.fields[0]?.soilWaterMm).not.toBe(
      defaultNoisy.fields[0]?.soilWaterMm,
    );
    const wiped = applyObservability(observation, {
      level: 'missing',
      seed: 'knobs',
      knobs: { missingRecordPct: 100 },
    });
    expect(wiped.fields).toHaveLength(0);
    expect(hashOf(observation)).toBe(hashOf(observation));
  });

  test('delayed read tools keep scheduled and future-dated records', async () => {
    const run = await createRun({ seed: '1' });
    const full = createSession(run, undefined, undefined, {
      observability: 'full',
    });
    const delayed = createSession(run, undefined, undefined, {
      observability: 'delayed',
    });
    const chainAudit = (
      (await invokeTool(full, 'get_chain_audit', {})).data as {
        rows?: readonly unknown[];
      }
    ).rows;
    const delayedChainAudit = (
      (await invokeTool(delayed, 'get_chain_audit', {})).data as {
        rows?: readonly unknown[];
      }
    ).rows;
    expect(chainAudit?.length).toBeGreaterThan(0);
    expect(delayedChainAudit?.length).toBe(chainAudit?.length);

    const slots = (
      (await invokeTool(full, 'get_elevator_slots', {})).data as {
        slots?: readonly unknown[];
      }
    ).slots;
    const delayedSlots = (
      (await invokeTool(delayed, 'get_elevator_slots', {})).data as {
        slots?: readonly unknown[];
      }
    ).slots;
    expect(slots?.length).toBeGreaterThan(0);
    expect(delayedSlots?.length).toBe(slots?.length);

    const lease = (await invokeTool(full, 'get_lease_status', {})).data;
    const delayedLease = (await invokeTool(delayed, 'get_lease_status', {}))
      .data;
    expect(hashOf(delayedLease)).toBe(hashOf(lease));
  });

  test('missing omission note counts every omitted array', async () => {
    const run = await createRun({ seed: '1' });
    const raw = buildObservation(run.state, { seed: run.seed });
    const view = applyObservability(raw, {
      level: 'missing',
      seed: run.seed,
    });
    const omitted =
      raw.fields.length -
      view.fields.length +
      (raw.herds.length - view.herds.length) +
      (raw.workOrders.length - view.workOrders.length) +
      (raw.notices.length - view.notices.length) +
      (raw.alerts.length - view.alerts.length) +
      (raw.deadlines.length - view.deadlines.length);
    expect(omitted).toBeGreaterThan(0);
    expect(view.observability?.notes[0]).toContain(
      `${omitted} record(s) are missing`,
    );
  });

  test('missing does not thin static reference catalogues', async () => {
    const run = await createRun({ seed: '1' });
    const full = createSession(run, undefined, undefined, {
      observability: 'full',
    });
    const missing = createSession(run, undefined, undefined, {
      observability: 'missing',
    });
    const fullCatalogue = (
      (await invokeTool(full, 'get_info_network', {})).data as {
        catalogue?: {
          sensors?: readonly unknown[];
          events?: readonly unknown[];
        };
      }
    ).catalogue;
    const missingCatalogue = (
      (await invokeTool(missing, 'get_info_network', {})).data as {
        catalogue?: {
          sensors?: readonly unknown[];
          events?: readonly unknown[];
        };
      }
    ).catalogue;
    expect(fullCatalogue?.sensors?.length).toBeGreaterThan(0);
    expect(missingCatalogue?.sensors?.length).toBe(
      fullCatalogue?.sensors?.length,
    );
    expect(missingCatalogue?.events?.length).toBe(
      fullCatalogue?.events?.length,
    );
  });

  test('noisy get_fields soil water band matches the observation draw', async () => {
    const run = await createRun({ seed: '1' });
    const noisy = createSession(run, undefined, undefined, {
      observability: 'noisy',
    });
    const observation = (await invokeTool(noisy, 'get_observation', {}))
      .data as {
      fields: readonly {
        id: string;
        soilWaterMm?: number;
        soilWaterBandMm?: {
          minMm: number;
          maxMm: number;
          errorMm: number;
          noiseMultiplier: number;
        } | null;
        soilTemperatureC: number;
      }[];
    };
    const fields = (await invokeTool(noisy, 'get_fields', {})).data as {
      items: readonly {
        id: string;
        soil: {
          waterMm?: number;
          waterBandMm: {
            minMm: number;
            maxMm: number;
            errorMm: number;
            noiseMultiplier: number;
          };
          temperatureC: number;
        };
      }[];
    };
    const field = fields.items[0];
    const observed = observation.fields.find((entry) => entry.id === field?.id);
    expect(observed).toBeDefined();
    // The exact hidden moisture is never published; both reads carry the same
    // sensor-informed band so a probe is what narrows an irrigation decision.
    expect(observed?.soilWaterMm).toBeUndefined();
    expect(field?.soil.waterMm).toBeUndefined();
    expect(field?.soil.waterBandMm).toEqual({
      minMm: observed?.soilWaterBandMm?.minMm,
      maxMm: observed?.soilWaterBandMm?.maxMm,
      errorMm: observed?.soilWaterBandMm?.errorMm,
      noiseMultiplier: observed?.soilWaterBandMm?.noiseMultiplier,
    });
    expect(field?.soil.temperatureC).toBe(observed?.soilTemperatureC);
  });

  test('get_observation rejects an invalid mode instead of serving full', async () => {
    const run = await createRun({ seed: '1' });
    for (const level of OBSERVABILITY_LEVELS) {
      const session = createSession(run, undefined, undefined, {
        observability: level,
      });
      const result = await invokeTool(session, 'get_observation', {
        mode: 'bogus',
      });
      expect(result.ok).toBe(false);
      expect(result.code).toBe('VALIDATION_ERROR');
    }
  });
});
