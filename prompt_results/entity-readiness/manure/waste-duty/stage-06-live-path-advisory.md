# Stage 6 — Live path versus advisory — Waste duty

Verdict: **Partially functional**. Entity: `waste duty`. All evidence below is **source-verified** against current `src/` unless noted.

## Complete trace and evidence matrix

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Live night | `advanceManureStorageNight` is invoked from `finance-system.ts:147`; `advanceWasteNightTick` from `finance/lending-night.ts:166`; `wasteInspectionOutcome` from `automation.ts:320`; `disposalCompoundingNight` from `finance-system.ts:136`. | source-verified |
| Live handlers | `registerManureFacility`, `haulManure`, `buildCompostPile`, `turnCompost`, `applyFinishedCompost`, `fileManureManagementPlan`, `collect_waste` all mutate state synchronously through named registry handlers. | source-verified |
| Helpers now live | `manureReconciliation` and `manureStorageSafe` have real callers (night sweep, `daysToFull`, `manureAlerts`, registry status, `apply_manure`); the prior 'no callers' premise is resolved. | source-verified |
| Conditional | Pollution rider has no activation tool (M-09); disposal compounding is realism-gated (M-10); owner-hour gate is absent from compost actions (M-07). | source-verified |
| Advisory honesty | `mmpCadenceView` and `manureAlerts` are read-only views; `get_perennial_profiles`-style horizon disclosures are not part of this entity. | source-verified |

## Findings touching this stage

- **M-09 (High, open)** — Pollution-rider liability has no live activation path. Fix: Add an activation tool that persists `riderActive`/`riderCapCents` in the waste seam and pass them from `automation.ts`, or delete the rider from published economics until live.
- **M-10 (Medium, open)** — Expired dead-stock deadline Night poster is realism-gated, not universal. Fix: Either enable disposal compounding in the standard ruleset or document the realism gate in `lat.md/environmental-systems.md` and expose `enableDisposalCompounding` to the agent.

## Source anchors

- `src/farmbench/engine/manure-storage.ts#MANURE_STORAGE_KINDS` (waste duty: 500 (base spill penalty)c fine, per parent facility kindc/kg capacity)
- `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight` / `#haulManure` / `#applyFinishedCompost`
- `src/farmbench/engine/compliance.ts#sweepMmpDeadlines`; `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE`
- `src/farmbench/engine/state/invariants-extra.ts#assertManureStorageState`; `src/farmbench/engine/state/manure-invariants.ts#assertManureManagementPlanState`

Persona and evidence posture: fixed seed `audit-batch-044`, ruleset `standard`, opening state `standard` (two catalog manure facility instances, optional `manureStorage` seam registered by the agent), horizon one 365-day crop year with a second-year replay for durability. All findings below are **source-verified** against the current working tree (HEAD `b22a8a34`, source mtimes 2026-11-28). Dispatcher paths were **not re-probed**: no fixed-seed public-dispatcher probe was authorized. Prior reports in this folder are dated **committed-artifact** evidence (2026-11-27 18:45) used only to preserve finding IDs and suggest probes; they do not establish current status. Success at runtime is never claimed from source alone.
