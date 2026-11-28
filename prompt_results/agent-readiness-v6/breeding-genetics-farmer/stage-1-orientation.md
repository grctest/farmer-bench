# Stage 1 — Orientation — breeding and genetics farmer

**Stage verdict: Fully functional by source.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `get_genetics` | phase `*`, cursor/limit | advancedSystemsToolEntries | reads bounded genetics ledger | none | EPDs, pedigree depth, selection goals, paging | source-verified |
| `get_herd_status`, `get_advanced_reproduction_status` | phase `*`, read-only | livestock + advanced-reproduction registries | reads breeding and protocol state | none | inbreeding, replacement pressure, protocols/transfers | source-verified |

## Complete trace

Genetics, herd and advanced-reproduction reads are single registered tools with bounded paging. Caller candidate overrides are hypothetical-only (`ledgerBreedingCandidates`), so recommendations do not mutate breeding state. The only orientation defect is alert metadata (BG-16).

## Findings raised in this stage

- **BG-16 (Low) — timed-AI alerts omit the resolving tool.**
