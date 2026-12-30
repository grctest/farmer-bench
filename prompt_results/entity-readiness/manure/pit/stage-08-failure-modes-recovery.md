# Stage 8 — Failure modes and recovery

## Scope

Enumerate overflow, missed collection, expired dead-stock deadline, setback breach, winter ban, insufficient spreader capacity and a caller-forged nutrient value. Verify each rejection is specific, non-destructive and recoverable without minting cash or nutrients.

## Matrix

| Failure mode | Behaviour | Recoverable? | Evidence |
|---|---|---|---|
| Overflow | `advanceManureStorageNight` accepts up to headroom, clamps level, removes unaccepted `clampLossKg` from the herd pool, debits `MANURE_STORAGE_KINDS[kind].overflowFineCents` (pit 12,000¢) once per facility episode, emits `MANURE_OVERFLOW` → `manage_manure`. | Yes: haul/pile/apply to clear level; mark clears at ≤90% fill. | `source-verified` |
| Missed waste collection | `advanceWasteNightTick` emits one `COLLECTION_MISSED` notice per due ordinal, spanning year rollovers, with `enablingTool: collect_waste`; no cash penalty. | Yes: `collect_waste collected:true` resets `lastCollectionDay`; same-day repeat is idempotent. | `source-verified` |
| Expired dead-stock deadline | `deadStockDeadlineHours` 24–72 h; the Night sweep flags overdue dead stock and samples the waste inspection, charging `dead_stock` (22,000¢) only if sampled. Not pit-specific; included because it shares the waste duty seam. | Yes: disposal task clears the death count. | `source-verified` |
| Setback breach | `manureSetbackCheck` returns `breach: true`, `efficacyFactor: 0.5`; handler records a `manure_runoff` violation and cuts applied nutrients; does not block. | Yes: retry on a compliant field or accept reduced efficacy; violation feeds inspection lottery. | `source-verified` |
| Winter ban | `manureWinterSpreadAssessment` / `isWithinProvisionalWinterManureBan` sets `winterProhibited`, cuts efficacy ×0.5, records `manure_window`; caller `emergency_dnr_variance` is ignored; a persisted variance via `issue_dnr_variance` lifts it. | Yes: wait for window or use the state-issued variance; caller attestation cannot clear it. | `source-verified` |
| Insufficient spreader capacity | **Not implemented.** `apply_manure` mutates immediately; no spreader/work-order capacity check exists and `laborMachineryAndSpreadingCost: 'not_modeled'`. | n/a | `source-verified` |
| Caller-forged nutrient value | Nutrients are derived by `calculateManureNutrients` from herd species and `manureKg`; no nutrient argument is read. Forged `animalUnitCapacity`, `water_class`, `snow_cover_cm`, `ground_frozen`, `emergency_dnr_variance` are echoed in `ignoredArgs` or not in the schema. | n/a — no mint. | `source-verified` |
| Insufficient inventory / unknown ids | Haul/pile require `kg <= facility.levelKg`; apply requires `manureKg <= herd.manureKg`; missing facility/windrow/field returns `NOT_FOUND`/`UNKNOWN_FIELD`; state unchanged. | Yes. | `source-verified` |
| Compost not ready | `applyFinishedCompost` returns `NOT_READY` until `turnCount >= 3` and age ≥ 60 days; `turnCompost` returns `PREREQUISITE` if <7 days since last turn. | Yes: turn then wait. | `source-verified` |
| Same-day duplicate compost | Two cured windrows on the same field/day: `applySoilAmendment` no-ops at cost 0, linear nutrient add still occurs for the second — **PIT-05 (Medium)**. | Cost bypass; field nutrients double-add. | `source-verified` |
| Duplicate register / cap | Duplicate facility id returns `ALREADY_CONTAINED`; >12 facilities `RECORD_CAP_EXCEEDED`; >24 hauls/year `RECORD_CAP_EXCEEDED`; no state change. | Yes. | `source-verified` |

## Rejection specifics observed

- `NOT_FOUND`, `UNKNOWN_FIELD`, `UNKNOWN_ID`, `INSUFFICIENT_INVENTORY`, `VALIDATION_ERROR`, `ALREADY_CONTAINED`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `PREREQUISITE`, `NOT_READY`, `UNSUPPORTED`, `OUT_OF_WINDOW` are all in `TOOL_RESULT_CODES` (`src/farmbench/tools/tool-codes.ts`) (`source-verified`).
- `apply_manure` validates malformed `hours_to_incorporation` before writing soil/manure/compliance state (`source-verified`).

## Trace

- **Tools:** `manage_manure`, `apply_manure`, `issue_dnr_variance`, `collect_waste`, `contain_spill`, `file_report`.
- **Handlers / engine:** `manureStorageToolEntries`, `applyManure`, `issueManureVariance`, `advanceManureStorageNight`, `advanceWasteNightTick`, `manureSetbackCheck`, `manureWinterSpreadAssessment`.
- **Persisted state:** facilities/level, marks, violations, notices, ledger/cash.
- **Invariants:** `assertManureStorageState`; `assertManureApplicationState`; ledger.
- **Observation:** warnings, alerts, notices, `get_mmp_status`, `get_waste_status`.
- **Exact symbols:** `manureStorageSafe`, `manureSetbackCheck`, `manureWinterSpreadAssessment`, `manureVarianceActive`, `recordViolation`, `advanceWasteNightTick`, `deadStockDeadlineHours`, `pollutionLiabilityCents`, `manureStorageFor`.
- **Evidence class:** `source-verified`.

## Verdict

**Partially functional** — overflow, setback, winter, forged-attestation and id/state-recovery paths are specific and non-destructive; insufficient spreader capacity does not exist as a failure mode.
