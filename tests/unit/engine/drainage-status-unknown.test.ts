/** TD-13: a named unknown field is refused; an uninstalled field is a real row. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { infrastructureToolEntries } from '../../../src/farmbench/tools/registry/infrastructure.ts';

// @lat: [[unit-engine#Engine unit tests#controlled drainage retention]]
const catalog = await loadCatalogBundle();

function invoke(state: FarmState, args: Record<string, unknown>) {
  const entry = infrastructureToolEntries.find(
    (candidate) => candidate.tool.name === 'get_drainage_status',
  );
  if (entry === undefined) throw new Error('missing get_drainage_status');
  return entry.tool.invoke(state, args, { catalog });
}

describe('get_drainage_status', () => {
  test('an unknown field is refused and an uninstalled field is a real row', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const unknown = invoke(state, { fieldId: 'F-NOPE' });
    // UNKNOWN_ID is canonicalised to NOT_FOUND at the envelope boundary.
    expect(unknown.code).toBe('NOT_FOUND');
    expect(unknown.data).toMatchObject({ fieldId: 'F-NOPE' });
    const known = invoke(state, { fieldId: field.id });
    expect(known.code).toBe('OK');
    const rows = (
      known.data as {
        fields: readonly {
          fieldId: string;
          tileInstalled: boolean;
          enablingTool: string;
        }[];
      }
    ).fields;
    expect(rows).toHaveLength(1);
    expect(rows[0]?.fieldId).toBe(field.id);
    expect(rows[0]?.tileInstalled).toBe(false);
    expect(rows[0]?.enablingTool).toBe('install_tile');
  });
});
