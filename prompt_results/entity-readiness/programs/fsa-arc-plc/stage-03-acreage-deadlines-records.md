# Stage 3 — Acreage, deadlines and records

Verifies days 30/137/215 and the 5% tolerance are enforced with non-destructive misses.

| Claim | Evidence | Class |
|---|---|---|
| Deadline constants | `engine/programs.ts:119-123` (30, 137, 215) | source-verified |
| Acreage report keyed | `acreageReportKey`/`parseAcreageReportKey`/`acreageReportDayFor` (`:714-799`); filed via `apply_grant`/`file_acreage_report` | source-verified |
| Timeliness gate | `acreageReportTimely:802-811` used by `postFsaArcPlc:1243-1259` → `ACREAGE_REPORT_LATE` notice | source-verified |
| Spot tolerance 5% | `FSA_ACREAGE_SPOT_TOLERANCE_PCT:674`, `acreageSpotCheck:1399-1447` (`FILED_EXCEEDS_PLANTED`/`PLANTED_ACRES_MISMATCH`) | source-verified |
| Missed deadline non-destructive | `DEADLINE_PASSED`/`PROGRAM_CONFLICT` return unchanged state | source-verified |

**Trace:** `apply_grant` → applications/funds → `postFsaArcPlc` at 215 → notice or payment; a miss never posts cash.
**Verdict:** PASS.
