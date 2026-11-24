# Findings and fixes — milk-component and SCC farmer (v4 fresh audit)

Severity and status were re-derived against current source on 2026-11-24. v3 findings were consulted but not copied: each symbol below was re-opened. Seed-1 probes are under `/tmp/opencode/v4-probe*.ts`; where a probe could not be completed the evidence is labelled source-verified only.

## Ranked findings

### M1 — Critical — FIXED — kg collect no longer crashes the invariant

**Current evidence.** `collectLivestock` (`src/farmbench/tools/livestock/registry-livestock.ts:606,842-848`) sets `lotQuantity = Math.max(1, Math.round(stockUnits / LB_PER_KG))` for a raw-input kg lot, replacing the v3 fractional `quantity 24.04`. The inline comment at `:658-661` documents the ledger-neutral conversion. `unit:'kg'` is still gated to products whose catalog unit is lb (`:663-673`). A seed-1 probe confirmed a failed kg collect on a non-dairy herd and a clean next `end_phase`; a full parlor-equipped kg collect was **source-verified, runtime not re-probed** (new parlor has a 28-day lead time).
**Residual.** `sell_product` still requires an integral safe-integer quantity (`registry-livestock-sales.ts:343-351`), so an agent cannot undo a collect with a fractional `quantity` — but the minted lot is now integral, so the crash path is gone.
**Fix applied (v3 remediation, confirmed).** Quantize at mint.
**Remaining fix.** Add a regression that collects `unit:'kg'` on a delivered-parlor dairy herd, calls `end_phase`, and asserts the lot survives `assertStateInvariants`.

### M2 — High — still-open — SCC diagnostic is still a random number

**Evidence.** `runHealthDiagnostic` (`src/farmbench/engine/herd-health-programme.ts:132-168`) computes `result = profile.diagnostic ? Math.round(draw * 100) / 100 : …` from `uniform(...)` at `:162`. It never reads `herd.scc` and never writes it. Seed-1 probe: `run_herd_diagnostic {kind:'scc'}` → `result: 0.71` with a layer herd whose `scc` is null.
**Exact fix.** For `kind === 'scc'`, draw a bounded noisy reading around `herd.scc`, store it as `result`, return the band plus `enablingTool:'manage_livestock'`/`action:'treat'` above 200k, and add a regression that a high-SCC herd's result tracks its SCC and a mastitis cure lowers it.

### M3 — High — FIXED — components persisted and surfaced

**Evidence.** Night dairy pass writes `milkFatPct`/`milkProteinPct` (`src/farmbench/engine/livestock-tick.ts:1160-1161`); reads exist at `src/farmbench/tools/registry/foundation.ts:337-338` and `src/farmbench/tools/registry/observability.ts:615-616`. Seed-1 probe: `milk_test` on a bought dairy herd returned `milkFatPct: 3.2`, `milkProteinPct: 2.9`. Invariants validate the new fields (`invariants-sensing-marketing-water.ts:516-526`).
**Fix applied.** Persist at the night pass rather than only in collect/sell result payloads.

### M4 — High — still-open (partial) — milk_test still passes a fake tank

**Evidence.** The helper was improved: `dairyPerCow` (`src/farmbench/engine/livestock-cohorts.ts:1008-1068`) now accepts `tankTempC` (`:1013,1025`), uses `calibratedPeakYieldKg()` (`:1037`), and returns per-cow `fatPct`/`proteinPct` (`:1064-1065`). But `milk_test` still calls it with only `{ currentTick: state.clock.ticks }` (`src/farmbench/tools/registry/observability.ts:570-593`), so the real `herd.tankTempC` is ignored and the 3 C default stands.
**Exact fix.** Pass `tankTempC: herd.tankTempC ?? 3` at `observability.ts:592` and add a seed-1 assertion that a warm herd changes `dumpedLbDay`.

### M5 — Medium — still-open — three SCC vocabularies remain

**Evidence.** `sccLimit: 400` in `milkAndBlock` calls at `registry-livestock.ts:731-744` and `registry-livestock-sales.ts:496-507`. The calibrated bands are premium ≤100k, penalty 350–500k, reject ≥750k (`src/farmbench/engine/calibrated-livestock.ts:131-135,191-224`), but the 400k dump fires first. `milkSccDiscountFactor` (`src/farmbench/engine/dairy-operations.ts:441-447`) still has one advisory caller (`src/farmbench/engine/livestock-depth.ts:320`).
**Exact fix.** Make `milkAndBlock` use the calibrated 750k rejection limit, delegate `milkSccDiscountFactor` to `sccPriceAdjustmentCentsPerCwt` (or delete it), and add a boundary table test at 100/200/350/400/500/750k.

### M6 — Medium — FIXED (residual legacy callers) — calibrated dry period wired

