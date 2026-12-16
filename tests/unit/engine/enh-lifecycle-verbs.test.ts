/** P-04-3: every guided lifecycle verb resolves to a registered tool or an honest unavailable state. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { LIFECYCLE_VERB_GUIDE } from '../../../src/farmbench/tools/livestock/lifecycle-verbs.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-lifecycle-verbs]]
describe('guided lifecycle verbs (P-04-3)', () => {
  test('each available verb maps to a registered tool', () => {
    const available = LIFECYCLE_VERB_GUIDE.filter((entry) => entry.available);
    expect(available.length).toBeGreaterThan(0);
    for (const entry of available) {
      expect(entry.enablingTool, entry.verb).not.toBeNull();
      expect(findTool(entry.enablingTool ?? ''), entry.verb).toBeDefined();
      for (const alternate of entry.alternateTools ?? []) {
        expect(findTool(alternate), `${entry.verb}:${alternate}`).toBeDefined();
      }
    }
  });

  test('unavailable verbs carry a reason and a resolvable enabling path', () => {
    const unavailable = LIFECYCLE_VERB_GUIDE.filter(
      (entry) => !entry.available,
    );
    expect(unavailable.length).toBeGreaterThan(0);
    for (const entry of unavailable) {
      expect(entry.enablingTool, entry.verb).toBeNull();
      expect(entry.reason, entry.verb).toBeTruthy();
      expect(entry.enablingPath?.length ?? 0, entry.verb).toBeGreaterThan(0);
      for (const path of entry.enablingPath ?? []) {
        const toolName = path.split(/[ (]/)[0] ?? '';
        expect(findTool(toolName), `${entry.verb}:${path}`).toBeDefined();
      }
    }
  });

  test('pickup is a scheduled item, not a pickup work order', () => {
    const pickup = LIFECYCLE_VERB_GUIDE.find(
      (entry) => entry.verb === 'pickup',
    );
    expect(pickup?.available).toBe(true);
    expect(pickup?.workOrderExists).toBe(false);
    expect(pickup?.scheduledItemKind).toBe('processing');
  });

  test('the guide tool publishes the same verb table', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'lifecycle-verbs', catalog });
    const session = createSession(run);
    const result = await invokeTool(session, 'get_livestock_guide', {});
    expect(result.code).toBe('OK');
    const data = result.data as { lifecycleVerbs?: unknown };
    expect(data.lifecycleVerbs).toEqual(LIFECYCLE_VERB_GUIDE);
  });
});
