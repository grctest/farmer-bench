# Verification — potato

## Evidence identity

Seed `1`, `standard`, observability `full`, livestock `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 rotation/year-boundary), `realism_v1` for zone/weather seams. Runtime **not re-probed**: no tests, lint, typecheck, `lat check`, probe or provider.

## Source-derived checks

1. Catalog [committed-artifact]: `potato.json` → 1350 GDD at 7.2/29 C, plant Mar 25–May 5 (opt Apr 5–25), harvest Aug 15–Oct 15, 550 cwt/ac, 1,200¢/cwt, 2,200 lb/ac seed, N ref 200, flags `root_crop,row_crop`; root handling 75–80% harvest moisture, holding 168–336 h.
2. Blight/cure/rot [source-verified]: `potatoBlightPressure` (`src/farmbench/engine/crop-quality.ts:65`), `potatoCureOutcome` (139), `rootHoldingDays` (361), `potatoCellarRotSharePct`, `potatoBlightQuality` (`clamp(1 − 0.6 × pressure, 0.4, 1)`).
3. Machines [source-verified]: `headerCoversCrop`, `checkMachineConfigure` (`src/farmbench/engine/machinery.ts`); scoped ids in `src/farmbench/catalog/data/equipment.json`.
4. Plow obligation [source-verified]: `PLOW_OBLIGATION_HISTORY_MARKERS.potato` (`src/farmbench/engine/field-history.ts:785`); `plowObligationResumeDecision` (`src/farmbench/engine/scheduler/carry-over.ts`).
5. Contract gate [source-verified]: `potato` in `CONTRACT_DISCOUNTED_CROPS` and `CONTRACT_SALE_STRICT_CROPS` (`src/farmbench/engine/timing-curves.ts:1042-1072`); refusal `NO_CONTRACT` (`src/farmbench/engine/market-sale-paths.ts:118-132`).
6. Clamp protection [source-verified]: `protectClampLot` (`src/farmbench/engine/crop-quality.ts:2557`), `protectClampPaid`/`PROTECT_CLAMP_COST_CENTS` (`src/farmbench/tools/registry/storage.ts`).

## Replay and year-boundary assertions (to run when authorized)

- Skip cure or hold warm/wet → storability loss and grade drop at every outlet.
- Generic digger on stony ground → scope rejection or bruise share, never silent clean grade.
- Day 365 diff: no reset of stand, blight pressure, cure/cellar state, plow obligation, ledger or NAV.

## Explicit non-re-probed statements

- No dispatcher success is asserted.
- Economic figures are catalog inputs, not realized outcomes.
- Seeds 2/3 and 730-day runs were not executed.
