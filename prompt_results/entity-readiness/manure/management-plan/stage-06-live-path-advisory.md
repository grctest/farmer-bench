# Stage 6 — Live path versus advisory — MMP compliance

Verdict: **Fully functional (source-verified)**. All evidence **source-verified** against current `src/`.

## Complete trace and evidence matrix

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Live Night | `advanceManureStorageNight` ← `finance-system.ts:147`; `advanceWasteNightTick` ← `finance/lending-night.ts:166`; `wasteInspectionOutcome` ← `automation.ts:320`; `disposalCompoundingNight` ← `finance-system.ts:136`. | source-verified |
| Live handlers | `registerManureFacility`, `haulManure`, `buildCompostPile`, `turnCompost`, `applyFinishedCompost`, `fileManureManagementPlan`, `collect_waste` mutate state synchronously via named registry handlers. | source-verified |
| Helpers now live | `manureReconciliation` (`:511,630`) and `manureStorageSafe` (`:1061`) have real callers — prior 'no callers' premise resolved. | source-verified |
| Live status | `manureManagementStatus` (`manure-management.ts:107-216`) returns `classification: 'mmp_required'|'safo_exempt'` with filing/annual-update status; fee quotes use state-derived AU. | source-verified |
| Conditional paths | Pollution rider has no activation tool (M-09, waste-duty entity); disposal compounding realism-gated (M-10, waste-duty entity). Not defects in this entity's core loop. | source-verified |
| Advisory honesty | `mmpCadenceView` (`:1139-1212`) and `manureAlerts` are read-only views; fee collection is labelled `implemented_provisional_simulation_only` (`manure-management.ts:202`). | source-verified |
| Recoverable | All conditional gaps are disclosed rather than silent. | source-verified |

## Findings touching this stage

None specific to this entity. M-09/M-10 are scoped to the waste-duty entity.

## Source anchors

`manure-management.ts#manureManagementStatus`; `manure-storage.ts#advanceManureStorageNight`, `#mmpCadenceView`; `automation.ts:320`; `finance/lending-night.ts:166`.

Persona/evidence: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `waste-system.ts#manureStorageSafe`, `manure-storage.ts#manureReconciliation (both live)`. No dispatcher probe, live provider, `bun test` or full suite was run.
