/** Registry contract parity: advertised schema, dispatch validation, and views agree. */
import { describe, expect, test } from 'bun:test';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { PRICE_ARGS_USED_BY_TOOL } from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import {
  exportToolSchemas,
  findTool,
  toolViews,
} from '../../../src/farmbench/tools/registry.ts';

// @lat: [[tool-domains#Tool domains#Dry run]]
// @lat: [[tools#Agent tools#Tool registry]]
// @lat: [[tool-domains#Tool domains#Schema fallbacks]]
describe('registry contract parity', () => {
  test('dry_run is admitted exactly when the provider schema advertises it', () => {
    for (const schema of exportToolSchemas()) {
      const properties = schema.inputSchema['properties'] as
        | Record<string, unknown>
        | undefined;
      const advertises =
        properties !== undefined && Object.hasOwn(properties, 'dry_run');
      const tool = findTool(schema.name);
      expect(tool, schema.name).toBeDefined();
      if (tool === undefined) continue;
      const verdict = validateToolArgs(tool, { dry_run: true });
      const dryRunIssue = verdict.ok
        ? undefined
        : verdict.issues.find((issue) => issue.path === '/dry_run');
      if (advertises) {
        expect(dryRunIssue, schema.name).toBeUndefined();
      } else {
        expect(dryRunIssue, schema.name).toBeDefined();
      }
    }
  }, 120_000);

  test('dry_run stays refused outside dry-run domains', () => {
    const tool = findTool('get_observation');
    expect(tool).toBeDefined();
    if (tool === undefined) return;
    const verdict = validateToolArgs(tool, { dry_run: true });
    expect(verdict.ok).toBe(false);
    if (!verdict.ok) {
      expect(verdict.issues.map((issue) => issue.path)).toContain('/dry_run');
    }
  });

  test('an explicit readOnly false wins over the get_ prefix', () => {
    const views = new Map(toolViews().map((view) => [view.name, view]));
    expect(views.get('get_advice')?.readOnly).toBe(false);
    expect(views.get('get_observation')?.readOnly).toBe(true);
  });

  test('settle_crop_share no longer claims caller price keys', () => {
    expect(PRICE_ARGS_USED_BY_TOOL['settle_crop_share']).toBeUndefined();
  });
});
