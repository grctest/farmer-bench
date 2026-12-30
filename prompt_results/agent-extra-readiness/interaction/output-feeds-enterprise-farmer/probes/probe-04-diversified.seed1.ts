/**
 * Fixed-seed (seed=1) probe 04: diversified sinks. Field-to-energy consumes the
 * field once without minting a phantom inventory lot and settles metered energy
 * once per site-year. Biogas settlement mints a digestate lot once, and
 * apply_digestate decrements a real balance exactly once per call until the lot
 * is gone, then refuses further application. Digestate is not sellable.
 *
 * Run: bun prompt_results/agent-extra-readiness/interaction/output-feeds-enterprise-farmer/probes/probe-04-diversified.seed1.ts
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { clockAtTick } from '../../../../../src/farmbench/engine/clock.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();

// ---------- 4a: field-to-energy ----------
const baseRun = await createRun({ seed, catalog });
const energySession = createSession({ ...baseRun, state: structuredClone(baseRun.state) });
const invBefore = energySession.run.state.inventory.length;
const energyBefore = await invokeTool(energySession, 'convert_field_to_energy', {
  technology: 'solar',
  fieldId: 'F-001',
  acres: 1,
});
const convert = await invokeTool(energySession, 'convert_field_to_energy', {
  technology: 'solar',
  fieldId: 'F-001',
  acres: 1,
});
const energyState = energySession.run.state as any;
const fieldAfter = energyState.fields.find((field: any) => field.id === 'F-001');
const energyReconvert = await invokeTool(energySession, 'convert_field_to_energy', {
  technology: 'solar',
  fieldId: 'F-001',
  acres: 1,
});
const energyStatus = await invokeTool(energySession, 'get_enterprise_status', {});
const settleEarly = await invokeTool(energySession, 'settle_energy_contracts', {});

// Fixture: move the clock to the published settlement day (365) without replaying 364 days.
const atSettlementDay = structuredClone(energySession.run.state) as any;
atSettlementDay.clock = clockAtTick((365 - 1) * 4);
const settlementSession = createSession({ ...energySession.run, state: atSettlementDay });
const settleLate = await invokeTool(settlementSession, 'settle_energy_contracts', {});
const energyAfterSettle = settlementSession.run.state as any;
const settlementCount = energyAfterSettle.ledger.postings.length;
const settleAgain = await invokeTool(settlementSession, 'settle_energy_contracts', {});
const settlementCountAfter = (settlementSession.run.state as any).ledger.postings.length;

// ---------- 4b: digester + digestate ----------
const digestRun = await createRun({ seed, catalog });
const digestSession = createSession({ ...digestRun, state: structuredClone(digestRun.state) });
const buy = await invokeTool(digestSession, 'buy_livestock', { speciesId: 'layer', head: 40 });
const buildDigester = await invokeTool(digestSession, 'build_digester', {});
const biogas = await invokeTool(digestSession, 'settle_biogas_revenue', {});
const digestateAfterSettle = (digestSession.run.state as any).inventory.find(
  (lot: any) => lot.productId === 'digestate',
);
const biogasAgain = await invokeTool(digestSession, 'settle_biogas_revenue', {});

const digestateSellDirect = await invokeTool(digestSession, 'sell_direct', {
  channel: 'direct_csa',
  crop: 'digestate',
  quantity: 10,
});
const digestateSellProduct = await invokeTool(digestSession, 'sell_product', {
  product: 'digestate',
  quantity: 10,
});

const soilBefore = structuredClone(
  (digestSession.run.state as any).fields.find((field: any) => field.id === 'F-001').soil,
);
const firstApply = await invokeTool(digestSession, 'apply_digestate', { fieldId: 'F-001' });
const digestateAfterFirst = (digestSession.run.state as any).inventory.find(
  (lot: any) => lot.productId === 'digestate',
);
const soilAfterFirst = structuredClone(
  (digestSession.run.state as any).fields.find((field: any) => field.id === 'F-001').soil,
);
const sameDayAgain = await invokeTool(digestSession, 'apply_digestate', { fieldId: 'F-001' });

// Consume the rest of the lot one application per simulated day.
const applications: number[] = [];
let lastQuantity = digestateAfterFirst?.quantity ?? 0;
for (let day = 2; day <= 60 && lastQuantity > 0; day += 1) {
  const stepped = structuredClone(digestSession.run.state) as any;
  stepped.clock = clockAtTick((day - 1) * 4);
  digestSession.run.state = stepped;
  const result = await invokeTool(digestSession, 'apply_digestate', { fieldId: 'F-001' });
  const remaining = (digestSession.run.state as any).inventory.find(
    (lot: any) => lot.productId === 'digestate',
  );
  applications.push(result.code === 'OK' ? (result.data as any).digestateKg : -1);
  lastQuantity = remaining?.quantity ?? 0;
}
const afterDepletedState = structuredClone(digestSession.run.state) as any;
afterDepletedState.clock = clockAtTick(25 * 4);
digestSession.run.state = afterDepletedState;
const afterDepleted = await invokeTool(digestSession, 'apply_digestate', { fieldId: 'F-001' });
const digestateLeft = (digestSession.run.state as any).inventory.filter(
  (lot: any) => lot.productId === 'digestate',
);
const soilAfterAll = (digestSession.run.state as any).fields.find(
  (field: any) => field.id === 'F-001',
).soil;

const report = {
  seed,
  probe: 'diversified-sinks',
  fieldToEnergy: {
    firstConvert: { code: energyBefore.code, data: energyBefore.data },
    fieldsAfter: {
      energyUse: fieldAfter?.energyUse ?? null,
      cropStand: fieldAfter?.cropStand ?? null,
    },
    inventoryCountBefore: invBefore,
    inventoryCountAfter: energyState.inventory.length,
    phantomInventoryLots: energyState.inventory.length - invBefore,
    siteCount: energyState.extendedSystems?.diversified?.energySites?.length ?? 0,
    structuresAdded: energyState.structures.filter((structure: any) => structure.id.startsWith('ENERGY')).length,
    reconvert: { code: energyReconvert.code, data: energyReconvert.data },
    enterpriseStatus: {
      code: energyStatus.code,
      siteStatus: (energyStatus.data as any)?.energySiteStatus?.map((site: any) => ({
        id: site.id,
        fieldId: site.fieldId,
        technology: site.technology,
        lastSettledYearIndex: site.lastSettledYearIndex,
        settlementDueDay: site.settlementDueDay,
      })),
    },
    settleBeforeDueDay: { code: settleEarly.code, data: settleEarly.data },
    settlementAtDay365: {
      code: settleLate.code,
      data: settleLate.data,
      siteLastSettledYearIndex:
        (energyAfterSettle.extendedSystems?.diversified?.energySites ?? [])[0]?.lastSettledYearIndex ?? null,
      ledgerPostingsAdded: settlementCount - energyState.ledger.postings.length,
    },
    settleAgain: {
      code: settleAgain.code,
      data: settleAgain.data,
      ledgerPostingsAdded: settlementCountAfter - settlementCount,
    },
  },
  biogasDigestate: {
    buyLivestock: { code: buy.code, headAfter: (digestSession.run.state as any).livestock[0]?.head },
    buildDigester: { code: buildDigester.code, data: buildDigester.data },
    settleBiogas: {
      code: biogas.code,
      data: biogas.data,
      digestateLot: digestateAfterSettle,
    },
    settleBiogasAgain: { code: biogasAgain.code, data: biogasAgain.data },
    digestateSaleAttempts: {
      sellDirect: { code: digestateSellDirect.code, data: digestateSellDirect.data },
      sellProduct: { code: digestateSellProduct.code, data: digestateSellProduct.data },
    },
    applyDigestate: {
      first: { code: firstApply.code, data: firstApply.data },
      lotAfterFirst: {
        quantity: digestateAfterFirst?.quantity ?? null,
        valueCents: digestateAfterFirst?.valueCents ?? null,
      },
      soilNitrogenBefore: soilBefore?.nitrogenKgHa ?? soilBefore?.nitrateKgHa ?? null,
      soilNitrogenAfter: soilAfterFirst?.nitrogenKgHa ?? soilAfterFirst?.nitrateKgHa ?? null,
      sameDayAgain: { code: sameDayAgain.code, data: sameDayAgain.data },
      applicationsUntilDepleted: applications,
      applicationCount: applications.length,
      digestateLotsRemaining: digestateLeft.map((lot: any) => ({ id: lot.id, quantity: lot.quantity })),
      afterDepleted: { code: afterDepleted.code, data: afterDepleted.data },
      soilAfterAllApplications:
        soilAfterAll?.nitrogenKgHa ?? soilAfterAll?.nitrateKgHa ?? null,
    },
  },
};

const outPath = join(dirname(fileURLToPath(import.meta.url)), 'probe-04-diversified.seed1.json');
writeFileSync(outPath, `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify(report, null, 2));
