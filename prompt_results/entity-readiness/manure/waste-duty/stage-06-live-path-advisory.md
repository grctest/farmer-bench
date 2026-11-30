# Stage 6 — Live path versus advisory — Waste duty

Verdict: **Partially functional**. All evidence **source-verified** against current `src/`.

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Live Night | `advanceWasteNightTick` ← `finance/lending-night.ts:166`; `wasteInspectionOutcome` ← `automation.ts:320`; `disposalCompoundingNight` ← `finance-system.ts:136`; `advanceManureStorageNight` ← `finance-system.ts:147`. | source-verified |
| Live handlers | `registerManureFacility`, `haulManure`, `buildCompostPile`, `turnCompost`, `applyFinishedCompost`, `fileManureManagementPlan`, `collect_waste` mutate state synchronously. | source-verified |
| Helpers now live | `manureReconciliation` (`:511,630`), `manureStorageSafe` (`:1061`) have real callers. | source-verified |
| Conditional | Rider never activated (M-09); dead-stock compounding realism-gated (M-10). These are advertised-but-dead/partial paths under `standard`. | source-verified |
| Advisory honesty | `mmpCadenceView`/`manureAlerts` are read-only; duty liability math is executed by `automation.ts` but without rider args. | source-verified |
| Recoverable | Conditional gaps are disclosed; base penalties always post. | source-verified |

Findings: **M-09** (High), **M-10** (Medium). Anchors: `waste-system.ts#advanceWasteNightTick`, `#wasteInspectionOutcome`; `automation.ts:320-327`; `finance/lending-night.ts:166`.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `waste-system.ts#manureStorageSafe`, `manure-storage.ts#manureReconciliation (both live)`. No dispatcher probe, live provider, `bun test` or full suite was run.
