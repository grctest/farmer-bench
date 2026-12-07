# Stage 3 — Drying

`manage_storage` (`M/A/E`, `estimate`/`dry`/`dry_batch`) and `store_grain` (`M/A/E`): batch capacity, accepted/overflow, target moisture, fuel/cost, heat damage, grade, ledger.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_storage` `storage.ts:1814`; `store_grain` `:1869` |
| Reachable | pass | phase `M/A/E`; cash and capacity checked |
| Executed | pass | `planDryerBatch` (`storage.ts:898`), `dryGrainLot` (`:950`, `:1076`), `estimateDrying` (`:1683`) |
| Effective | pass | fuel through `dryerBatchFuelGallons` (`drying.ts:651`); heat damage via `dryingHeatShare` |
| Observable/recoverable | pass | `ALREADY_DRY` (`storage.ts:886`), `UNSAFE_STORAGE` (`:935`), `CAPACITY_EXCEEDED` with overflow (`:1198`) |
| Settled/durable | pass | partial and full paths both post cost and update the lot once |
| Repeatable/economical | not re-probed | no runtime |

## Trace

- Tool/schema: two entries.
- Registration/availability: one each.
- Handler: `storageToolEntries`.
- Engine mutation: lot moisture/quantity/grade, cash, ledger.
- Scheduler/Night caller: none.
- Persisted state/invariants: `heatDamageApplied`, lot value.
- Observation/alert: `estimate` reports safe/capacity/fuel before mutation.
- Ledger/NAV: fuel/utilities debit.
- Source symbols: `estimateDrying` `drying.ts:144`; `dryGrainLot` `:450`; `planDryerBatch` `:713`; `dryerBatchFuelGallons` `:651`.
- Evidence class: source-verified.

Partial-capacity drying is reported as `CAPACITY_EXCEEDED` with accepted/overflow bushels (`storage.ts:1198-1222`), not as full success.

Verdict: **Fully functional** (source-verified).
