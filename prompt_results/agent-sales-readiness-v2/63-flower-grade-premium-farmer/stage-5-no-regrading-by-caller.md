# Stage 5 - No regrading by caller

- Status: **works** on `sell_direct` (silent-ignore policy violation on `settle_florist_demand`, F63-08).
- Fixed seed: `--seed 1` (probe draws no RNG).
- Observed ledger delta: forged `grade: 'florist_a'` + `premiumCents: 99999` on a `florist_c` lot settles exactly like the honest call: `price 254`, `revenue 2,540`, **cash +1,940c**, inventory -10 - with `ignoredArgs: ["grade","premiumCents"]` returned to the caller.
- Source symbols inspected: `market-channels.ts#sell_direct` ignored-arg set (924-932), state grade reader `directSaleEffectiveGrade` (169-200), `markets.ts#IGNORED_SALE_PRICE_ARGS` (221-236), `flower-quality.ts#persistedFlowerSaleGrade` (235-250), `diversification.ts#settle_florist_demand` entry (598-639, ignored list 619-625), `flower-enterprise.ts#settleFloristDemand` (470-671), `input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS` (752-762).

## Probe command

```sh
cd /workspace/farmer-bench && bun -e "$(cat <<'PROBE'
import { loadCatalogBundle } from './src/farmbench/catalog/loader.ts';
import { buildStartingState } from './src/farmbench/engine/scenario.ts';
import { buildFlowerCoolerStructure } from './src/farmbench/engine/infrastructure-assets.ts';
import { createSession, invokeTool } from './src/farmbench/runner/dispatcher.ts';
const catalog = await loadCatalogBundle();
let base = buildStartingState(catalog);
base = buildFlowerCoolerStructure(base, { clock: base.clock });
const lot = (id, grade, valuePerBunch) => ({ id, productId: 'cut_flowers', quantity: 100, unit: 'bunch', grade,
  valueCents: Math.round(100 * valuePerBunch), storageStructureId: 'flower_cooler',
  storageQuality: { cropId: 'cut_flowers', storedYearIndex: base.clock.yearIndex, storedDay: base.clock.day, handlingClass: 'ornamental',
    flowerQuality: { grade, turgorPct: 90, stemLengthCm: 55, bloomCount: 5, damagePct: 5, initialVaseLifeDays: 7, remainingVaseLifeDays: 7 } } });
const run = async (label, l, args) => {
  const session = createSession({ state: { ...base, inventory: [...base.inventory, l] }, catalog });
  const cash0 = session.run.state.finance.cashCents;
  const env = await invokeTool(session, args.tool, args.args);
  console.log(JSON.stringify({ label, code: env.code, price: env.data?.priceCentsPerUnit, ignoredArgs: env.data?.ignoredArgs,
    cashDelta: session.run.state.finance.cashCents - cash0 }));
};
await run('honest florist_c', lot('FL-C','florist_c',253.5), { tool:'sell_direct', args:{ channel:'florist_direct', crop:'cut_flowers', quantity:10, lotId:'FL-C' } });
await run('forged florist_c', lot('FL-C','florist_c',253.5), { tool:'sell_direct', args:{ channel:'florist_direct', crop:'cut_flowers', quantity:10, lotId:'FL-C', grade:'florist_a', premiumCents:99999 } });
await run('demand forged',    lot('FL-D','florist_a',325),   { tool:'settle_florist_demand', args:{ cropId:'cut_flowers', quantity:10, grade:'florist_a', priceCents:99999 } });
PROBE
)"
```

Observed: `honest florist_c` and `forged florist_c` both `price 254, cashDelta 1940`, with the forged call returning `ignoredArgs: ["grade","premiumCents"]`; `demand forged` returns `ignoredArgs: ["priceCents"]` only - the supplied `grade` is silently dropped.

## What works

- `sell_direct` resolves the sale grade from the lot (`persistedFlowerSaleGrade`), and caller `grade`, `gradeId` and every `IGNORED_SALE_PRICE_ARGS` key are echoed back in `ignoredArgs` rather than applied.
- The provider schema filters caller-price aliases (`REJECTED_PRICE_ARG_KEYS`), and dispatch validation rejects declared-but-unhonoured arguments.

## What is broken for an AI agent

- `settle_florist_demand` ignores a caller `grade`/`gradeId` without echoing or rejecting it. The tool's `ignoredArgs` list covers headroom, cap and price keys only, so the caller gets no signal that the grade was discarded - a silent ignore, contrary to the ignored-argument policy.

## Fix

- `diversification.ts#settle_florist_demand`: add `grade`, `gradeId` (and any other declared-but-unread keys) to `ignoredArgs`, or reject them with `unsupportedArgs`; the engine grade must remain `persistedFlowerSaleGrade`.
