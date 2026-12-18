# Probe evidence

Fixed-seed dispatcher probes used by this audit. They are **not** part of the test suite: each script creates the canonical opening with `createRun({ seed: '1' })`, opens a `createSession`, and calls the public tool surface through `invokeTool`. Run them from the repository root with `bun <script>`. The full 365-day season and `bun test` were deliberately not run (operator compute restriction). Environment: bun 1.4.5 (the repository pins 1.3.14); the engine calls used here are deterministic and produced no warnings.

## P1 - Live loop (build, settle, apply, retire)

```ts
import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { computeNav } from '/workspace/farmer-bench/src/farmbench/engine/scoring.ts';
import { createSession, invokeTool } from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';

const loaded = await createRun({ seed: '1' });
const session = createSession(loaded);
const cash = () => session.run.state.finance.cashCents;
const nav = () => computeNav(session.run.state);
const head = () => session.run.state.livestock.reduce((t, h) => t + h.head, 0);
async function call(name: string, args: Record<string, unknown> = {}) {
  const result = await invokeTool(session, name, args);
  console.log(JSON.stringify({ tool: name, args, ok: result.ok, code: result.code,
    cashCents: cash(), navCents: nav(), head: head(), data: result.data }).slice(0, 1400));
  return result;
}
await call('build_digester');
await call('buy_livestock', { speciesId: 'layer', head: 40 });
await call('build_digester');
await call('settle_biogas_revenue');
await call('settle_biogas_revenue');
await call('apply_digestate', { fieldId: session.run.state.fields[0]?.id });
await call('retire_enterprise', { target: 'digester' });
```

Captured output (NAV abbreviated to `total`):

```
{"openingCash":10000000,"openingNav":22511000,"head":60}
{"tool":"build_digester","ok":false,"code":"SCALE_NOT_MET","head":60,
 "data":{"requiredHead":100,"currentHead":60,"navDeltaCents":0,"enablingTool":"buy_livestock"}}
{"tool":"buy_livestock","args":{"speciesId":"layer","head":40},"ok":true,"code":"OK",
 "cashCents":9985604,"head":100,"data":{"costCents":14000,"totalCostCents":14396,...}}
{"tool":"build_digester","ok":true,"code":"OK","cashCents":7985604,"head":100,
 "data":{"digesterId":"DIGESTER-0-1","capitalCents":2000000,"annualRevenueCents":1000000,
         "navDeltaCents":0,"decommissionLiabilityCents":200000}}
{"tool":"settle_biogas_revenue","ok":true,"code":"OK","cashCents":8982604,
 "data":{"flatRevenue":true,"annualRevenueCents":1000000,"feedstockHead":100,
 "digestateKg":1000,"digestateValueCents":2000,"digestateCostCents":1000,
 "digestateProductionCostCents":2000,"revenueCents":1000000,
 "flatCashCents":1000000,"digestateCoproductCents":2000,"coproductInventoryCents":2000}}
{"tool":"settle_biogas_revenue","ok":false,"code":"ALREADY_SETTLED"}
{"tool":"apply_digestate","args":{"fieldId":"F-001"},"ok":true,"code":"OK",
 "data":{"fieldId":"F-001","digestateLotId":"DIGESTATE-DIGESTER-0-1-0","digestateKg":40,
         "consumedValueCents":80,"nitrogenKgHa":3,"lastDigestateDay":1,"lastDigestateYearIndex":0}}
{"tool":"retire_enterprise","args":{"target":"digester"},"ok":true,"code":"OK",
 "data":{"target":"digester","retired":1,"realizedProceedsCents":1200000,
         "releasedDecommissionLiabilityCents":200000,"decommissionCashPaidCents":200000,
         "unpaidDecommissionCents":0}}
```

Key NAV points: opening 22,511,000; after build 21,511,000; after settle 22,510,000; after digestate 22,512,952; after retire 22,512,952. Soil N 95 -> 98, nitrate 55 -> 58, ammonium 40 -> 40.

## P2 - Zero herd still settles, digestate strands after retirement

Same session setup; buy 40 layers, build, retire livestock, settle, retire digester, apply.

```
{"tool":"retire_enterprise","args":{"target":"livestock"},"ok":true,"code":"OK","head":0}
{"tool":"settle_biogas_revenue","ok":true,"code":"OK","cashCents":8985601,"head":0,
 "digestateLots":[{"id":"DIGESTATE-DIGESTER-0-1-0","quantity":1,"value":2}],
 "data":{"flatRevenue":true,"annualRevenueCents":1000000,"feedstockHead":0,
         "digestateKg":1,"digestateValueCents":2,"digestateCostCents":1,
         "revenueCents":1000000,"flatCashCents":1000000,...}}
{"tool":"retire_enterprise","args":{"target":"digester"},"ok":true,"code":"OK",
 "digestateLots":[{"id":"DIGESTATE-DIGESTER-0-1-0","quantity":1,"value":2}]}
{"tool":"apply_digestate","ok":false,"code":"PRECONDITION_FAILED",
 "digestateLots":[{"id":"DIGESTATE-DIGESTER-0-1-0","quantity":1,"value":2}],
 "data":{"enablingTool":"build_digester"}}
```

