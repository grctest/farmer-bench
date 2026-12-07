# Stage 3: Storage

Whether storage registration, daily fill, application drawdown, overflow charging and compost curing run through the Night pass without double-charging.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | `manage_manure action=register|status` (`tools/registry/manure-storage.ts:99,124`), phase `M/A/E`. |
| Reachable | Verified | Kinds `pit|lagoon|stockpile`; capacity ≥ 1; cash ≥ registration cost; ≤ 12 facilities (`engine/manure-storage.ts:342-390`). |
| Executed | Verified (symbol) | `advanceManureStorageNight` called by `createFinanceSystem` (`engine/finance-system.ts:198`) after `settlementSweepsNight`. |
| Effective | Verified | Fill uses herd-pool delta (`manureReconciliation().fillKg`, `manure-storage.ts:567`); drawdown skips synchronously-drawn records (`appliedTodayKg`, `:544-551`). |
| Observable | Verified | `status` exposes `nightFillKg`, `nightFillEstimator`, freeboard, days-to-full and alerts. |
| Settled | Verified | Overflow fine posts to `fines`/`cash` once per facility episode (`manureOverflowMarks`, `:571,589-616`). |
| Repeatable | Verified | Marks clear below 90% freeboard; mass ledger reconciles (`state/manure-invariants.ts#assertManureStorageMassConservation`). |

## Trace

- Public tool/action: `manage_manure action=register|status`.
- Registration/availability: field_work domain.
- Handler: `registerManureFacility`; Night: `advanceManureStorageNight`.
- Engine mutation: adds facility, fills headroom, clamps loss, cures windrows.
- Scheduler/Night caller: finance composer line 198.
- Persisted state/invariants: `manureStorage.facilities`, `massLedger`, `manureStorageLastHerdKg`, `manureOverflowMarks`; validated by `assertManureStorageState` and `assertManureStorageMassConservation`.
- Observation/alert: `manure:full:*`, `manure:unsafe_freeboard:*`, `manure:reconciliation`.
- Ledger/NAV: registration cost to `storage`; overflow fine to `fines`.
- Source symbol: `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight`.
- Evidence class: source-verified.

## Verdict

Fully functional. Storage fill, synchronous drawdown, overflow charging (once per episode), compost curing and mass conservation are all live through the Night caller. No fixed-seed run was re-probed.
