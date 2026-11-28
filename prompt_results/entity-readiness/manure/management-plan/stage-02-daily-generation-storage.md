# Stage 2 — Daily generation and storage dynamics — MMP compliance

Verdict: **Partially functional**. Entity: `manure management plan`. All evidence below is **source-verified** against current `src/` unless noted.

## Complete trace and evidence matrix

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Executed | `advanceManureStorageNight` (`manure-storage.ts:449-550`) is live: called from `finance-system.ts:147` inside the Night composer, after all other night transforms. | source-verified |
| Engine mutation | Fill uses the single herd-authoritative delta `manureReconciliation(state).fillKg / facilities.length` (`:459-462`), not a second per-head estimate; `appliedTodayKg` draws down records not stamped `storageDrawn` (`:429-447`). | source-verified |
| Effective | Overflow charges the **state-derived** `MANURE_STORAGE_KINDS[kind].overflowFineCents` for manure management plan = 18,000 (largest storage kind)c (`:466-494`), emits one dated `MANURE_OVERFLOW` notice per facility and clamps level to capacity. | source-verified |
| Persisted | Writes `manureStorageLastHerdKg` (`:543-549`) so the next night's fill delta is measured against the same authority; survives tick and year boundary because it lives in `extendedSystems`. | source-verified |
| Observation | `daysToFull` (`:552-567`) and `manureAlerts` near-full/unsafe-freeboard alerts disclose fill and the `manage_manure` enabling tool. | source-verified |
| Invariant | `assertManureStorageState` bounds level between 0 and capacity and validates `manureStorageLastHerdKg ≥ 0` (`invariants-extra.ts:1139-1164`). | source-verified |
| Guardrail | The prompt's claim that `manureReconciliation`/`manureStorageSafe` have no production callers is **resolved**: both are called by the Night sweep, `daysToFull`, `manureAlerts` and the registry status path. | source-verified |

## Findings touching this stage

- **M-03 (Medium, open)** — Facility condition never decays; NAV carries full registration cost indefinitely. Fix: Add a bounded condition decay for `manureStorage.facilities` in a Night pass, or document the no-wear policy and lock the NAV basis explicitly in `lat.md/environmental-systems.md`.
- **M-05 (Low, open)** — Storage invariant hardcodes facility/windrow/haul caps. Fix: Import the named constants into `invariants-extra.ts` and add a bounded feedstock-vs-facility mass-reconciliation check.

## Source anchors

- `src/farmbench/engine/manure-storage.ts#MANURE_STORAGE_KINDS` (manure management plan: 18,000 (largest storage kind)c fine, per parent facility kindc/kg capacity)
- `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight` / `#haulManure` / `#applyFinishedCompost`
- `src/farmbench/engine/compliance.ts#sweepMmpDeadlines`; `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE`
- `src/farmbench/engine/state/invariants-extra.ts#assertManureStorageState`; `src/farmbench/engine/state/manure-invariants.ts#assertManureManagementPlanState`

Persona and evidence posture: fixed seed `audit-batch-044`, ruleset `standard`, opening state `standard` (two catalog manure facility instances, optional `manureStorage` seam registered by the agent), horizon one 365-day crop year with a second-year replay for durability. All findings below are **source-verified** against the current working tree (HEAD `b22a8a34`, source mtimes 2026-11-28). Dispatcher paths were **not re-probed**: no fixed-seed public-dispatcher probe was authorized. Prior reports in this folder are dated **committed-artifact** evidence (2026-11-27 18:45) used only to preserve finding IDs and suggest probes; they do not establish current status. Success at runtime is never claimed from source alone.
