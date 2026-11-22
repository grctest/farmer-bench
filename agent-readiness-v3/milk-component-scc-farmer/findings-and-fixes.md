# Findings and fixes — milk-component and SCC farmer (v3 fresh audit)

Severity: **Critical** blocks a 365-day season or the core milk-quality loop; **High** means an advertised capability is dead, unusable or misleading; **Medium** means a partial/dead mechanic or hidden state; **Low** means documentation/schema drift with small agent impact.

Status is **NEW** because prompt 71 has no v1 or v2 audit folder (`agent-readiness/milk-component-scc-farmer/` and `agent-readiness-v2/milk-component-scc-farmer/` do not exist). Every finding below was re-derived from current source and seed-1 dispatcher probes; no v1/v2 line numbers were reused. All line numbers were read from the current tree on 2026-11-21.

---

## Critical

### M1 — `collect ... unit:'kg'` mints a fractional lot that crashes the next phase

**Evidence.** `manageLivestock collect` (`src/farmbench/tools/livestock/registry-livestock.ts:620-865`) accepts `unit:'kg'`, normalizes the product via `rawInputProductId` (`:633-648,637`) and mints the inventory lot at `:817-835` with `quantity = Math.round((stockUnits / LB_PER_KG) * 100) / 100` (`:820`). `assertNonNegative` in `src/farmbench/engine/state/invariants.ts:849-963` requires `Number.isSafeInteger` for every inventory quantity (`:949-958`).

**Probe (seed 1).** After buying a used parlor, 10 dairy cows, feeding and one Night tick, `manage_livestock {action:'collect', herdId:'H-002', product:'milk', unit:'kg'}` returned `OK` with `lotId LIV-H-002-0-2-morning-15`, `quantity 24.04`, `unit 'kg'`, `valueCents 2226`. The very next `end_phase` threw `TypeError: state contains a negative or unsafe quantity: inventory.LIV-H-002-0-2-morning-15.quantity=24.04` via `assertStateInvariants -> runScheduler -> runTick`. Selling the lot back (`quantity 24.04, unit:'kg', inventoryLotId ...`) returned `INVALID_SALE` and did not remove the bad lot; the next tick still crashed.

**Impact.** The documented raw-milk kg path that the value-added processor accepts (`lat.md/crop-operations.md#Value-added processing`, `src/farmbench/engine/value-added-processing.ts:36-50,338-370`) is unusable — following the published advice hard-crashes the season. This is the single highest-priority fix for this persona.

**Exact fix.** In `collectLivestock` (`registry-livestock.ts:817-835`), keep the lot quantity integral: store whole lb (the catalog product unit) and let `rawLotQuantityKg` convert at the processor, or store an integer milli-kg quantity and teach `processValueAddedBatch` to divide. Add a dispatcher regression test: collect `unit:'kg'`, call `end_phase`, assert no throw and assert the lot survives `assertStateInvariants`. Also accept the returned `quantity`/`unit` in `sell_product` so an agent can undo the collect.

---

## High

### M2 — SCC diagnostic is a random number, not a test of herd SCC

**Evidence.** `runHealthDiagnostic` (`src/farmbench/engine/herd-health-programme.ts:130-224`) sets `result = profile.diagnostic ? Math.round(draw * 100) / 100 : ...` at `:161-166` for every diagnostic task. `HEALTH_TASKS.scc` is declared at `:43-48`. The function updates the task record and posts a veterinary ledger entry (`:167-221`), but it never reads `herd.scc`, never writes it, and for non-vaccination tasks never touches herd health. The tool surface is `schedule_health_programme` / `run_herd_diagnostic` (`src/farmbench/tools/registry/herd-health.ts:22-82`).

**Probe.** `scc before 80` -> `run_herd_diagnostic {kind:'scc', operatorSkill:1}` returned `OK {result:0.74}` -> `scc after 80`; `get_herd_health_status` showed a `complete` task with `result 0.74`.

**Impact.** The persona's central information lever — testing SCC — gives a number uncorrelated with the SCC that sets the price. There is no enabling tool from a high reading to a treatment that lowers it; SCC only decays naturally (0.75/night) when mastitis is clear.

**Exact fix.** For `kind === 'scc'`, draw a bounded noisy reading around `herd.scc` (e.g. `scc * (0.9 + 0.2 * draw)` rounded), store it as `result`, and return the band plus `enablingTool:'manage_livestock'` / `action:'treat'` when above 200k. Add a regression that the diagnostic result tracks a seeded high-SCC herd and that a successful mastitis cure lowers SCC.

### M3 — Components are never persisted, so quality is invisible before sale

