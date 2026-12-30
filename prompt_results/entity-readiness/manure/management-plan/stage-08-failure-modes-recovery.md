# Stage 8 — Failure modes and recovery

**Verdict: Partially functional (source-verified).**

Most rejection paths are specific, non-destructive and name an enabling tool. The enumerate list from the prompt has two holes: storage disposal can trip invariants (MMP-05) and there is no spreader-capacity gate at all (MMP-07). Several "free will with fines" breaches are recorded violations rather than refusals by design.

## Failure matrix

| Failure mode | Where checked | Rejection / consequence | Destructive? | Recovery / enabling tool | Evidence |
|---|---|---|---|---|---|
| Storage overflow | `advanceManureStorageNight` (`manure-storage.ts:596`) | accepted mass clamped, overflow removed from herd pool, fine `MANURE_STORAGE_KINDS[kind].overflowFineCents`, `MANURE_OVERFLOW` notice, facility marked | no (overflow still clamped/lost, fine posted) | `manage_manure` (haul/turn) | `source-verified` |
| Missed waste collection | `advanceWasteNightTick` (`waste-system.ts:497`) | `COLLECTION_MISSED` notice + marker; no ledger fine in the miss branch | no | `collect_waste` | `source-verified`; needs a `waste` seam (MMP-10) |
| Expired dead-stock deadline | `advanceWasteNightTick` (`waste-system.ts:700`) | dead stock beyond `deadStockDeadlineHours(0.5)` joins the seeded inspection; `chargeWasteDuty('dead_stock')` 22,000¢ once per night/stamp | no | `manage_predation` | `source-verified` |
| Overdue notice-to-comply | `advanceWasteNightTick` (`waste-system.ts:620`) | incremental 500¢/day fine, `NOTICE_FINE` notice | no | `get_waste_status` | `source-verified` |
| Uncontained reportable spill | `advanceWasteNightTick` (`waste-system.ts:566`) | accrual capped 50,000¢/tick net of rider, `SPILL_PENALTY` + complaint notices | no | `contain_spill` (45,000¢ cleanup) | `source-verified` |
| Setback breach | `manureSetbackCheck` + `registry/manure.ts:536` | commits, efficacy ×0.5, `manure_runoff` violation recorded | no | repeat breach ≥3 escalates to community complaint | `source-verified` |
| Winter / frozen-ground spread | `manureWinterSpreadAssessment` / provisional ban; `registry/manure.ts:566` | commits, efficacy ×0.5, `manure_window` / `manure_frozen` violation | no | `issue_dnr_variance` for a liquid CFO >500 AU | `source-verified` |
| Forged variance boolean | `manureVarianceActive` (`manure-application.ts:183`) | caller boolean ignored and echoed in `ignoredArgs` | no | must issue state variance | `source-verified` |
| Forged `animalUnitCapacity` | `registry/manure.ts:329` | ignored and echoed in `ignoredArgs`; AU derived from herd/catalog/storage | no | — | `source-verified` |
| Forged snowfall/ground state | `registry/manure.ts:481` | ignored and echoed; weather/soil recomputed | no | — | `source-verified` |
| Insufficient spreader capacity | — | **no code path**; `apply_manure` binds no machine and returns `laborMachineryAndSpreadingCost: 'not_modeled'` | n/a | n/a | `source-verified` → **MMP-07** |
| Overflow of amendment records | `applySoilAmendment` (`soil-amendments.ts:243`) | `RECORD_CAP_EXCEEDED` after 6 per field | no | — | `source-verified` |
| Compost applied before cure | `applyFinishedCompost` (`manure-storage.ts:993`) | `NOT_READY` | no | `manage_manure action=turn` | `source-verified` |
| Turn too soon | `turnCompost` (`manure-storage.ts:945`) | `PREREQUISITE` (<7 days) | no | wait | `source-verified` |
| Second same-day windrow on one field | `applySoilAmendment` idempotency (`soil-amendments.ts:253`) | returns ok with unchanged state; `applyFinishedCompost` still commits nutrients and consumes the windrow | **yes (charge bypass)** | — | `source-verified` → **MMP-03** |
| Dispose empty facility | `manage_manure action=dispose` (`registry/manure-storage.ts:345`) | removes facility, then `assertManureStorageState` throws on dangling `manureOverflowMarks` / `windrows[].facilityId` → `INVARIANT_VIOLATION` rejected | state not committed | must clear windrows/marks first (undocumented) | `source-verified` → **MMP-05** |
| Replay of a haul sale | `sellBulkLot` / `haulManure` | `saleSettled` lot retires with 0 revenue; repeat `ALREADY_SETTLED` | no | — | `source-verified` |
| Haul over facility level | `haulManure` (`manure-storage.ts:759`) | `INSUFFICIENT_INVENTORY` | no | — | `source-verified` |
| Overhaul cap | `haulManure` (`:767`) | `RECORD_CAP_EXCEEDED` after 24 hauls/year | no | — | `source-verified` |
| Annual MMP late update | `sweepMmpDeadlines` (`compliance.ts:686`) | dated penalty + notice + reputation −2 (requires a prior-year plan → unreachable in year 0) | no | `file_report` | `source-verified` → MMP-02 |
| Unfiled initial MMP | — | **no consequence** | — | `file_report` (self-directed) | `source-verified` → MMP-01 |

## Recovery/rollback properties

- Dispatcher `invokeToolCore` rejects with `VALIDATION_ERROR` / `reason: INVARIANT_VIOLATION` and does not commit when `assertStateInvariants` throws (`dispatcher.ts:1662-1688`).
- `registerManureFacility` checks cash before posting; a failed `haulManure` returns the original state.
- `applySoilAmendment` and `applyFinishedCompost` fail before charging on `INSUFFICIENT_FUNDS`, `OUT_OF_WINDOW`, `UNKNOWN_FIELD`, `NOT_READY`, `UNSUPPORTED`.
- Night fines post to `fines`/`cash` without a cash sufficiency check, so a fine can drive cash negative (by design; no money mint).
