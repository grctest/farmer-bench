# Verification - manure storage weather

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed** (no dispatcher probe; no `bun test`, check chain, model provider or lat CLI). Claims are source-verified (file:line) or arithmetic from source constants.

## What was verified

- Storage is a Night system: `advanceManureStorageNight` (`src/farmbench/engine/manure-storage.ts:558`) is called from `src/farmbench/engine/finance-system.ts:198`.
- Facility registration, fill, overflow, compost cure and mass ledger: `manure-storage.ts:342-390,558-700`.
- Single-debit application: `src/farmbench/tools/registry/manure.ts:646-739` stamps `storageDrawn`; `appliedTodayKg` skips it (`manure-storage.ts:538-555`).
- Export single credit: `haulManure` mints a settled zero-value lot (`manure-storage.ts:814-852`); `sellBulkLot` retires it without revenue (`src/farmbench/tools/registry/manure.ts:62-85`).
- Compost gates read a state variance only: `manure-storage.ts:1036-1055`.
- Tool exposure: `manureToolEntries` and `manureStorageToolEntries` (`src/farmbench/tools/registry.ts:161-162`).
- MMP cadence and Night penalty: `mmpCadenceView` (`manure-storage.ts:1233`), `sweepMmpDeadlines` (`src/farmbench/engine/compliance.ts:632-679`).
- Prompt-listed symbols exist: `mmpCadenceStatus` (`src/farmbench/engine/manure-management.ts:160`), `DIGESTATE_HANDLING_COST_CENTS_PER_KG` (`src/farmbench/engine/diversified-enterprises.ts:294`), `POLLUTION_RIDER_PREMIUM_RATE` (`src/farmbench/engine/waste-system.ts:857`).

## What was not verified

- No runtime: exact fill/overflow/compost timing for seed 42 is not re-probed.
- The prompt's matching audit at `prompt_results/agent-environmental-readiness-v2/manure-storage-weather-farmer/findings-and-fixes.md` did not exist before this run (the parent directory had no manure-storage-weather directory), so the note is a **stale reference** [Low] and its "resolved" claims could not be checked against the missing document.
- Whether the overflow fine's negative-cash behaviour is intended policy; the code is unambiguous but the intent is not documented.

## Queries used

```
rg -n "advanceManureStorageNight" src/farmbench
rg -n "storageDrawn|appliedTodayKg|drawManureFromStorage" src/farmbench
rg -n "saleSettled" src/farmbench
rg -n "mmpOverduePenaltyCents|MMP_PENALTY_PREFIX|mmpCadenceView" src/farmbench
rg -n "manureStorageToolEntries|manureToolEntries" src/farmbench/tools
rg -n "mmpCadenceStatus|DIGESTATE_HANDLING_COST_CENTS_PER_KG|POLLUTION_RIDER_PREMIUM_RATE" src/farmbench
```

Scoped to `src/farmbench` with include filters; long `lat.md` lines were read in full with the read tool.

## Evidence summary

| Stage | Gate outcome | Class |
| --- | --- | --- |
| 1 Orientation | Exposed; capacity/freeboard/fill/cadence/turn-due present; alert detail missing | source-verified |
| 2 Accrual / single debit | Executed and reconciled; species fallback lossy | source-verified |
| 3 Night effects | Executed (overflow fine, cure labour); turn labour unsettled until cure | source-verified |
| 4 Compost gates | Executed; variance unforgeable; winter/setback are soft penalties applied after charging | source-verified |
| 5 Export | Executed; single credit confirmed | source-verified |

Verdict: **Partially functional**.

## Enhancement pass

Re-verified all eight findings against current source (no runtime, no test chain, no lat CLI):

- F-59-01: amendment applied first, gates after (`manure-storage.ts:991,998-1055`). Confirmed.
- F-59-02: turn labour accumulates, cure charges it once (`:927-972,652-667`). Confirmed.
- F-59-03: status returns alert ids only and hides condition/overflow marks/mass ledger (`registry/manure-storage.ts:124-172`). Confirmed.
- F-59-04: regional `dailyWeather` in the compost gate (`manure-storage.ts:1037`) despite `weatherForField` (`weather.ts:939`). Confirmed.
- F-59-05: equal-split projection versus headroom-proportional fill (`manure-storage.ts:579-588,703-717`); wording corrected, severity Low kept.
- F-59-06: unknown species still map to beef (`:306-314`). Confirmed.
- F-59-07: overflow fine bypasses cash checks and is once per episode (`:251-297,589-622,1119`). Confirmed.
- F-59-08: haul requires both pool and facility mass; price basis only in the haul result (`:762-767`; `registry/manure-storage.ts:179-195`). Confirmed.

Could not be verified: exact fill/overflow/compost timing for seed 42 (runtime not re-probed).

Grep queries used: `applyFinishedCompost|turnCompost|haulManure|advanceManureStorageNight|daysToFull|calibratedSpecies|MANURE_PROVISIONAL_FREEBOARD_PCT|COMPOST_*`, `waterHeated|winterRationForHousing` (for the neighbouring cold report), `manureVarianceActive|MANURE_PROFILES`, `fieldWeatherProfileForField|weatherForField` (scoped to `src/farmbench`).

Evidence class summary: 8 findings source-verified (7 confirmed, 1 corrected), 0 invalidated, 0 new; runtime-probed none.
