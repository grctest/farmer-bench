# Stage 03 — Acreage, deadlines and records — FSA ARC/PLC

**Stage verdict:** PASS (source-verified)

Enrolment day 30, acreage-report day 137, payment day 215 and the 5% spot tolerance are enforced through real tools.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Deadline constants | `engine/programs.ts#FSA_ENROLMENT_DEADLINE_DAY / FSA_ACREAGE_REPORT_DEADLINE_DAY / FSA_PAYMENT_DAY` | source-verified | PASS — 30/137/215. |
| Spot tolerance | `engine/programs.ts#FSA_ACREAGE_SPOT_TOLERANCE_PCT` | source-verified | PASS — 5%. |
| Acreage tool | `tools/registry/programs.ts#file_acreage_report` | source-verified | PASS — records filed acres. |
| Missed deadline | `tools/registry/programs.ts:605-621` | source-verified | PASS — DEADLINE_PASSED, non-destructive. |

## Complete trace

1. Public tools: `apply_grant`, `file_acreage_report`, `close_program_documents`.
2. Handlers return specific codes with enabling tools on missing prerequisites.
3. Engine: acreage report keyed by year/crop; spot check `acreageSpotCheck` uses 5% tolerance.
4. Night: payment day 215 uses the persisted filed report.
5. Observation: `get_programs` publishes each deadline with its enabling tool.
6. Persistence: keys survive ticks and year boundaries.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: none. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.