## P3 - Power gate

```ts
await invokeTool(session, 'report_grid_outage', { days: 3 });
await invokeTool(session, 'build_digester'); // herd already raised to 100
```

```
{"tool":"report_grid_outage","ok":true,"data":{"days":3,"powerAvailable":false,"outageDaysRemaining":3}}
{"tool":"build_digester","ok":false,"code":"PRECONDITION_FAILED",
 "data":{"reason":"power_unavailable","enablingTool":"buy_automation",
         "secondaryEnablingTool":"refuel_generator"}}
```

## P4 - Observation orientation

`buildObservation(state, { seed: '1' })` after buying 40 layers and building:

```
{"hasSales":false,"salesKeys":[],"hasEnergyExport":false,"energyExport":null,
 "diversified":{"events":0,"energySites":0,"digesters":1},"power":null}
```

After `report_grid_outage` (fresh session):

```
{"outage":{"days":3,"powerAvailable":false,"outageDaysRemaining":3},
 "power":{"gridUp":false,"cause":"unspecified","outageDaysRemaining":3,
          "generatorFuelL":0,"generatorKw":0,"autoTransfer":false,
          "installedAutomationLoadKw":0,"generatorReserveHours":0,
          "pausedAutomation":[],"pausedAutomationAssetIds":[]},
 "diversified":null}
```

## P5 - Sales-slice budget

```ts
const raw = buildSalesObservationSlices(state, false); // unbounded
const bounded = buildSalesObservationSlices(state);    // default budget
```

```
{"rawLength":6675,
 "perKey":{"saleableLots":2976,"buyerStanding":1279,"assetSales":857,
          "elevator":1214,"buyerTerms":275},
 "rawKeys":["assetSales","buyerStanding","buyerTerms","elevator","saleableLots"],
 "hasEnergyExportRaw":false,
 "boundedUndefined":true,"boundedKeys":[]}
```

`SALES_SLICE_CHAR_BUDGET` is 900 (`observe-views-slices.ts:48`).

## P6 - Published argument surface

Schema/dispatch probe over `findTool` + `validateToolArgs` (no state):

```
{"name":"build_digester","registered":true,"phase":"M/A/E",
 "providerSchemaKeys":["action","collateralValueCents","collateral_value_cents","guardianHerdId",
 "guardian_herd_id","herd_id","offFarmHours","structure_id","unitStructure","verb","dry_run"]}
{"name":"settle_biogas_revenue","registered":true,"phase":"M/A/E",
 "providerSchemaKeys":["action","benchmarkRevenueCentsPerAcre","contract_id","dueYearIndex",
 "fromDay","verb","year","yearIndex","dry_run"]}
{"name":"apply_digestate","registered":true,"phase":"M/A/E",
 "providerSchemaKeys":["action","field_id","nitrogenForm","nitrogenTiming","residueViolation",
 "soilMoistureMm","soilNSupplyLbAc","soilTempC","verb","dry_run"]}
{"name":"settle_biogas_revenue","args":{"benchmarkRevenueCentsPerAcre":999999},"ok":true,"unsupportedArgs":[]}
{"name":"settle_biogas_revenue","args":{"dueYearIndex":5,"yearIndex":5},"ok":true,"unsupportedArgs":[]}
{"name":"build_digester","args":{"herd_id":"H-001","structure_id":"ST-1"},"ok":true,"unsupportedArgs":[]}
{"name":"apply_digestate","args":{"fieldId":"F-001","soilNSupplyLbAc":500},"ok":true,"unsupportedArgs":[]}
```

Price echo through the live dispatcher:

```
{"tool":"settle_biogas_revenue","args":{"priceCents":777},"ok":true,
 "data":{...,"revenueCents":1000000,"flatCashCents":1000000,
         "digestateCoproductCents":2000,"ignoredArgs":["priceCents"]}}
```

## P7 - Constants

```
{"digesterNavDeltaCents":0,"DIGESTER_CAPITAL_CENTS":2000000,
 "DIGESTER_ANNUAL_REVENUE_CENTS":1000000,"DIVERSIFIED_RESALE_SHARE":0.6,
 "DIGESTATE_KG_PER_HEAD_PER_SEASON":10,"DIGESTATE_VALUE_CENTS_PER_KG":2,
 "DIGESTATE_HANDLING_COST_CENTS_PER_KG":1}
```
