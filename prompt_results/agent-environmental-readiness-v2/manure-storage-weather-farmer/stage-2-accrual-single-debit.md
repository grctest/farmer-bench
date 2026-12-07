# Stage 2 - Accrual and single debit

Question: does `dailyManureKg` derive volume from per-head baselines, and are applications drawn once, never double-debited?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Per-head baseline | Yes, `manureForDays(calibratedSpecies(...), head, 1)` | `src/farmbench/engine/manure-storage.ts:526-535`; `src/farmbench/engine/calibrated-livestock.ts` | source-verified |
| Herd tick accrues manure | Yes, `manureKgPerHead` from catalog `daily_manure_kg_per_head / 4` | `src/farmbench/engine/livestock-tick.ts:1629` | source-verified |
| Species mapping | Lossy: unknown species fall back to `beef_cow_calf`; swine maps to `swine_finish` | `src/farmbench/engine/manure-storage.ts:299-314` | source-verified |
| Night fill source | Herd-pool delta (`herdKg - lastHerdKg`), clamped at 0 | `src/farmbench/engine/manure-storage.ts:446-465,567` | source-verified |
| Application draw in the tool | Yes, synchronous `removeManureFromPool` + `drawManureFromStorage` | `src/farmbench/tools/registry/manure.ts:704-712` | source-verified |
| Application record marked drawn | Yes, `storageDrawn: true` | `src/farmbench/tools/registry/manure.ts:671,646` | source-verified |
| Night pass skips drawn records | Yes | `src/farmbench/engine/manure-storage.ts:538-555` | source-verified |
| Mass ledger reconciles | Yes: `filled - clampLoss - applied - hauled - windrowFeed` | `src/farmbench/engine/manure-storage.ts:233-248,679-689` | source-verified |

## Per-stage trace

- **Tool / schema:** `manage_manure` apply/haul/pile; accrual is automatic.
- **Registration / availability:** `manureToolEntries` and `manureStorageToolEntries` (`registry.ts:161-162`).
- **Handler:** apply (`src/farmbench/tools/registry/manure.ts:646-739`), Night (`src/farmbench/engine/finance-system.ts:198`).
- **Engine mutation:** herd `manureKg` (livestock tick), facility `levelKg`, `massLedger`, application records.
- **Scheduler / Night caller:** `advanceManureStorageNight` in the finance Night pass (`src/farmbench/engine/finance-system.ts:198`).
- **Persisted state / invariants:** `ManureStorageState` (`manure-storage.ts:172-185`); drawn flag (`:70-78`).
- **Observation / alert:** status generation estimators (`manure-storage.ts:133-136`), reconciliation alert (`:1170-1179`).
- **Ledger / NAV:** apply posts the amendment/spread cost; storage draw is mass only.
- **Source symbol:** `dailyManureKg` (`manure-storage.ts:527`), `appliedTodayKg` (`:538`).
- **Evidence class:** source-verified.

## What works

Generation is per-head and shared with the herd tick; the apply handler debits the herd pool and storage together and stamps the record, and the Night pass skips stamped records. That closes the classic double-debit.

## What is broken or missing

- `calibratedSpecies` maps every unrecognized species to a beef cow, so a herd of goats, horses or a poultry breeder over/under-states generation. (The herd tick itself uses the catalog per-head figure, so status and tick can disagree.)

## Fixes

- Map all catalog species explicitly to a calibrated baseline, and fall back with a labelled "provisional" flag rather than silently using beef.
