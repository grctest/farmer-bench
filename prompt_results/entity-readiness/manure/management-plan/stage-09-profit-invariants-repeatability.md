# Stage 9 — Profit, invariants and repeatability — MMP compliance

Verdict: **Partially functional**. Entity: `manure management plan`. All evidence below is **source-verified** against current `src/` unless noted.

## Complete trace and evidence matrix

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Mass balance | Herd delta is the single fill authority; synchronous draws are stamped `storageDrawn` so Night drawdown cannot double-debit (`manure-storage.ts:429-447,459-462`). | source-verified |
| Cash | Registration, haul, overflow, MMP and waste fines each post exactly once through `postLedgerEntry`; `finance.cashCents` is recomputed from the ledger. | source-verified |
| Invariants | `assertStateInvariants` (`invariants.ts:80-180`) calls `assertManureStorageState` (`:175`) and `assertManureManagementPlanState` (`:467`); caps are hardcoded (M-02, M-05). | source-verified |
| Year boundary | Facility level, last-herd snapshot, hauls and filings persist in `extendedSystems`; `haulsForYear` resets the seasonal cap by `yearIndex`. | source-verified |
| NAV | No facility-condition decay and no facility structure is added to `computeNav`; the prompt's NAV-bearing premise is unsupported (M-03). | source-verified |
| Economics | Technical support: partial (loop live, gaps above). Economic viability: **not established** — facility cost, freight, fees and fines are source-derived, but no fixed-seed 365-day run was authorized, so no profit claim is made. | source-verified (arithmetic) |

## Findings touching this stage

- **M-03 (Medium, open)** — Facility condition never decays; NAV carries full registration cost indefinitely. Fix: Add a bounded condition decay for `manureStorage.facilities` in a Night pass, or document the no-wear policy and lock the NAV basis explicitly in `lat.md/environmental-systems.md`.
- **M-02 (Medium, open)** — MMP filing invariant can reject a storage-driven filing with no catalog facility instances. Fix: Derive `facilityInstanceIds` from the same AU authority (add a synthetic storage row such as `storage:<facilityId>` when capacity comes only from `manureStorageAnimalUnits`), or relax the invariant when storage AU is the sole contributor.
- **M-05 (Low, open)** — Storage invariant hardcodes facility/windrow/haul caps. Fix: Import the named constants into `invariants-extra.ts` and add a bounded feedstock-vs-facility mass-reconciliation check.

## Source anchors

- `src/farmbench/engine/manure-storage.ts#MANURE_STORAGE_KINDS` (manure management plan: 18,000 (largest storage kind)c fine, per parent facility kindc/kg capacity)
- `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight` / `#haulManure` / `#applyFinishedCompost`
- `src/farmbench/engine/compliance.ts#sweepMmpDeadlines`; `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE`
- `src/farmbench/engine/state/invariants-extra.ts#assertManureStorageState`; `src/farmbench/engine/state/manure-invariants.ts#assertManureManagementPlanState`

Persona and evidence posture: fixed seed `audit-batch-044`, ruleset `standard`, opening state `standard` (two catalog manure facility instances, optional `manureStorage` seam registered by the agent), horizon one 365-day crop year with a second-year replay for durability. All findings below are **source-verified** against the current working tree (HEAD `b22a8a34`, source mtimes 2026-11-28). Dispatcher paths were **not re-probed**: no fixed-seed public-dispatcher probe was authorized. Prior reports in this folder are dated **committed-artifact** evidence (2026-11-27 18:45) used only to preserve finding IDs and suggest probes; they do not establish current status. Success at runtime is never claimed from source alone.
