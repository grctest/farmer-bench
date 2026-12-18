# Stage 7 — Observation and alerts (`pit`)

All statements **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|---|
| `manureAlerts` | Fill ≥80% or ≤7 days to full ⇒ `manure:full:*` (high at ≥95%); insufficient freeboard ⇒ `manure:unsafe_freeboard:*`; reconciliation, MMP overdue, windrow cured/turn-due. All carry `enablingTool`. | `manure-storage.ts#manureAlerts` `:1169-1269`. | source-verified | Pass |
| `mmpCadenceView` | Due/overdue years, overdue penalty, `penalizedUnpaidYears`, anniversary day; consumed by alerts and observation. | `manure-storage.ts#mmpCadenceView` `:1290-1360`; `manure-storage.ts:1225-1244`. | source-verified | Pass |
| `wasteCollectionDue` | Read tool discloses due day and its source (`state_last_collection` / `published_interval` / caller) and last pickup stamps. | `tools/registry/operations.ts#get_waste_status` `:74-174`; `waste-system.ts#wasteCollectionDue` `:135-145`. | source-verified | Pass |
| `buildObservation` | `manureReadinessObservation` exposes storage kinds (incl. pit overflow fine), per-facility `capacityKg/levelKg/fillPct/freeboardKg/daysToFull/conditionPct/overflowFineCents/enablingTool`, windrows, mass ledger, applications and MMP cadence with `enablingTool:'get_mmp_status'`. | `engine/observe.ts#manureReadinessObservation` `:3847-3950` (facility block `:3887-3901`). | source-verified | Pass |
| `manage_manure status` | Publishes `dailyGenerationKg` + `nightFillKg` with estimator labels, facilities with `daysToFull`, windrows, haul counters, `mmpCadence`, `turnDue`, alert ids. | `tools/registry/manure-storage.ts:210-259`. | source-verified | Pass |
| Inspection/deadline alerts | Notice codes `MANURE_OVERFLOW`, `MMP_ANNUAL_UPDATE_LATE`, `CONSTRUCTION_REVIEW_*`, `COLLECTION_MISSED`, `SPILL_PENALTY`, `NOTICE_FINE`, `WASTE_INSPECTION`, `DEAD_STOCK_OVERDUE` map to registered enabling tools. | `observe-alerts.ts#NOTICE_TOOL_BY_CODE` `:4512-4521`, `#noticeEnablingTool` `:4562-4581`; `observe-views.ts:5062` spreads `manureAlerts`. | source-verified | Pass |

## Complete trace

- **Public tool / exact schema.** `manage_manure action=status` (schema stage 1, no extra args required), `get_mmp_status` (read, `*`), `get_waste_status` (read, `*`, optional `collectionDay` 1–365), `get_manure_applications` (read). **source-verified.**
- **Registration / availability predicate.** All are admitted registry entries; read tools available in every phase; `manage_manure` in M/A/E. **source-verified.**
- **Handler.** `status` calls `manureAlerts`, `dailyManureKg`, `manureReconciliation`, `daysToFull`, `haulsForYear`, `mmpCadenceView` and returns a labelled projection without mutating state. `get_waste_status` rejects a caller-supplied `day` (`VALIDATION_ERROR`) and derives authority from persisted `lastCollectionDay`. **source-verified.**
- **Engine mutation.** None on read paths. **source-verified.**
- **Scheduler / Night caller.** Alerts are recomputed from persisted state after Night postings (overflow marks, cadence penalty stamps, cured windrows). **source-verified.**
- **Persisted state / invariants.** Read-only; `manureOverflowMarks` and plan/cadence stamps validated at `invariants-extra.ts:1419-1426` and `manure-invariants.ts:128-320`. **source-verified.**
- **Observation / alert.** `noticeEnablingTool` resolves stale or missing `enablingTool` from code; `validateRegisteredToolReference` in `observe.ts:3858-3862` guarantees advertised tool names exist. **source-verified.**
- **Ledger / NAV settlement.** No posting from observation; notices are non-destructive and carry specific codes. **source-verified.**

## Verdict

**Pass.** Capacity, fill, days-to-full, due dates, fines and next enabling tools are disclosed on both the tool surface and `buildObservation`.

## Resolved since prior audit

- **Historical F-02 (Low): "No field-scout read of facility fill or days-to-full" — RESOLVED.** Current source exposes `daysToFull` both in `manage_manure status` (`tools/registry/manure-storage.ts:237`) and in `buildObservation` (`engine/observe.ts:3897`), computed by `manure-storage.ts#daysToFull` (`:703-722`). The prior caveat no longer holds; it is retained only as `historical` context. **source-verified current.**
