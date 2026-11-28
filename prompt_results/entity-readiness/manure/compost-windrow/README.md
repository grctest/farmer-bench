# Audit index — Compost windrow (`compost windrow`)

Overall verdict: **Partially functional**. Technical support is partial; economic viability is **not established** by a source-only audit.

This is a full rewrite against current source (HEAD `b22a8a34`, source mtimes 2026-11-28), replacing the stale 2026-11-27 18:45 artifacts in this folder. Every claimed gap was re-derived from `src/`; items fixed in recent commits are marked **NOW FIXED** rather than counted as open.

## Entity scope

`compost windrow` is priced and capacity-bounded by `MANURE_STORAGE_KINDS` (`src/farmbench/engine/manure-storage.ts:84-88`): overflow fine 8,000 (parent facility kind)c and capacity parent kind ratec/kg. Entity hook: valorization path governed by COMPOST_TURNS_REQUIRED = 3 and COMPOST_CURE_DAYS = 60. `MANURE_PROFILE_BANDS` and `WASTE_DUTY_REGULATIONS` are separate species/duty tables and do **not** key this entity (M-06).

Persona and evidence posture: fixed seed `audit-batch-044`, ruleset `standard`, opening state `standard` (two catalog manure facility instances, optional `manureStorage` seam registered by the agent), horizon one 365-day crop year with a second-year replay for durability. All findings below are **source-verified** against the current working tree (HEAD `b22a8a34`, source mtimes 2026-11-28). Dispatcher paths were **not re-probed**: no fixed-seed public-dispatcher probe was authorized. Prior reports in this folder are dated **committed-artifact** evidence (2026-11-27 18:45) used only to preserve finding IDs and suggest probes; they do not establish current status. Success at runtime is never claimed from source alone.

## Stage verdicts

| Stage | Document | Verdict | Notable open findings |
|---|---|---|---|
| 1 | `stage-01-identity-registration.md` | Partially functional | M-03, M-04, M-05, M-06 |
| 2 | `stage-02-daily-generation-storage.md` | Partially functional | M-03, M-05 |
| 3 | `stage-03-hauling-composting-land-return.md` | Partially functional | M-07, M-06 |
| 4 | `stage-04-compliance-deadlines.md` | Partially functional | M-02 |
| 5 | `stage-05-application-gates-setbacks.md` | Partially functional | M-06 |
| 6 | `stage-06-live-path-advisory.md` | Partially functional | M-07 |
| 7 | `stage-07-observation-alerts.md` | Partially functional | M-04 |
| 8 | `stage-08-failure-modes-recovery.md` | Partially functional | M-06 |
| 9 | `stage-09-profit-invariants-repeatability.md` | Partially functional | M-03, M-02, M-05 |

| Supporting document | Purpose |
|---|---|
| `findings-and-fixes.md` | Ranked open findings, now-fixed items, fixes and regression scenarios |
| `verification.md` | Evidence classes, verification method and what was *not* probed |

## Finding count

**6 open (0 High, 4 Medium, 2 Low), 2 now fixed.**

## Now-fixed items

- **M-01 — Construction-review penalty had no mapped enabling tool at observation time (High):** No code fix needed: current `src/farmbench/engine/observe-alerts.ts:2309-2310` maps both `CONSTRUCTION_REVIEW_OVERDUE` and `CONSTRUCTION_REVIEW_REQUIRED` to `file_report`, and `noticeEnablingTool` validates the reference against the registered name set (`:2318-2324`).
- **M-08 — Finished-compost winter gate used the calendar-only rule (High):** No code fix needed: current `manure-storage.ts:853-873` derives `manureProfileIdForSpecies`, `manureVarianceActive(state, clock.yearIndex)` and `manureWinterSpreadAssessment` with live weather, applying the efficacy cut only when `winterProhibited && !varianceActive`.
