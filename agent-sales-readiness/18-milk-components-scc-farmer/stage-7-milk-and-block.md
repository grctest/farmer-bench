# Stage 7 — Milk and block

`milkAndBlock` is the single unified gate that decides whether milk is saleable, and it is live at both ends of the loop: collection and sale. Withdrawal, warm tank and high SCC each produce real consequences — most importantly, collection decrements `productUnits` (a genuine dump) while sale simply refuses to settle. `milkAndBlock` returns one `MilkingResult` rather than a `milk` plus a separate `block` product, so "milk and block" is one coupled outcome, not two saleable outputs.

## What works

- `milkAndBlock` (`src/farmbench/engine/dairy-operations.ts:334-388`) computes `milkKg` from `dailyMilkKg` × `missedMilkingFactor` and then applies three gates in priority order: withdrawal active → `WITHDRAWAL`, `!tankCoolingOk(tankTempC)` → `TEMPERATURE`, `somaticCellCount > sccLimit` → `SCC`; otherwise it returns the milk with `saleBlocked: false` (`blockReason: 'OK'`). [[lat.md/livestock#Dairy and processing]]
- Live caller at **collection**: `src/farmbench/tools/livestock/registry-livestock.ts:696-758` builds a `DairyCow` from herd state (`lactationDay`, `peakYieldKg` from `calibratedPeakYieldKg()`, `scc`, `mastitis`), passes `withdrawalActive`, `tankTempC` (persisted or caller override) and `sccLimit: 400`, and on a block decrements `productUnits` via `decrementProductUnits` and returns `dumpedUnits` with the matching code (`WITHDRAWAL_BLOCKED` / `SCC_DUMPED` / `COOLER_FAILURE`). This is a real state mutation, not a notice.
- Live caller at **sale**: `src/farmbench/tools/livestock/registry-livestock-sales.ts:399-436` averages herd state across dairy herds, applies the identical thresholds, and returns the same code family with an SCC reason. This keeps collect and sale consistent, as the doc comment at `:376-380` states.
- Production also honours block outcomes: the tick uses `missedMilkingFactor` on missed milkings (`src/farmbench/engine/livestock-tick.ts:874-905`), applies mastitis yield penalties (`livestock-tick.ts:902`), and the cohort/individual detail path calls `milkAndBlock` per animal and reports `milkLbDay`, `dumpedLbDay`, `saleBlocked` and `blockReason` (`src/farmbench/engine/livestock-cohorts.ts:1016-1056`, reached from the detail system). [[lat.md/livestock#Detail levels]]
- The dump share and full-dump path are real (stage 5): `tankDumpShareValue` scales `productUnitsPerHead` (`livestock-tick.ts:874-905`) and a full dump zeroes the tank at night (`:1059`).

## What is broken or missing for an AI agent

- **"Milk and block" is not two saleable products.** There is no `block` inventory lot or blocked-milk product; a blocked cow simply yields zero saleable `milkKg` and a reason string (`dairy-operations.ts:354-387`). The prompt's stage-7 framing should be read as "milk plus sale-block outcome", and there is no secondary market for dumped milk. That is consistent with the code but worth making explicit so an agent does not plan revenue from a by-product.
- **The sale-side block destroys nothing itself.** `registry-livestock-sales.ts:416-436` returns early without decrementing inventory, posting a dump ledger or clearing `productUnits`; only the collect-side block (`registry-livestock.ts:720-733`) actually dumps product. An agent that holds milk in inventory and then hits a warm tank at sale sees a refused sale with the milk still booked at catalog value (`registry-livestock.ts:772-804`) — the loss is deferred, not settled, and the spoilage haircut that should have priced it is unreachable (stage 5).
- **Caller override again.** The collect path honours `input['tankTempC']` (`registry-livestock.ts:702-705`), so an agent can collect warm-tank milk by claiming 3 °C; unlike the sale path, the resulting lot is booked at full catalog value with no spoilage marker on the lot (`registry-livestock.ts:828-836`). The lot carries only `productId`, `quantity`, `unit`, `valueCents` and `origin`, not SCC/grade/spoilage provenance.
- **Two no-op helper calls in the detail path.** `src/farmbench/engine/livestock-cohorts.ts:1045-1046` calls `void missedMilkingFactor(...)` and `void mastitisSccUplift(cow.scc ?? 100, 0)`, discarding the results. They are dead invocations inside a live function; they do not harm settlement but are a misleading "looks wired" seam. [[lat.md/livestock#Detail levels]]
- **SCC block threshold is inconsistent with the calibrated reject tier** (stage 3): 400 thousand/mL here vs 750 000 cells/mL in `sccPriceAdjustmentCentsPerCwt` (`calibrated-livestock.ts:135`).

## How to fix

- Decide and document whether a sale-side block should dump or merely defer. If deferral is intended, surface the held-lot value and an explicit `enablingTool` (cool the tank / treat mastitis) in the rejection data and observation.
- Remove the caller `tankTempC` override from the collect gate (or bound it to persisted state) and stamp `scc`, `grade` and `spoilageShare` provenance onto the milk inventory lot so the sale can reconcile the check against the measured condition.
- Delete the no-op `void` calls at `livestock-cohorts.ts:1045-1046` or use their results.
- Align the SCC block threshold with the calibrated reject band, or rename the codes so `SCC_DUMPED` clearly maps to the calibrated rejection decision.

## Evidence

Source-verified: `dairy-operations.ts:334-388,363-387`; `registry-livestock.ts:696-758,772-836`; `registry-livestock-sales.ts:376-380,399-436`; `livestock-tick.ts:874-905,1059`; `livestock-cohorts.ts:1016-1056,1045-1046`; `calibrated-livestock.ts:135`. Probe: `--seed 1` noop run; no herd block exercised.
