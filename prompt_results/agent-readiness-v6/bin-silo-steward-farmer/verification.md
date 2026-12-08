# Verification - Bin-and-silo steward farmer

## What was verified

- Storage tool family and status reads (`src/farmbench/tools/registry/storage.ts:1814`, `:1869`; `src/farmbench/tools/registry/observability.ts:228`; `src/farmbench/tools/registry/infrastructure.ts:364`, `:454`).
- Bin prep tool-side gates and stamp write (`storage.ts:540-674`), and the Night shrink consumer (`src/farmbench/engine/market-system.ts:518-528`).
- Aeration handler and engine (`storage.ts:1226-1274`; `src/farmbench/engine/drying.ts:1712-1839`); fan cost is a constant, exchange rate is caller-supplied.
- Wet-holding advancement has a live caller (`src/farmbench/engine/market-system.ts:415`).
- Failed-asset spoilage multiplier is applied in the Night path (`market-system.ts:526-528`).
- Single-writer quality aging for root lots (`market-system.ts:499-507`; `src/farmbench/engine/agronomy.ts:2137-2144`).
- Settlement replay key is state-derived (`src/farmbench/engine/elevator.ts:1252-1272`).

## What was not verified

- No 365-day run, dispatcher probe, `bun test`, check chain, model provider or
  lat CLI. Runtime: **not re-probed**.
- Profitability of storage conditioning versus sell-at-harvest.
- Whether the aeration exchange-rate knob is exercised by any agent in a live run.

## Representative queries

- `grep -n "binPrepSpoilageMultiplier" src/farmbench/**/*.ts`
- `grep -n "advanceWetHoldingClocks|grainStorageRiskReadout|siloHeatingRisk|binMixingDecision|rootQuantityCwt" src/farmbench/**/*.ts`
- `grep -n "get_bin_safety_status|get_infrastructure_status|get_storage_status|store_grain|manage_storage|schedule_delivery|haul_load|settle_elevator" src/farmbench/tools/**/*.ts`

## Evidence summary

All material claims are source-verified file:line. The prompt's resolved notes
(H-42-1 caller-controlled aeration cost, M-42-2 heating shrink) were checked:
fan cost is now a constant, but a sibling caller-controlled efficacy parameter
remains (F-42-1). M-42-3's empty-bin guard now runs at Night, with a type-level
residue (F-42-2).

## Fixed evidence setup

seed 42, current ruleset, opening scenario "standard diversified farm", horizon
365 days. Runtime: not re-probed.

## Enhancement pass

Re-verified against current source (source-verified):

- Aeration exchange rate is caller-forwarded while fan cost is a constant: `tools/registry/storage.ts:1239-1240`; engine bound and formula `engine/drying.ts:1737-1739, 1756-1764`.
- `binPrepSpoilageMultiplier` parameter type omits `capacity` and casts for it: `engine/storage-logistics.ts:666-696` (`:679`); Night caller `engine/market-system.ts:471-480, 518-528`.
- `transferGrainLot` is unit-naive: `engine/storage-logistics.ts:912-934`; root-lot public path normalizes in cwt: `tools/registry/storage.ts:440-479, 2394-2429`.
- `storedQuantityInStructure` sums raw quantities: `engine/storage-logistics.ts:762-771`; consumers `tools/registry/storage.ts:570, 920, 1443, 1462`, `tools/registry/machinery-logistics.ts:662-669`, `engine/crop-completion-harvest.ts:464-471`; oilseed-in-bu-structure case `engine/market-system.ts:545-546`.

Could not re-verify: a 365-day run, dispatcher probe, or any runtime behaviour. Runtime not re-probed (seed 42, current ruleset, standard diversified farm, 365 days).

Queries/reads used: direct reads of `storage.ts` (440-490, 530-680, 900-970, 1220-1290, 1430-1490, 2390-2430), `drying.ts:1705-1839`, `storage-logistics.ts:130-175, 215-315, 655-710, 745-825, 855-960`, `market-system.ts:430-550`, `machinery-logistics.ts:645-684`, `crop-completion-harvest.ts:450-484`; `grep "binPrepSpoilageMultiplier\("`, `grep "storedQuantityInStructure"`, `grep "function storageAirForDay"`.

Evidence-class summary: all corrected and new claims are source-verified; none is runtime-probed.
