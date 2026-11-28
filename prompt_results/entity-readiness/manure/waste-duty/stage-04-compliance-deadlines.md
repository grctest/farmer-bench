# Stage 4 — Compliance and deadlines — Waste duty

Verdict: **Partially functional**. Entity: `waste duty`. All evidence below is **source-verified** against current `src/` unless noted.

## Complete trace and evidence matrix

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Exposed | `file_report` with `report_type: mmp` and `get_mmp_status` (`tools/registry/compliance.ts:455,665`); waste duties are read by `get_waste_status` (`tools/registry/operations.ts:71`) with `collect_waste`/`contain_spill` as enabling tools (`observe-alerts.ts:2311-2312`). | source-verified |
| Constants | `MMP_ANIMAL_UNIT_THRESHOLD = 500`, `MMP_INITIAL_FILING_FEE_CENTS = 25,000`, annual 15c/AU with min 1,500c / cap 50,000c, `MMP_LATE_PENALTY_PCT = 0.1` (cap 45,000c), `CONSTRUCTION_REVIEW_AU_THRESHOLD = 1,000`, `CONSTRUCTION_REVIEW_PENALTY_CENTS = 25,000`, `MMP_RECORD_RETENTION_YEARS = 5`. | source-verified |
| Executed | `sweepMmpDeadlines` (`compliance.ts:570-719`) posts each late-year penalty once via `MMP_PENALTY_PREFIX` markers and the construction-review fine once via `CONSTRUCTION_REVIEW_PENALIZED_KEY`. | source-verified |
| Specific notice | Overdue review emits a dated `CONSTRUCTION_REVIEW_OVERDUE` notice with the 25,000c amount (`:688-694`); required review emits `CONSTRUCTION_REVIEW_REQUIRED` (`:705-711`). | source-verified |
| Recoverable | `noticeEnablingTool` maps both review codes to `file_report` (`observe-alerts.ts:2309-2310,2318-2324`) — the prior M-01 gap is fixed. | source-verified |
| Waste duties | `advanceWasteNightTick` (`waste-system.ts:346-500`) posts one `COLLECTION_MISSED` per year and one spill/notice fine via markers; collection cadence 7 days, notice 14 days, dead stock 24-72 h, base spill 500c. | source-verified |
| Settlement | Fines debit `fines` and credit `cash` through `postLedgerEntry`; no invoice or receivable is left dangling. | source-verified |

## Findings touching this stage

- **M-02 (Medium, open)** — MMP filing invariant can reject a storage-driven filing with no catalog facility instances. Fix: Derive `facilityInstanceIds` from the same AU authority (add a synthetic storage row such as `storage:<facilityId>` when capacity comes only from `manureStorageAnimalUnits`), or relax the invariant when storage AU is the sole contributor.
- **M-09 (High, open)** — Pollution-rider liability has no live activation path. Fix: Add an activation tool that persists `riderActive`/`riderCapCents` in the waste seam and pass them from `automation.ts`, or delete the rider from published economics until live.
- **M-10 (Medium, open)** — Expired dead-stock deadline Night poster is realism-gated, not universal. Fix: Either enable disposal compounding in the standard ruleset or document the realism gate in `lat.md/environmental-systems.md` and expose `enableDisposalCompounding` to the agent.

### Now fixed

- **M-01 (was High)** — Construction-review penalty had no mapped enabling tool at observation time. No code fix needed: current `src/farmbench/engine/observe-alerts.ts:2309-2310` maps both `CONSTRUCTION_REVIEW_OVERDUE` and `CONSTRUCTION_REVIEW_REQUIRED` to `file_report`, and `noticeEnablingTool` validates the reference against the registered name set (`:2318-2324`).

## Source anchors

- `src/farmbench/engine/manure-storage.ts#MANURE_STORAGE_KINDS` (waste duty: 500 (base spill penalty)c fine, per parent facility kindc/kg capacity)
- `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight` / `#haulManure` / `#applyFinishedCompost`
- `src/farmbench/engine/compliance.ts#sweepMmpDeadlines`; `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE`
- `src/farmbench/engine/state/invariants-extra.ts#assertManureStorageState`; `src/farmbench/engine/state/manure-invariants.ts#assertManureManagementPlanState`

Persona and evidence posture: fixed seed `audit-batch-044`, ruleset `standard`, opening state `standard` (two catalog manure facility instances, optional `manureStorage` seam registered by the agent), horizon one 365-day crop year with a second-year replay for durability. All findings below are **source-verified** against the current working tree (HEAD `b22a8a34`, source mtimes 2026-11-28). Dispatcher paths were **not re-probed**: no fixed-seed public-dispatcher probe was authorized. Prior reports in this folder are dated **committed-artifact** evidence (2026-11-27 18:45) used only to preserve finding IDs and suggest probes; they do not establish current status. Success at runtime is never claimed from source alone.
