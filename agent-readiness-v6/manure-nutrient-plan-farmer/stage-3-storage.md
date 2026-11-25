# Stage 3 — Storage (manure / nutrient plan)

**Stage verdict:** Partially functional.

**Scope:** `manage_manure register/status` for pits/lagoons/stockpiles; `dailyManureKg`, `advanceManureStorageNight`, application drawdown, overflow charges and compost curing through the finance Night caller.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries` | source-verified | M/A/E. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts` | source-verified | `kind`, `capacityKg` keys exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Validates before mutation. |
| Handler | `src/farmbench/tools/registry/manure-storage.ts` | source-verified | Register/haul/pile/turn/apply handlers. |
| Engine mutation | `src/farmbench/engine/manure-storage.ts#registerManureFacility` (214), `#dailyManureKg`, `#advanceManureStorageNight`, `#buildCompostPile`, `#turnCompost` | source-verified | Registration now priced and fund-checked. |
| Scheduler / Night caller | `src/farmbench/engine/finance-system.ts#createFinanceSystem` | source-verified | Calls `advanceManureStorageNight` and settlement sweep. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertManureStorageState` | source-verified | Facility/windrow state bounded. |
| Observation | `src/farmbench/engine/manure-storage.ts#manureAlerts` (613–649) | source-verified | Fill/cured alerts only. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Overflow fines and registration cost post. |

## Positive path

`registerManureFacility` now charges `manureFacilityRegistrationCostCents(kind, capacityKg)` and checks cash (manure-storage.ts:214–240), closing the v4 free-registration gap. Night fill, overflow fine/notice and compost curing run through `createFinanceSystem`; direct `apply_manure` records draw down storage.

## Negative / guard path

Two parallel accumulators persist: nightly fill writes facility level from per-head rates while `herd.manureKg` is a separate pool debited by automation (automation-effects.ts:246–255), so the two can diverge when feed/water collapse. Observation shows fill/cured but no MMP obligation alert (MF-06).

## Findings

- MF-08 (Low): two manure accumulators — [findings-and-fixes.md](findings-and-fixes.md).
