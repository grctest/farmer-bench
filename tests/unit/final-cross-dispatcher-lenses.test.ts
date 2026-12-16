/** Acceptance tests for final cross-wave reflection gating and counterfactual lenses. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  availableTools,
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import {
  lensCounterfactualSpec,
  V6_PERSONA_LENS_IDS,
  V6_PERSONA_LENSES,
} from '../../src/farmbench/runner/lifecycle-drivers-environmental.ts';
import { runLensCounterfactual } from '../../src/farmbench/runner/scenario-library.ts';
import { isReadOnlyTool } from '../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit#Unit test suite#final-cross-dispatcher-lenses]]
const NEW_LENS_IDS = [
  'v6-paid-weather-service-farmer',
  'v6-veterinarian-farmer',
  'v6-weed-seedbank-care-farmer',
  'v6-herbicide-carryover-care-farmer',
  'v6-spray-resistance-care-farmer',
] as const;

describe('final-cross reflection gating', () => {
  test('only tools the registry marks read-only enter reflection', async () => {
    const session = createSession(
      await createRun({ seed: 'final-cross-reflection' }),
    );
    await invokeTool(session, 'end_phase');
    await invokeTool(session, 'end_phase');
    await invokeTool(session, 'end_phase', { reflect: true });
    expect(session.reflectionPhase).toBe(true);
    const names = availableTools(session);
    expect(names).toContain('get_memory');
    expect(names).toContain('get_observation');
    // A paid `get_*` mutation declares readOnly:false and must stay out.
    expect(names).not.toContain('get_advice');
    expect(
      isReadOnlyTool({ name: 'get_advice', readOnly: false } as never),
    ).toBe(false);
  }, 120_000);
});

describe('final-cross counterfactual lenses', () => {
  test('persona lenses are registered with priced seams', () => {
    for (const id of NEW_LENS_IDS) {
      const spec = lensCounterfactualSpec(id);
      expect(spec.id, id).toBe(id);
      expect(spec.proxy, id).toBe(true);
      expect(spec.seam.length, id).toBeGreaterThan(0);
      expect(V6_PERSONA_LENS_IDS).toContain(id);
      expect(V6_PERSONA_LENSES.some((lens) => lens.id === id)).toBe(true);
    }
  });

  test('paid-weather, veterinarian and weed-care lenses produce priced deltas', async () => {
    for (const id of NEW_LENS_IDS) {
      const result = await runLensCounterfactual(id, '3', 1);
      expect(result.deltaCents, id).toBeGreaterThan(0);
      expect(result.pass, id).toBe(true);
      expect(result.carefulHash === result.controlHash, id).toBe(false);
    }
  }, 120_000);
});
