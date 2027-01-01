/** Registry contract parity: advertised schema, dispatch validation, and views agree. */
import { describe, expect, test } from 'bun:test';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { PRICE_ARGS_USED_BY_TOOL } from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import {
  exportToolSchemas,
  findTool,
  listTools,
  providerVisibleTools,
  resolveToolName,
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

  test('schema surface and registry agree on names and resolution', () => {
    const registryNames = new Set(listTools().map((tool) => tool.name));
    const schemas = exportToolSchemas();
    const schemaNames = new Set<string>();
    for (const schema of schemas) {
      expect(schemaNames.has(schema.name), schema.name).toBe(false);
      schemaNames.add(schema.name);
      const resolved = findTool(schema.name);
      expect(resolved, schema.name).toBeDefined();
      expect(registryNames.has(resolveToolName(schema.name))).toBe(true);
    }
    for (const name of registryNames) {
      expect(schemaNames.has(name), name).toBe(true);
    }
    expect(schemaNames).toEqual(
      new Set(providerVisibleTools().map((tool) => tool.name)),
    );
  });

  test('importing the registry before the root barrel does not throw', () => {
    const probe = Bun.spawnSync(
      [
        process.execPath,
        '-e',
        "import './src/farmbench/tools/registry.ts'; const root = await import('./src/farmbench/index.ts'); if (Object.keys(root).length === 0) process.exit(2);",
      ],
      {
        cwd: new URL('../../../', import.meta.url).pathname,
        stdout: 'pipe',
        stderr: 'pipe',
      },
    );
    expect(probe.stderr.toString()).not.toContain('ReferenceError');
    expect(probe.exitCode).toBe(0);
  }, 60_000);
});
