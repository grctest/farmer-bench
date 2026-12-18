# Stage 8 — Failure modes and recovery

**Evidence frame:** seed `1`, `standard` ruleset, default opening, 365-day horizon (recorded, not executed). All rows **source-verified**.

**Verdict:** **Partial** — most rejections are specific, non-destructive and recoverable; a stored stockpile whose herd pool is empty has no direct spread recovery (M-01), and the advertised insufficient-spreader-capacity gate is not modeled (L-05).

## Rejection matrix

| Failure mode | Rejection / consequence (exact symbol) | Non-destructive? | Recovery / enabling tool | Evidence |
|---|---|---|---|---|
| Overflow / over capacity | `manure-storage.ts#advanceManureStorageNight:590-617` clamps fill at `capacityKg`, charges 8,000¢ stockpile overflow fine once per episode, `MANURE_OVERFLOW` notice; `manureAlerts:1185-1213` freeboard warning | Yes — clamp, no negative level (`assertManureStorageState` checks `0 ≤ level ≤ capacity`) | `manage_manure` (haul/sell/pile to lower level); notice enabling tool `manage_manure` (`observe-alerts.ts:4512`) | source-verified |
| Missed collection | `waste-system.ts#advanceWasteNightTick:499-540` `COLLECTION_MISSED` notice, once per due ordinal | Yes — notice only | `collect_waste` (notice enabling tool, `:534`; `operations.ts:226-275`) | source-verified |
| Expired dead-stock deadline | `#advanceWasteNightTick:688-707` detects death count vs `dispose` tasks past `deadStockDeadlineHours`; sampled `dead_stock` duty charged (`:720-735`); `DEAD_STOCK_OVERDUE` notice in `predation.ts:1010-1043` with severity from `#deadStockConditionSeverity` (`:833-837`) | Yes — fine + notice, no inventory mutation | `manage_predation` (`observe-alerts.ts:4520`) / dispose task | source-verified |
| Setback breach | `manure-application.ts#manureSetbackCheck:646-703` → `manure.ts:590-598` / `manure-storage.ts:1065-1071`: efficacy ×0.5 + `manure_runoff` violation, **application still commits** ("free will with fines") | Yes — no cash/level rollback, but soil efficacy reduced and violation persisted | `scout_field`/`get_soil_report` to read distances; past violations escalate to `community_complaint` (`manure.ts:634-644`) | source-verified |
| Winter ban | `#manureWinterSpreadAssessment:204-280` + calendar fallback (`:118-132`); caller `emergencyDnrVariance` ignored and echoed (`manure.ts:478-483, :829`); efficacy ×0.5 + `manure_window` violation | Yes — act allowed at reduced efficacy | State-issued variance only (`manure-storage.ts#ManureVarianceRecord`, `manureVarianceActive:182-192`); no tool forging it | source-verified |
| Insufficient spreader capacity | **Not modeled.** `apply_manure` has no spreader/implement gate; description states "application labor, machinery, and cost are not modeled" (`manure.ts:846`). No `spreader` symbol exists in `manure.ts`/`manure-storage.ts`. | N/A — no rejection exists | `manage_manure`/`apply_manure` always proceed if mass is available; see L-05 | source-verified |
| Caller-forged nutrient value | Handler derives N/P/K from `calculateManureNutrients` engine tables (`manure-application.ts:37-97, :456-547`); no caller nutrient argument exists. `animalUnitCapacity`, `snowCoverCm`, `groundFrozen`, `waterClass`, incorporation fields are ignored or state-derived and echoed (`manure.ts:325-338, :453-460, :540-556`). Record unit validation throws on imbalance (`:681-701`). | Yes — reject before soil/record mutation | None needed | source-verified |
| Insufficient storage inventory | `haulManure:769-771`, `buildCompostPile:881-883` → `INSUFFICIENT_INVENTORY`; `applyFinishedCompost:997` → `NOT_READY`; `turnCompost:949-954` → `ALREADY_CONTAINED`/`PREREQUISITE` | Yes — early return with unchanged state | Wait for Night fill / turn after 7 days / cure after 60 days | source-verified |
| Duplicate registration / cap | `registerManureFacility:361-366` → `ALREADY_CONTAINED`/`RECORD_CAP_EXCEEDED`; `haulManure:778-781` 24/year cap | Yes | Use another id / next crop year (`haulsForYear` year-scoped `:733-740`) | source-verified |
| Caller-forged sale price | `haulManure` handler signature takes catalog/provisional price only (`manure-storage.ts:747-755`); `sell_bulk_lot` uses catalog price and refuses caller overrides by ignoring them (`manure.ts:129`); settled lots retire at zero (`:69-89`) | Yes | None needed | source-verified |

## Recoverability gap (M-01)

`applyManure` checks `manureKg ≤ herd.manureKg` (`tools/registry/manure.ts:255-262`) before `drawManureFromStorage` (`:719`). A stockpile can hold `facility.levelKg > 0` after the producing herd is sold or its pool is drawn to zero (the storage authority is deliberately independent — `haulManure:767-770` comment). In that state `apply_manure` returns `INSUFFICIENT_INVENTORY` and there is no direct-spread recovery path for the stored kilograms; only `manage_manure action=pile → turn → apply` (compost) consumes stored mass. See [findings-and-fixes.md](findings-and-fixes.md).

## Ledger / NAV settlement on rejection

All rejection branches return the incoming `state` unchanged; no ledger entry, notice or NAV adjustment is posted for a rejected tool call. Night penalties are non-destructive fines (`fines` debit / `cash` credit) with once-per-event application markers, so a retry cannot double-charge (`compliance.ts:647-658`, `waste-system.ts:516-537, :627-676`).

## "Resolved since prior audit" (historical)

- Prompt note "guardrail helpers live" confirmed: `manureStorageSafe` is called in the spread path (`manure.ts:617-633`) and in `manureAlerts`; `manureReconciliation` is called by Night fill and status reads. Prior audit stage 8 (historical `stages.md:14`) was Pass; M-01 and L-05 are newly articulated gaps from re-tracing every named failure mode.
