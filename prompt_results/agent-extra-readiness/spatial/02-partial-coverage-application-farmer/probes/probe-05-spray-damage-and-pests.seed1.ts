/**
 * Fixed-seed probe 5 — local spray damage and pest spillover.
 * Pure kernel checks + live spillover producer on seed-1 zone truth.
 * Run: bun <this file>
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import {
  applySprayToZones,
  sprayDamageForDeposit,
  spreadPestZoneToZone,
  SPRAY_DAMAGE_CAP,
  INTER_ZONE_SPILLOVER_CAP,
} from '../../../../../src/farmbench/engine/spatial-nutrients-spray-health.ts';
import { applySpilloverProducer } from '../../../../../src/farmbench/engine/crop-zone-commit.ts';
import { sprayDepositCell } from '../../../../../src/farmbench/engine/spatial/kernels.ts';

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1', catalog });
const field = run.state.fields[0];
const baseSoil = (field.zoneSoils as any)?.['Z-01'] ?? field.soil;

const out: any = {
  seed: '1',
  constants: {
    zoneSprayDamageCap: SPRAY_DAMAGE_CAP,
    interZoneSpilloverCap: INTER_ZONE_SPILLOVER_CAP,
  },
  damageCurve: [1, 1.5, 2, 3, 5].map((mult) => ({
    multipleOfLabel: mult,
    depositDamage: sprayDamageForDeposit({
      depositLPerAcre: mult * 4,
      labelMaxRateLPerAcre: 4,
    }),
  })),
  kernelCap: sprayDepositCell({
    rateVsLabel: 5,
    nozzleCoverage: 1,
    driftRetention: 1,
  }),
};

const zones: any[] = [
  {
    id: 'Z-01',
    acres: 20,
    soil: { ...baseSoil },
    weedSeedbank: 0.2,
  },
  {
    id: 'Z-02',
    acres: 20,
    soil: { ...baseSoil },
    weedSeedbank: 0.2,
  },
];

const spray = applySprayToZones(zones, {
  fieldId: 'F-001',
  workOrderId: 'WO-S1',
  productId: 'herbicide-broadleaf',
  rateLPerAcre: 5, // 2x max (2.5 L/ac)
  targetZoneIds: ['Z-01'],
  yearIndex: 0,
  day: 130,
  cropId: 'corn',
  workedFraction: 1,
});
out.zoneSpray = {
  z1Damage: spray.zones[0]?.sprayDamage,
  z2Damage: spray.zones[1]?.sprayDamage,
  z1Seedbank: spray.zones[0]?.weedSeedbank,
  z2Seedbank: spray.zones[1]?.weedSeedbank,
  logDeposit: spray.log[0]?.depositLPerAcre,
};

out.pestKernel = {
  noDraw: spreadPestZoneToZone({
    fromPressure: 0.8,
    toPressure: 0.1,
    seededDraw01: 0.99,
  }),
  hit: spreadPestZoneToZone({
    fromPressure: 0.8,
    toPressure: 0.1,
    seededDraw01: 0.05,
  }),
  cappedFromVeryHigh: spreadPestZoneToZone({
    fromPressure: 1,
    toPressure: 0,
    seededDraw01: 0.01,
    sharedEquipment: true,
  }),
};

const withPest = {
  ...run.state,
  fields: run.state.fields.map((f: any) =>
    f.id !== 'F-001'
      ? f
      : {
          ...f,
          zones: (f.zones ?? []).map((z: any) =>
            z.id === 'Z-01'
              ? { ...z, pestLevel: 0.9, diseaseLevel: 0.6 }
              : { ...z, pestLevel: 0.05, diseaseLevel: 0.05 },
          ),
        },
  ),
};
const spilled = applySpilloverProducer(
  withPest,
  'F-001',
  { yearIndex: 0, day: 130, phase: 'morning', ticks: 520 } as any,
  '1',
);
out.spillover = (spilled.fields[0].zones ?? []).map((z: any) => ({
  id: z.id,
  pest: z.pestLevel,
  disease: z.diseaseLevel,
}));
const spilledSeedless = applySpilloverProducer(
  withPest,
  'F-001',
  { yearIndex: 0, day: 130, phase: 'morning', ticks: 520 } as any,
);
out.spilloverSeedless = (spilledSeedless.fields[0].zones ?? []).map((z: any) => ({
  id: z.id,
  pest: z.pestLevel,
  disease: z.diseaseLevel,
}));

console.log(JSON.stringify(out, null, 2));
