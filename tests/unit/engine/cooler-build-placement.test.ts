/** FC3-BUILD-NO-PLACEMENT: the cooler build honours the field infrastructure gate. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  FLOWER_COOLER_BUILD_SPEC,
  flowerCoolerStructureTemplate,
} from '../../../src/farmbench/engine/infrastructure-assets.ts';
import { structuresToolEntries } from '../../../src/farmbench/tools/registry/structures.ts';

// @lat: [[unit-engine#Engine unit tests#storage tool wiring: dryer caps, bin entry, and lot moves]]
const catalog = await loadCatalogBundle();

describe('cooler build placement', () => {
  test('a blocked field is refused and a clear field carries the field id', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const entry = structuresToolEntries.find(
      (candidate) => candidate.tool.name === 'build_structure',
    );
    if (entry === undefined) throw new Error('missing build_structure');
    const blocked: FarmState = {
      ...base,
      extendedSystems: {
        ...(base.extendedSystems ?? {}),
        infrastructure: {
          assets: [
            ...(base.extendedSystems?.infrastructure?.assets ?? []),
            {
              id: 'CULVERT-FAIL',
              kind: 'culvert',
              fieldId: field.id,
              failed: true,
              conditionPct: 0,
            } as never,
          ],
        },
      },
    };
    const refused = entry.tool.invoke(
      blocked,
      { structureKind: 'flower_cooler', fieldId: field.id },
      { catalog },
    );
    expect(refused.code.startsWith('FIELD_BLOCKED_BY_')).toBe(true);
    expect(refused.state).toBe(blocked);
    const built = entry.tool.invoke(
      base,
      { structureKind: 'flower_cooler', fieldId: field.id },
      { catalog },
    );
    expect(built.code).toBe('OK');
    const asset = built.state.extendedSystems?.infrastructure?.assets?.find(
      (candidate) => candidate.kind === 'flower_cooler',
    );
    expect(asset?.fieldId).toBe(field.id);
    // The builder and the published template cannot drift on the fixed spec.
    const builtStructure = built.state.structures.find(
      (candidate) => candidate.id === FLOWER_COOLER_BUILD_SPEC.id,
    );
    const template = flowerCoolerStructureTemplate();
    expect(builtStructure).toMatchObject({
      id: template.id,
      name: template.name,
      capacity: template.capacity,
      capacityUnit: template.capacityUnit,
      condition: template.condition,
      bunchCapacity: template.bunchCapacity,
      holdingTempC: template.holdingTempC,
      holdingRhPct: template.holdingRhPct,
      infrastructureAssetId: template.infrastructureAssetId,
    });
  });
});
