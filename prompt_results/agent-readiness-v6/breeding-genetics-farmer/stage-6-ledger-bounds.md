# Stage 6 — Ledger bounds — breeding and genetics farmer

**Stage verdict: Fully functional by source.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `get_genetics cursor=... limit=...` | cursor/limit | advancedSystemsToolEntries | `appendGeneticsRecord` bounded by `GENETICS_LEDGER_CAP` with stable animal/parent ids | offspring records at birth persist across years | paged reads | source-verified |

## Complete trace

`GENETICS_LEDGER_CAP` bounds the ledger and archival order is stable; `ensureIndividuals` and `expressEpd` keep ids and EPDs consistent, offspring are created at birth, and duplicate records are rejected. Continued recording on large herds is bounded rather than unbounded. No finding.
