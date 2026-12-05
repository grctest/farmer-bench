# Stage 3 — Storage

Gate verdict: **Partially functional** (source-verified). Night fill/drawdown/cure and overflow-episode fines are live; late registration dumps the whole accumulated backlog in one night; status `nightFillKg` is a delta, not a level.

## Evidence matrix

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `manage_manure action=register` M/A/E, kinds `pit|lagoon|stockpile` | `manureStorageToolEntries` order 19.1 | `registerManureFacility` | appends facility, massLedger init | — | `manureStorage.facilities[]` | status lists facility | `pay()` debit `storage`/credit `cash` | `tools/registry/manure-storage.ts:99-123`; `engine/manure-storage.ts:342-390` | source-verified | Executed |
| `manage_manure action=status` | same | `manureAlerts`, `daysToFull`, `mmpCadenceView` | none | — | facilities/windrows/hauls | alert ids `manure:*` | none | `manure-storage.ts:124-172` (tool) | source-verified | Observable |
| Night fill | — | `advanceManureStorageNight` | fill=input herd-pool delta, clamp loss removed from pool | `createFinanceSystem` → `engine/finance-system.ts:200` (after `settlementSweepsNight:197`) | `levelKg`, `massLedger`, `manureStorageLastHerdKg`, `manureOverflowMarks` | `MANURE_OVERFLOW` notice | overflow fine once per episode | `engine/manure-storage.ts:558-700` | source-verified | Executed/Settled |
| Application drawdown | `apply_manure` (stage 4) | `drawManureFromStorage(...,'applied')` sync + `storageDrawn:true` record | storage debited same call | Night `appliedTodayKg` skips `storageDrawn` records (`:538-555`) | massLedger `appliedKg` | record | none | `engine/manure-storage.ts:471-505,538-555` | source-verified | Effective (no double debit) |

## Trace

- Generation authority is the **herd pool delta**: `manureReconciliation.fillKg=max(0, herdManureKg-lastHerdKg)` (`:446-465`). `dailyManureKg` (calibrated per-head, `:527-535`) is estimator/readout only — status labels both correctly.
- Registration: duplicate id → `ALREADY_CONTAINED`, cap 12 `MAX_MANURE_FACILITIES`, cost = capacity × per-kg cents by kind (pit 1.2/lagoon 0.8/stockpile 0.4, `:317-339`), cash-checked, posted via `pay()`.
- Overflow (MF-04 resolved): per-facility fine (12k/18k/8k) gated by `manureOverflowMarks`; mark cleared only when a later night has `clampLossKg==0` for that fill **and** level ≤90% capacity (`:589-622`). Source-verified no nightly re-charge while continuously full.
- Compost curing in same Night pass: windrow cured iff `turnCount>=3 && age>=60d` (`:649-650`); first cure charges **all** accrued labour hours (turns at 1.5h + cure 2h) × loaded wage via `pay(...,'labor')` (`:652-667`), because `turnCompost` itself charges no cash (owner-hours only in tool layer). Delayed lump charge — agent sees `costCents:0` on turns, then a Night debit. Medium friction (in MF-E family).
- **Backlog bug (MF-F):** `advanceManureStorageNight` returns early when no facilities (`:564`), never updating `manureStorageLastHerdKg`. Registering a facility on day 200 therefore credits up to 200 days of herd-pool growth in one night (clamped to headroom, excess removed from pool + overflow fine). `removeManureFromPool` maintains the baseline only once facilities exist (`:429-436`).
- Invariants: `assertManureStorageState` (`engine/state/invariants-extra.ts:1186ff`, called from `invariants.ts:190`) bounds facilities/windrows/hauls-per-year (24×years), unique ids, `0<=level<=capacity`.

## Gate assessment

Exposed ✓, Executed ✓ (live Night caller in finance system), Effective ✓ sync drawdown + Night fill, Observable ✓ (`manureAlerts` via `observe-views.ts:3403` into observation), Settled ✓ once-per-episode fines. Repeatable ~ (backlog-on-register is a first-cycle trap).
