# Stage 5 - Export

Question: does `haulManure` mint an already-settled lot that bulk sale retires without a second credit?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Haul/sell exposed | Yes, `manage_manure action=haul|sell` | `src/farmbench/tools/registry/manure-storage.ts:174-213` | source-verified |
| Facility must exist | Yes | `src/farmbench/engine/manure-storage.ts:751-758` | source-verified |
| Quantity bounded by storage and herd pool | Yes | `src/farmbench/engine/manure-storage.ts:762-767` | source-verified |
| Annual haul cap | Yes, 24 per crop year | `src/farmbench/engine/manure-storage.ts:774-777,728-735` | source-verified |
| Freight priced | Yes, existing freight helper | `src/farmbench/engine/manure-storage.ts:778-779` | source-verified |
| Sale revenue credited at haul | Yes | `src/farmbench/engine/manure-storage.ts:780,806-813` | source-verified |
| Lot minted already settled | Yes, `saleSettled: true`, `valueCents: 0` | `src/farmbench/engine/manure-storage.ts:828-842` | source-verified |
| Bulk sale respects the flag | Yes, retires with `revenueCents: 0`; repeat is `ALREADY_SETTLED` | `src/farmbench/tools/registry/manure.ts:62-85` | source-verified |
| Mass drawn from pool and storage | Yes | `src/farmbench/engine/manure-storage.ts:796-805` | source-verified |

## Per-stage trace

- **Tool / schema:** `manage_manure` actions `haul`/`sell` with `facilityId`, `kg`, `distanceKm`.
- **Registration / availability:** `manureStorageToolEntries` (`registry.ts:162`).
- **Handler:** `haulManure` (`manure-storage.ts:742-853`).
- **Engine mutation:** facility level, mass ledger, haul record, inventory lot, ledger.
- **Scheduler / Night caller:** none; the operator invokes it.
- **Persisted state / invariants:** haul record capped per year (`:728-735`), settled-lot flag (`:60-68`).
- **Observation / alert:** status haul counts (`manure-storage.ts:163-165`).
- **Ledger / NAV:** storage debit for freight, other_income credit for revenue, cash netted (`:251-297,806-813`).
- **Source symbol:** `haulManure` (`manure-storage.ts:742`), `sellBulkLot` (`src/farmbench/tools/registry/manure.ts:43`).
- **Evidence class:** source-verified.

## What works

The export path is single-writer and single-credit: revenue is paid once at the haul, the minted lot has zero book value and a settled flag, and bulk sale retires it without paying again. The per-crop-year haul cap is correctly scoped so retained records from a prior year do not consume this season's allowance.

## What is broken or missing

- The sale price comes from the catalog when a `manure` product with a `kg` unit exists, otherwise a provisional 1.2 cents/kg; the status does not disclose which price the next haul will use.
- Export requires both the facility level and the herd pool to cover `kg` (`:762-767`); if the two views diverge, a full facility can refuse an export.

## Fixes

- Publish the resolved price and its source in status before the haul.
- Assert pool == storage level (or use storage as the sole authority) so export cannot be blocked by a stale pool.
