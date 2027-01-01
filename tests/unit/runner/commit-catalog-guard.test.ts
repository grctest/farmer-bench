/** WP-Q09 - the per-call commit path and the zone writer run the catalog guard.
 *
 * A handler can return state that passes the invariant hub yet still aliases a
 * catalog object (by identity or shallow copy). The dispatcher now checks the
 * catalog-reference ban beside the invariant check before committing, and
 * `applyFieldZones` runs the same boundary as `endPhase`. The fingerprint
 * backstop also indexes catalog rows by canonical content hash, so a cloned
 * two-key leaf is caught regardless of key count or id type.
 */
import { describe, expect, test } from 'bun:test';
import {
  applyFieldZones,
  createRun,
} from '../../../src/farmbench/engine/facade.ts';
import {
  assertNoCatalogReferences,
  detachCatalogReferences,
  sharedCatalogReferences,
} from '../../../src/farmbench/engine/state/catalog-reference.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolDefinition } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-runner#Runner unit tests#commit-catalog-guard]]
/** Temporarily swaps one registered tool's handler, restoring it afterwards. */
async function withStubHandler(
  name: string,
  invoke: ToolDefinition['invoke'],
  body: () => Promise<void>,
): Promise<void> {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  const mutable = tool as { invoke: ToolDefinition['invoke'] };
  const original = mutable.invoke;
  mutable.invoke = invoke;
  try {
    await body();
  } finally {
    mutable.invoke = original;
  }
}

describe('catalog content-hash backstop', () => {
  test('a cloned two-key catalog row is reported', () => {
    const row = { id: 'C-1', name: 'corn' };
    const bundle = { crops: [row] };
    expect(sharedCatalogReferences({ crop: { ...row } }, bundle)).toHaveLength(
      1,
    );
    expect(() =>
      assertNoCatalogReferences({ crop: { ...row } }, bundle),
    ).toThrow(/farm state embeds/);
  });

  test('a type-distinct lookalike is still not reported', () => {
    const bundle = { rows: [{ id: 'R-1', count: 1, label: 'a' }] };
    const lookalike = { id: 'R-1', count: '1', label: 'a' };
    expect(sharedCatalogReferences({ value: lookalike }, bundle)).toEqual([]);
  });

  test('a detached clone is not reported again', () => {
    const row = { id: 'C-1', name: 'corn' };
    const bundle = { crops: [row] };
    const detached = detachCatalogReferences({ crop: row }, bundle);
    expect(sharedCatalogReferences(detached, bundle)).toEqual([]);
    expect(sharedCatalogReferences({ crop: row }, bundle)).toHaveLength(1);
  });

  test('the opening run and its structural clone hold no catalog contents', async () => {
    const run = await createRun({ seed: 'commit-catalog-opening' });
    expect(sharedCatalogReferences(run.state, run.catalog)).toEqual([]);
    expect(
      sharedCatalogReferences(structuredClone(run.state), run.catalog),
    ).toEqual([]);
  });
});

describe('per-call commit catalog guard', () => {
  test('ordinary tool calls still succeed', async () => {
    const run = await createRun({ seed: 'commit-catalog-ordinary' });
    const session = createSession(run);
    const before = session.run.state;
    const read = await invokeTool(session, 'get_observation');
    expect(read.ok).toBe(true);
    expect(session.run.state).toBe(before);

    const advance = await invokeTool(session, 'end_phase');
    expect(advance.ok).toBe(true);
    expect(session.run.state).not.toBe(before);
  });

  test('a stub handler returning a catalog leaf is rejected and nothing commits', async () => {
    const run = await createRun({ seed: 'commit-catalog-stub' });
    const session = createSession(run);
    const crop = run.catalog.crops.crops[0];
    if (crop === undefined) throw new Error('catalog has no crops');
    const before = session.run.state;

    await withStubHandler(
      'get_observation',
      (state) => ({
        state: { ...state, soilSamples: crop },
        code: 'OK',
        data: {},
      }),
      async () => {
        const result = await invokeTool(session, 'get_observation');
        expect(result.ok).toBe(false);
        if (result.ok) throw new Error('expected the catalog guard to reject');
        expect(result.code).toBe('INVARIANT_VIOLATION');
        expect(
          String((result.data as Record<string, unknown>)['message']),
        ).toMatch(/farm state embeds/);
        expect(session.run.state).toBe(before);
      },
    );
  });

  test('a stub handler returning a structurally cloned state commits', async () => {
    const run = await createRun({ seed: 'commit-catalog-clone' });
    const session = createSession(run);
    const before = session.run.state;

    await withStubHandler(
      'get_observation',
      (state) => ({ state: structuredClone(state), code: 'OK', data: {} }),
      async () => {
        const result = await invokeTool(session, 'get_observation');
        expect(result.ok).toBe(true);
        expect(session.run.state).not.toBe(before);
        expect(session.run.state).toEqual(before);
      },
    );
  });
});

describe('applyFieldZones boundary', () => {
  test('a valid zone commit passes the hub and the catalog guard', async () => {
    const run = await createRun({ seed: 'commit-catalog-zones' });
    const fieldBefore = run.state.fields[0];
    const next = applyFieldZones(run, 'F-001', {
      plan: [
        { id: 'Z-01', acres: 20 },
        { id: 'Z-02', acres: 20 },
      ],
    });
    expect(next.state.fields[0]?.zones?.map((zone) => zone.id)).toEqual([
      'Z-01',
      'Z-02',
    ]);
    expect(run.state.fields[0]).toBe(fieldBefore);
    expect(next.state).not.toBe(run.state);
  });

  test('a plan that violates the hub throws instead of returning a run', async () => {
    const run = await createRun({ seed: 'commit-catalog-zones-bad' });
    expect(() =>
      applyFieldZones(run, 'F-001', {
        plan: [{ id: 'Z-01', acres: 40, yieldPotentialPct: 220 }],
      }),
    ).toThrow();
  });

  test('a zone carrying a catalog object is rejected by the guard', async () => {
    const run = await createRun({ seed: 'commit-catalog-zones-leak' });
    const crop = run.catalog.crops.crops[0];
    if (crop === undefined) throw new Error('catalog has no crops');
    expect(() =>
      applyFieldZones(run, 'F-001', {
        plan: [
          {
            id: 'Z-01',
            acres: 20,
            soilClass: crop as unknown as string,
          },
        ],
      }),
    ).toThrow(/farm state embeds/);
  });
});
