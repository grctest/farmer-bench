/** Catalog slice regressions: drought-deliverable source volume, untracked evidence status, supplier bulk tiers, elevator crop scope, machine validation export, variety order readout. */
import { describe, expect, test } from 'bun:test';
import {
  loadEquipmentCatalog,
  validateMachine,
} from '../../../src/farmbench/catalog/equipment.ts';
import {
  evidenceStatusFor,
  evidenceStatusReport,
} from '../../../src/farmbench/catalog/evidence-status.ts';
import { loadMarketCatalog } from '../../../src/farmbench/catalog/markets.ts';
import {
  loadProductCatalog,
  parseProductCatalog,
} from '../../../src/farmbench/catalog/products.ts';
import { SOURCE_REGISTER } from '../../../src/farmbench/catalog/source-register.ts';
import { varietyOrderAvailability } from '../../../src/farmbench/catalog/varieties.ts';
import {
  loadWaterCatalog,
  selectWaterSource,
} from '../../../src/farmbench/catalog/water.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-21]]
describe('water source selection uses the drought-deliverable annual volume', () => {
  test('under drought the surface right is dropped when its cut volume is short', async () => {
    const catalog = await loadWaterCatalog();
    const dry = selectWaterSource({
      catalog,
      requiredMl: 20,
      droughtSeverity: 0.4,
    });
    expect(dry?.id).toBe('domestic_well');
    const wet = selectWaterSource({
      catalog,
      requiredMl: 20,
      droughtSeverity: 0,
    });
    expect(wet?.id).toBe('river_surface_right');
  });

  test('the surface right stays selectable when the required volume fits the cut', async () => {
    const catalog = await loadWaterCatalog();
    const dry = selectWaterSource({
      catalog,
      requiredMl: 10,
      droughtSeverity: 0.4,
    });
    expect(dry?.id).toBe('river_surface_right');
  });
});

describe('evidence status distinguishes untracked constants', () => {
  test('an unknown constant reports untracked, not provisional', () => {
    expect(evidenceStatusFor('not-a-registered-constant')).toBe('untracked');
  });

  test('a low-confidence source row stays provisional', () => {
    const row = SOURCE_REGISTER.find(
      (record) =>
        record.confidence === 'low' &&
        record.evidenceKind !== 'operator-dataset',
    );
    if (row === undefined) throw new Error('no low-confidence source row');
    expect(evidenceStatusFor(row.constantId)).toBe('provisional');
  });

  test('the summary counts every status and no constant is untracked', () => {
    const report = evidenceStatusReport();
    expect(report.byStatus.untracked).toBe(0);
    const counted = Object.values(report.byStatus).reduce(
      (total, value) => total + value,
      0,
    );
    expect(counted).toBe(report.total);
  });
});

describe('supplier bulk discount tiers are published', () => {
  test('chemical dealer and fuel terminal carry ordered tiers', async () => {
    const catalog = parseProductCatalog(await loadProductCatalog());
    const chemical = catalog.supplier_policies.find(
      (supplier) => supplier.id === 'chemical_dealer',
    );
    const fuel = catalog.supplier_policies.find(
      (supplier) => supplier.id === 'fuel_terminal',
    );
    expect(chemical?.bulk_discounts).toEqual([
      { minimum_units: 10, discount_basis_points: 400 },
      { minimum_units: 25, discount_basis_points: 700 },
      { minimum_units: 50, discount_basis_points: 1000 },
    ]);
    expect(fuel?.bulk_discounts).toEqual([
      { minimum_units: 500, discount_basis_points: 200 },
      { minimum_units: 1000, discount_basis_points: 500 },
    ]);
  });

  test('a non-increasing tier is still rejected', async () => {
    const input = structuredClone(await loadProductCatalog());
    const chemical = input.supplier_policies.find(
      (supplier) => supplier.id === 'chemical_dealer',
    );
    if (chemical === undefined) {
      throw new Error('product fixture is missing the chemical dealer');
    }
    chemical.bulk_discounts[1] = {
      minimum_units: 10,
      discount_basis_points: 700,
    };
    expect(() => parseProductCatalog(input)).toThrow(
      /Bulk discount tiers must increase/,
    );
  });
});

describe('elevator channel crop scope', () => {
  test('pumpkin is not advertised by the bushel-only elevator', async () => {
    const catalog = await loadMarketCatalog();
    const elevator = catalog.channels.find(
      (channel) => channel.id === 'spot_elevator',
    );
    expect(elevator?.crop_ids).not.toContain('pumpkin');
    const weightOutlets = catalog.channels.filter((channel) =>
      channel.crop_ids.includes('pumpkin'),
    );
    expect(weightOutlets.length).toBeGreaterThan(0);
  });
});

describe('validateMachine is exported for citation', () => {
  test('the shipped machines pass and a bad machine is rejected', async () => {
    const catalog = await loadEquipmentCatalog();
    for (const [index, machine] of catalog.machines.entries()) {
      validateMachine(index, machine);
    }
    const tractor = catalog.machines.find(
      (machine) => machine.kind === 'tractor' && machine.power_hp !== null,
    );
    if (tractor === undefined) throw new Error('no powered tractor in catalog');
    expect(() => validateMachine(0, { ...tractor, power_hp: 0 })).toThrow(
      /power_hp must be positive/,
    );
  });
});

describe('variety order availability no longer advertises an unhonored lead time', () => {
  test('early orders keep the discount without a lead-time field', () => {
    const early = varietyOrderAvailability({
      varietyId: 'corn_early_95rm',
      orderDay: 30,
    });
    expect(early.discountPct).toBeGreaterThan(0);
    expect('leadDays' in early).toBe(false);
  });

  test('late orders have no early discount', () => {
    const late = varietyOrderAvailability({
      varietyId: 'corn_early_95rm',
      orderDay: 200,
    });
    expect(late.discountPct).toBe(0);
  });
});
