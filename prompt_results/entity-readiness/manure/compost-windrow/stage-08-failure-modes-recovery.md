# Stage 8 — Failure modes and recovery

**Verdict: Source-functional.** Every enumerated rejection is specific, non-destructive (state/cash unchanged on the failure branch) and has a recovery path. No money or nutrients are minted on the guard paths. All evidence `source-verified`; no runtime probe.

## Evidence matrix

| Failure mode | Rejection / consequence | Recovery | Evidence class |
|---|---|---|---|
| Overflow | `MANURE_OVERFLOW` notice + once-per-event fine (`fines`/`cash`); mark cleared when level ≤ 90% capacity | haul/pile to reduce level | source-verified |
| Missed collection | `COLLECTION_MISSED` notice, `enablingTool: collect_waste` | `collect_waste` | source-verified |
| Expired dead stock | `deadStockDeadlineHours(severity)` 24–72 h; overdue notice `DEAD_STOCK_OVERDUE` → `manage_predation` | dispose via husbandry | source-verified |
| Setback breach | efficacy ×0.5 + `manure_runoff` violation; committable ("free will with fines") | re-apply compliantly / accept penalty | source-verified |
| Winter ban | efficacy ×0.5 + `manure_window` violation unless state-issued variance | wait for window / state variance | source-verified |
| Insufficient spreader/hopper capacity | not a compost path gate; `applySoilAmendment` idempotent by clock stamp and cash-checked | retry after funds/stage window | source-verified |
| Caller-forged nutrient/price value | compost handler accepts only `windrowId`/`fieldId`; dispatcher echoes ignored authority keys | n/a (cannot reach handler) | source-verified |

## Complete trace

- **Public tool/action + exact schema:** `manage_manure` actions (stage 1) and `apply_manure` (`tools/registry/manure.ts:837-849`, accepts `herd_id`, `field_id`, `manure_kg`, `application_method` and optional calibrated inputs; `animal_unit_capacity` from caller is ignored). Dispatcher normalizes aliases and validates declared schema before invoke (`runner/dispatcher.ts:1346-1381`); `assertSourceDerivedArgs` (`:158-184`) forces successful envelopes to echo ignored price/authority args.
- **Registration and availability predicate:** as stage 1; failure branches return the original `state` unchanged (`ManureResult` failure shape `{ok:false, state, code}`).
- **Handler:**
  - `registerManureFacility`: `VALIDATION_ERROR`, `ALREADY_CONTAINED`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` — all before `pay` (`manure-storage.ts:349-370`).
  - `haulManure`: `NOT_FOUND`, `VALIDATION_ERROR`, `INSUFFICIENT_INVENTORY`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` — all before state mutation (`:761-787`).
  - `buildCompostPile`: `NOT_FOUND`, `VALIDATION_ERROR`, `INSUFFICIENT_INVENTORY`, `RECORD_CAP_EXCEEDED` (`:873-886`).
  - `turnCompost`: `NOT_FOUND`, `ALREADY_CONTAINED`, `PREREQUISITE` (7-day cooldown) (`:946-954`).
  - `applyFinishedCompost`: `NOT_FOUND`, `NOT_READY`, `UNKNOWN_FIELD`, `UNSUPPORTED` (before charging/consuming), plus forwarded `applySoilAmendment` codes `OUT_OF_WINDOW`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` (`:993-1007`, `soil-amendments.ts:235-300`).
  - Waste: `wasteCollectionDue`/`collectionMissed` across year rollovers (`waste-system.ts:135-173`), `noticeFineCents` accrues incrementally past deadline (`:432-442`), `deadStockDeadlineHours` severity-scaled (`:379-389`), `pollutionLiabilityCents` nets an optional rider only from persisted rider state (`:929-943`).
- **Engine mutation:** on success only; overflow fine and notices are the intentionally mutating guard paths, both once-keyed. No rejection path posts cash or mints inventory/nutrients. `sell_bulk_lot` refuses a settled lot with `ALREADY_SETTLED` and zero revenue (`tools/registry/manure.ts:66-89`).
- **Scheduler/Night caller:** `advanceWasteNightTick` charges `noticeFineCents` once per due day and posts spill liability capped at `WASTE_NIGHT_LIABILITY_CAP_CENTS` (`waste-system.ts:487-750`); `advanceManureStorageNight` clears overflow marks when freeboard recovers (`manure-storage.ts:618-623`).
- **Persisted state and invariants:** unchanged on failures; invariant hub re-checks each tick (`tick.ts:109-118`). Idempotency at dispatch via call-id fingerprints and cache (`runner/dispatcher.ts:944-1070`).
- **Observation/alert:** specific codes with `enablingTool` hints (`manage_manure`, `collect_waste`, `contain_spill`, `get_waste_status`, `manage_predation`, `file_report`) mapped in `observe-alerts.ts#NOTICE_TOOL_BY_CODE:4512-4520`.
- **Ledger/NAV settlement:** guard fines post to `fines`/`cash` once and never on a rejection; no minting path found.
- **Exact source symbol:** `manure-storage.ts#haulManure`, `#buildCompostPile`, `#turnCompost`, `#applyFinishedCompost` rejection branches; `waste-system.ts#advanceWasteNightTick`, `#noticeFineCents`, `#deadStockDeadlineHours`, `#pollutionLiabilityCents`; `runner/dispatcher.ts#invokeToolCore` validation.
- **Findings:** none specific to recovery; CW-02 is the one case where a *valid* windrow becomes stuck (an `UNSUPPORTED` dead end rather than a recoverable rejection).
