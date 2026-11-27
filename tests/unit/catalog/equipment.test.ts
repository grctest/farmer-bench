/** Equipment catalog. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  EQUIPMENT_OPERATIONS,
  loadEquipmentCatalog,
  parseEquipmentCatalog,
} from '../../../src/farmbench/catalog/equipment.ts';

const catalogInput = await loadEquipmentCatalog();

// @lat: [[unit-catalog#Catalog unit tests#equipment catalog]]
describe('equipment catalog', () => {
  test('loads the machine catalog and canonical starting fleet', () => {
    const catalog = parseEquipmentCatalog(catalogInput);
    expect(catalog.machines).toHaveLength(36);
    expect(catalog.starting_fleet).toHaveLength(10);

    const machineIds = new Set(catalog.machines.map((machine) => machine.id));
    for (const starting of catalog.starting_fleet) {
      expect(machineIds.has(starting.machine_id)).toBe(true);
    }

    const flowerCutter = catalog.machines.find(
      (machine) => machine.id === 'flower_cutter',
    );
    expect(flowerCutter?.capabilities).toContain('cut_flowers');
    expect(flowerCutter?.crop_scope).toEqual([
      'cut_flowers',
      'sunflower_flowers',
    ]);

    const capabilities = new Set(
      catalog.machines.flatMap((machine) => machine.capabilities),
    );
    for (const operation of EQUIPMENT_OPERATIONS) {
      expect(capabilities.has(operation)).toBe(true);
    }
  });

  test('rejects duplicate machine IDs and unknown starting machines', () => {
    const duplicate = structuredClone(catalogInput);
    const first = duplicate.machines[0];
    const second = duplicate.machines[1];
    if (first === undefined || second === undefined) {
      throw new Error('Equipment fixture has too few machines');
    }
    second.id = first.id;
    expect(() => parseEquipmentCatalog(duplicate)).toThrow(
      /Duplicate machine ID/,
    );

    const unknownStarting = structuredClone(catalogInput);
    const starting = unknownStarting.starting_fleet[0];
    if (starting === undefined) {
      throw new Error('Equipment fixture has no starting fleet');
    }
    starting.machine_id = 'missing_machine';
    expect(() => parseEquipmentCatalog(unknownStarting)).toThrow(
      /references unknown machine "missing_machine"/,
    );
  });

  test('rejects orphan implements with no compatible tractor', () => {
    const orphan = structuredClone(catalogInput);
    const plow = orphan.machines.find(
      (machine) => machine.id === 'chisel_plow_12ft',
    );
    if (plow === undefined) {
      throw new Error('Equipment fixture is missing the chisel plow');
    }
    plow.required_power_hp = 1000;
    expect(() => parseEquipmentCatalog(orphan)).toThrow(
      /no tractor is powerful enough/,
    );
  });

  test('rejects a missing operation chain', () => {
    const noIrrigation = structuredClone(catalogInput);
    noIrrigation.machines = noIrrigation.machines.filter(
      (machine) => !machine.capabilities.includes('irrigate_run'),
    );
    expect(() => parseEquipmentCatalog(noIrrigation)).toThrow(
      /no machine chain for operations: irrigate_run/,
    );
  });

  test('rejects headers that are not combine-mounted', () => {
    const badHeader = structuredClone(catalogInput);
    const header = badHeader.machines.find(
      (machine) => machine.id === 'grain_header_20ft',
    );
    if (header === undefined) {
      throw new Error('Equipment fixture is missing the grain header');
    }
    header.mount = 'tractor';
    expect(() => parseEquipmentCatalog(badHeader)).toThrow(
      /mount must be "combine" for a header/,
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(EQUIPMENT_OPERATIONS).not.toBeAny();
expectTypeOf(loadEquipmentCatalog).not.toBeAny();
expectTypeOf(parseEquipmentCatalog).not.toBeAny();
