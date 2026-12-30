# Stage 6 — Live path versus advisory

_Evidence as of 2026-12-29. Seed `compost-windrow-audit-2026`, ruleset `standard`, standard opening (60 layers, Home Place 40 ac), horizon 365 days. Source-only; no runtime probe._

## Verdict

**Fully functional (source-verified).** The live path is real: `buildCompostPile`, `turnCompost` and `applyFinishedCompost` are all reachable from `manage_manure` and all mutate persisted state; `applyFinishedCompost` genuinely calls `soil-amendments.ts#applySoilAmendment` and the result is consumed by the ledger, the field amendment record, and the crop-uptake factors. The previously-flagged guardrail helpers (`manureStorageSafe`, `manureReconciliation`) now have live callers, and no compost helper exists only as a re-export.

## Evidence matrix

| Gate | Status | Evidence (class) |
|---|---|---|
| `buildCompostPile` live | Pass | invoked by `manage_manure action=pile` (`registry/manure-storage.ts:305-325`); mutates `windrows`, draws storage, removes pool mass (`manure-storage.ts:856-928`) — source-verified |
| `turnCompost` live | Pass | invoked by `manage_manure action=turn` (`registry/manure-storage.ts:326-346`); mutates `turnCount`, `lastTurnDay/YearIndex`, `labourHours` (`manure-storage.ts:930-977`) — source-verified |
| `applyFinishedCompost` → `applySoilAmendment` live | Pass | `applyFinishedCompost` calls `applySoilAmendment(state, fieldId, 'compost', clock)` and uses its `state`/`costCents` (`manure-storage.ts:1000`, `:1128`); `applySoilAmendment` (`soil-amendments.ts:222`) posts a ledger entry and writes a dated amendment record — source-verified |
| Cured-composition reaches observation and economy | Pass | windrow removal + amendment record + `amendmentUptakeFactor`/`amendmentWaterFactor`/`amendmentNitrogenCredit` read by `agronomy.ts` / `crop-nutrients.ts` — source-verified |
| `manureStorageSafe` has live callers | Pass | `manureAlerts` freeboard branch (`manure-storage.ts:1196-1207`) and the `apply_manure` spine (`tools/registry/manure.ts:616-628`) — source-verified |
| `manureReconciliation` has live callers | Pass | `advanceManureStorageNight` fill authority (`manure-storage.ts:560`), `manureAlerts` (`:1210-1219`), `status` (`registry/manure-storage.ts:246-247`), `manureReadiness` — source-verified |
| `mmpCadenceStatus` is live | Pass | called by `manureManagementStatus` (`manure-management.ts:269`) and published as `annualUpdateCadence`; the settlement authority remains `mmpCadenceView`/`sweepMmpDeadlines` — source-verified |
| No advisory-only duplicate of the compost state | Pass | `observe.ts:5392-5414` projects persisted `windrow` fields only; no shadow ledger — source-verified |
| Crop-side consumption of the amendment is live | Pass | `amendmentNitrogenCredit` returns the profile credit for active records (`soil-amendments.ts:509-520`); `agronomy.ts` multiplies `amendmentUptakeFactor` — source-verified |
| `applyFinishedCompost` result is not silently dropped | Pass | handler returns `{ id }` plus cost/nutrients/efficacy in the engine result; the amendment cost and `applied.state` are committed — source-verified |

## Complete trace

- **Public tool / action and exact schema:** `manage_manure` actions `pile`, `turn`, `apply` (`registry/manure-storage.ts:122-190`); `apply_soil_amendment` also exposed separately (`registry/soil-amendments.ts`).
- **Registration and availability predicate:** `manage_manure` phase `M/A/E`, no state predicate; `apply` requires a cured windrow.
- **Handler:** `manureStorageToolEntries` (`registry/manure-storage.ts:294-380`).
- **Engine mutation:** `buildCompostPile` (`manure-storage.ts:856`), `turnCompost` (`:930`), `applyFinishedCompost` (`:979`), `advanceManureStorageNight` cure (`:556`).
- **Scheduler / Night caller:** cure via `finance-system.ts:184`; no separate scheduler caller for the compost state itself.
- **Persisted state and invariants:** `manureStorage.windrows` / `massLedger`; `field.amendments[]`; `field.soil`; invariants `assertManureStorageState` + `assertManureStorageMassConservation` run on the committed result (`dispatcher.ts:1660`).
- **Observation / alert:** `manureAlerts` (`cured`, `turn_due`), `manureReadiness.windrows`, `amendmentAlerts`.
- **Ledger / NAV settlement:** soil-amendment entry, cure labour entry, `manureFacilityNavValueCents` in structures NAV.
- **Exact source symbols:** `buildCompostPile`, `turnCompost`, `applyFinishedCompost`, `applySoilAmendment`, `manureStorageSafe`, `manureReconciliation`, `mmpCadenceStatus`.
- **Evidence class:** source-verified; committed tests exercise build → turn ×3 → cure → apply end to end (`tests/unit/engine/manure-storage.test.ts`).

## Findings referenced

None (the stage-3/5 defects are about gate quality, not about advisory-versus-live separation).

## What would change the verdict

No change needed.