**Evidence.** `HerdState.milkFatPct`/`milkProteinPct` are optional (`src/farmbench/engine/state/herd-state.ts:134-136`). Whole-tree search shows no writes; only reads with `?? null`: `src/farmbench/tools/registry/foundation.ts:195-196`, `src/farmbench/tools/registry/observability.ts:980-981`, `src/farmbench/tools/registry/observability.ts:978-979` (`milk_test`). Real values exist only in collect/sell result payloads (`registry-livestock.ts:849-863`, `registry-livestock-sales.ts:711-720`).

**Probe.** `milk_test {herdId:'H-002'}` returned `{bulkScc:80, milkFatPct:null, milkProteinPct:null}`; `get_herd_status` returned the same nulls.

**Exact fix.** At the Night dairy pass in `src/farmbench/engine/livestock-tick.ts:408-445`, call `deriveMilkComponents({ daysInMilk: lactationDay, scc, mastitisCases: mastitis })` and write `milkFatPct`/`milkProteinPct` to the updated herd. Then all three status tools show components before an agent commits a load.

### M4 — `milk_test` per-cow view uses a hardcoded yield and a fake tank

**Evidence.** `dairyPerCow` (`src/farmbench/engine/livestock-cohorts.ts:957-1026`) hardcodes `peakYieldKg: 27` at `:987` and defaults `tankTempC = 3` at `:974`; `milk_test` (`observability.ts:900-1000`) calls it with `{ currentTick }` only (`:937-955`), so the real `herd.tankTempC` is never passed. The calibrated peak is ~41.4 kg (`src/farmbench/engine/calibrated-livestock.ts:238-244`). `PerCowMilk` has no component fields.

**Exact fix.** Pass `tankTempC: herd.tankTempC ?? 3` and a per-cow peak of `calibratedPeakYieldKg()`; add `fatPct`/`proteinPct` from `deriveMilkComponents` per cow.

---

## Medium

### M5 — Three conflicting SCC vocabularies; calibrated penalty/rejection unreachable

**Evidence.** Dump gate `sccLimit: 400` (k cells/mL) in `milkAndBlock` calls at `registry-livestock.ts:717` and `registry-livestock-sales.ts:410`; price bands in `sccPriceAdjustmentCentsPerCwt` (`calibrated-livestock.ts:191-226`) are 100k premium, 350-500k penalty, 750k reject; `milkSccDiscountFactor` (`dairy-operations.ts:364-370`) uses 200/400/1000 with its only caller at `src/farmbench/engine/livestock-depth.ts:296`. Because collect/sell dump above 400k, the 750k rejection never fires on the live path and the 500k end of the penalty band is unreachable.

**Exact fix.** Make `milkAndBlock` use the calibrated 750k rejection threshold as the dump limit, and have `milkSccDiscountFactor` delegate to `sccPriceAdjustmentCentsPerCwt` (or delete it and its advisory caller) so one threshold table governs dump, discount and rejection. Add a boundary table test at 100/200/350/400/500/750k.

### M6 — Calibrated 60-day dry period dead

**Evidence.** `dairyDryOffDue` (`calibrated-livestock.ts:228-235`) has no callers; live dry-off uses `shouldDryOff(lactationDay)` with default `dryPeriodDays = 0` (`dairy-operations.ts:335-340`) at `livestock-tick.ts:447,449,795` and `observe.ts:1809`. Probe: lactation ran to 305 and milk stopped there, with no 245-day dry-off.

**Exact fix.** Replace those call sites with `dairyDryOffDue(lactationDay)` or `shouldDryOff(lactationDay, CALIBRATED_DAIRY.dryPeriodDays)`; add a day-244/dry and day-245/dry-off regression test.

### M7 — Tank cooling is not an agent action; warm-only alerts suppressed

**Evidence.** `coolerFailure` comes from `isEventActive(..., 'cooler_failure', ...)` (`src/farmbench/engine/livestock.ts:326-328`); no tool writes `herd.tankTempC`. Caller-supplied `tankTempC` in collect/sell (`registry-livestock.ts:702-705`, `registry-livestock-sales.ts:569-578`) is never persisted. `buildObservation` (`observe.ts:1786-1805`) passes `dumpShare: 0` to `tankDumpNotice` and only checks same-day `COOLER_FAILURE` notices, so a residual-warm `WARM_TANK` night raises no alert even though the tick keeps dumping.

**Exact fix.** Add a priced `service_cooler`/`check_tank` action that writes `herd.tankTempC` toward target; pass the real `tankDumpShare(herd.tankTempC)` into observation and accept both notice codes, naming the service action in `requires`.

