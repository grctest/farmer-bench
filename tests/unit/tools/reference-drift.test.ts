import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  listTools,
  TOOL_SCHEMA_VERSION,
} from '../../../src/farmbench/tools/registry.ts';

/**
 * Committed tool references must match the registry.
 * Fails when `bun run docs:tools` has not been re-run after registry changes.
 */
// @lat: [[unit-tools#Tool unit tests#tool reference drift]]
describe('tool reference drift', () => {
  test('committed tool manifest matches the live registry', async () => {
    const manifest: unknown = await Bun.file(
      new URL('../../../docs/reference/tools.json', import.meta.url),
    ).json();
    const parsed = manifest as {
      toolCount?: unknown;
      toolSchemaVersion?: unknown;
      files?: unknown;
      order?: unknown;
    };
    expect(parsed.toolCount).toBe(listTools().length);
    expect(parsed.toolSchemaVersion).toBe(TOOL_SCHEMA_VERSION);
    expect(Array.isArray(parsed.files)).toBe(true);
    expect(Array.isArray(parsed.order)).toBe(true);
    const order = parsed.order as readonly {
      file?: unknown;
      index?: unknown;
    }[];
    expect(order).toHaveLength(listTools().length);
  });

  test('committed per-domain tool files cover every registered tool once', async () => {
    const manifest: unknown = await Bun.file(
      new URL('../../../docs/reference/tools.json', import.meta.url),
    ).json();
    const parsed = manifest as {
      files?: string[];
      order?: { file: string; index: number }[];
    };
    const files = parsed.files ?? [];
    let total = 0;
    for (const file of files) {
      const entries: unknown = await Bun.file(
        new URL(`../../../docs/reference/${file}`, import.meta.url),
      ).json();
      expect(Array.isArray(entries)).toBe(true);
      total += (entries as readonly unknown[]).length;
    }
    expect(total).toBe(listTools().length);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(TOOL_SCHEMA_VERSION).not.toBeAny();
expectTypeOf(listTools).not.toBeAny();