**Evidence.** `dairyDryOffDue` (`src/farmbench/engine/calibrated-livestock.ts:228-235`) is now imported and used by the tick (`src/farmbench/engine/livestock-tick.ts:11,665,667,1055`); a priced `dry_off` action uses `dryOffEconomics` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:6,137`). Residual legacy callers remain at `src/farmbench/engine/livestock-breeding.ts:239` and `src/farmbench/engine/observe-alerts.ts:888` (both `shouldDryOff(day)` with the 305-day default).
**Exact fix (residual).** Replace those two call sites with `dairyDryOffDue(lactationDay)` and add a day-244/dry, day-245/dry-off regression.

### M7 — Medium — FIXED — tank cooling is now an agent action

**Evidence.** `manage_dairy` (`src/farmbench/tools/registry/animal-care.ts:1281-1374`) exposes `cool_tank` (pays `COOL_TANK_COST_CENTS`, writes `tankTempC` to target), `service_cooler` (pays `COOLER_SERVICE_COST_CENTS`, writes `cooler`), and `get_dairy_status`. The underlying pure seam is `nextTankTempC`/`coolerForHerd`/`tankDumpShare` (`src/farmbench/engine/dairy-operations.ts:106-233`), and `tankDumpNotice` now emits `WARM_TANK` when a tank stays warm without an active failure event (`:248-267`). `src/farmbench/engine/observe-alerts.ts:813` names `cool_tank` in the alert. Seed-1 probe: `get_dairy_status` returned `tankTempC: 3`, `cooler.capacityCPerTick: 1.5`, `dumpShare: 0`; `cool_tank` reached the payment guard (`INSUFFICIENT_FUNDS` after parlor purchase), proving the action is live.
**Fix applied.** Priced cooler/tank actions + graded notice.

### M8 — Medium — still-open — attrition cause not surfaced

**Evidence / limits.** `get_herd_status` (`src/farmbench/tools/registry/foundation.ts#herdStatus:173`) publishes `healthPct`, `care.reasons` and reserve alerts but no death-cause field. The v3 probe (fed 10-dairy herd → 9 by day 2) was **not re-run in v4**; this is source-verified against the current projection only.
**Exact fix.** Add the attrition cause to `HERD_ATTRITION` notices and `get_herd_status`, and assert fed-herd head stability in a regression.

### M9 — Medium — still-open (source-verified, not re-probed) — processor capital gate

**Evidence / limits.** A seed-1 probe confirmed opening `cashCents: 10,000,000` and a new `milking_parlor` costing 9,000,000 c with a 28-day lead time. The v3 finding that a dairy setup leaves too little for `build_processing_line` was not re-probed to settlement in v4 (source-verified only).
**Exact fix.** Lower the cheese/butter line capital or add a dairy financing path, name `build_processing_line` in the kg collect result, and verify a full `collect kg → process → sell_product finished lot` sequence.

### M10 — Medium — still-open (improved) — quality priced, seed 1 not profitable

**Evidence.** `docs/reference/scripted-year-baseline.json` now records seed 1 `profitCents: -478835, profitable: false` and seeds 2/3 `+945707` / `+1469650`; this is a large improvement over v3's −5,634,594 c but seed 1 still misses the published floor of 1 cent (`scripts/check-reference-year.ts:13`). No quality-differential floor exists; `deriveMilkComponents` is deterministic and SCC/tank stayed benign in the v3 season probe (v4 did not re-run 365 days).
**Exact fix.** Do not insert an arbitrary constant. Calibrate fixed costs/feed/milk price from external data, then prove a low-SCC/high-component herd beats a high-SCC baseline before adding a quality floor.

### M11 — Low — still-open — components are not an agent decision

**Evidence.** `deriveMilkComponents` (`src/farmbench/engine/dairy-operations.ts:450-478`) depends only on lactation day, SCC and mastitis; no public tool accepts fat/protein targets. Genetics and rations are explicitly out of this persona's scope.
**Exact fix.** Relabel the persona as a component *protector* in `lat.md/livestock.md#Dairy and processing`, or add a bounded priced component-management lever if product scope allows.

### M12 — Low — FIXED — arg vocabulary discoverable

**Evidence.** A seed-1 `exportToolSchemas()` probe shows `manage_livestock` and `milk_test` now expose `product`, `unit`, `inventoryLotId`, `kind`, `herdId` (plus `certificateId`, `pathogen`, `withdrawalTicks`). The tool description at `src/farmbench/tools/livestock/livestock.ts:17` enumerates `collect (product, unit, inventoryLotId)` and `treat (... withdrawalTicks)`.
**Fix applied.** Schema/description widening in the remediation passes.

## Verified working (post-v2 fixes still current)

| Capability | Current evidence |
|---|---|
| Wood-curve yield | `dailyMilkKg` uses `woodLactationYieldLbPerDay` (`dairy-operations.ts:53-65`) |
| Component/SCC price once at settlement | `milkSettlementValueCents` + `milkSpoilageShare` (`registry-livestock-sales.ts:687-728`) |
| Grade labels | `milkGrade` (`dairy-operations.ts:305-328`) |
| Withdrawal gates on milkers | `checkLivestockSaleAllowed` / `saleGateForHerd` (`registry-livestock.ts:687-720`) |
| Tank state persisted | `dairyTankTick` with graded dump share (`dairy-operations.ts:216-234`) |
| Integer kg lots | `registry-livestock.ts:842-845` |

## v3 findings now closed by applied fixes

M1 (fractional kg lot), M3 (component persistence), M6 (calibrated dry-off, main path), M7 (tank control + warm-tank notice), M12 (schema discoverability), and W1's underlying mechanics were all verified fixed in current source. M4 was partially closed (helper upgraded; caller still open). M2, M5, M8, M9, M10 and M11 remain open; none regressed.