### M8 — Dairy herd attrition

**Probe.** Buying 10 dairy cows with immediate feed and water still lost one head by day 2; a no-feed probe lost all 10 by day 4 with `HERD_ATTRITION` notices. The 365-day fed probe held at 9 head all year. `get_herd_status` gives `healthPct` but no death cause.

**Exact fix.** Add the cause to `HERD_ATTRITION` notices and `get_herd_status`, and assert head stability in a fed-dairy regression probe. This also closes the residual tracked as N2 in `agent-readiness-v3/cow-farmer/findings-and-fixes.md`.

### M9 — Processor branch unreachable with a dairy setup at seed 1

**Probe.** Used parlor 4.5M + 10 cows 2M leaves 2.6M cash; `build_processing_line {kind:'cheese'}` returned `INSUFFICIENT_FUNDS`. The kg lot that the processor wants also crashes the next phase (M1).

**Exact fix.** Lower the cheese/butter line capital or add a dairy financing path; name `build_processing_line` in the kg collect result. Verify a full `collect kg -> process -> sell_product finished lot` sequence in a regression probe.

### M10 — Quality priced but not profitable over the horizon

**Probe.** 365-day fed lb-path: 305 collects/sells, 6,642,929 cents milk revenue, terminal NAV 23,607,514 vs opening 26,586,000 (~$29.8k loss). SCC stayed 80-100 and tank stayed 3 C all year, so the punitive mechanics never fired. No quality-specific floor exists (cross-persona open item in `lat.md/agent-readiness.md`).

**Exact fix.** Do not insert an arbitrary constant. Calibrate fixed costs, feed cost and milk price from external data, then add a seed-1 quality-differential test (low-SCC/high-component herd must beat a high-SCC baseline) before enforcing a profitability floor.

---

## Low

### M11 — Component quality is not an agent-controlled variable

`deriveMilkComponents` (`dairy-operations.ts:373-401`) depends only on lactation day, SCC and mastitis; no tool accepts fat/protein targets, and genetics/ration are out of this persona's scope. The positive lever is only "avoid degrading components"; premium (fat >= 3.5 under `milkGrade`, priced against 3.8%) is reached late in lactation automatically. **Fix:** either document this explicitly in `lat.md/livestock.md#Dairy and processing` (relabel the persona as a component protector) or add a bounded, priced component-management lever if product scope allows.

### M12 — Handler argument vocabulary undiscoverable

`manage_livestock` expects `product`/`unit`/`inventoryLotId` and the health tools expect `kind`; the descriptions and fallback schemas do not advertise these. This is the same residual as N5 in `agent-readiness-v3/cow-farmer/`. **Fix:** add these keys to `COMMON_TOOL_ARG_KEYS` in `src/farmbench/tools/input-schema-fallbacks.ts` and to the tool descriptions.

---

## Verified working (post-v2 fixes confirmed current)

| Capability | Current evidence |
|---|---|
| Calibrated Wood yield | `dailyMilkKg` uses `woodLactationYieldLbPerDay` + `calibratedPeakYieldKg()` (`dairy-operations.ts:53-65`; `livestock-tick.ts:105,795-810`) |
| Component + SCC pricing on live sale | `milkComponentPricing` -> `milkSettlementMultiplier` applied once at settlement (`registry-livestock-sales.ts:520-561`); probe multiplier 0.917 -> 0.963 across lactation |
| Grade labels | `milkGrade` from the same net multiplier (`dairy-operations.ts:228-251`), surfaced in collect/sell data |
| Spoilage haircut | `milkSpoilageShare` called at settlement (`registry-livestock-sales.ts:595-599`) |
| Single non-compounded multiplier | collect books catalog value (`registry-livestock.ts:772-783`); settlement applies multiplier once |
| Withdrawal gates on milkers | `checkLivestockSaleAllowed`/`saleGateForHerd` in collect (`registry-livestock.ts:663-695`); `matchingWithdrawalActive` in processor (`value-added-processing.ts:364`) |
| Tank state persisted | `dairyTankTick` with weather ambient (`livestock-tick.ts:734-741`) |
| Dry-off notice | `tankDumpNotice`/`shouldDryOff` alerts in `buildObservation` (`observe.ts:1786-1813`) |

## Status of prior-version findings

There is **no v1 or v2 folder for this scenario** to carry forward. The post-v2 remediation items relevant to dairy were verified directly in current code and are listed as "Verified working" above; no v2 finding was copied or assumed fixed without a current source or probe check. Open cross-persona items (profitability floors, fixed-cost/yield calibration) remain open here as M10.
