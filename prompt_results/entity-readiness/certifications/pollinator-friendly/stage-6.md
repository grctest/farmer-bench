# Stage 6: Observation and alerts

This document audits the **observation and alerts** stage of the entity against current source. Every trace row is a direct read of the current tree; no runtime claim is made.

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

## End-to-end trace (current source)

| Trace field | Current source value | Evidence |
|---|---|---|
| Observation slice | `credentials.certifications` typed at `observe.ts:1538-1572`, built at `observe-views.ts:918-1016` with status, `expectedRecords`, `recordsComplete`, crops, `enablingTool` | source-verified |
| Record hint | `observe-views.ts:938-940` names `log_certification_record` when not complete | source-verified |
| Alerts | `observe-alerts.ts:554-574` expiry/reinstatement; `:825-839` record hint for transition profiles | source-verified |
| Status read | `get_certifications` `certification.ts:371-435` publishes per-application `expectedRecords`, `recordsComplete`, `lastAuditSkipped` | source-verified |
| Divergence | Observation `recordsComplete` rule differs from engine authority (PF-N3) | source-verified |

## Gate assessment

Observable: both compact observation and `get_certifications` disclose status, records, next tool and (in the read tool) expected records. Gate failure: observation's completion rule diverges from the engine authority (PF-N3). No payment day exists by design.

**Stage verdict:** Partially functional

## Evidence matrix

| Claim | Symbol / artifact | Class |
|---|---|---|
| Observation slice | `credentials.certifications` | source-verified |
| Record hint | `observe-views.ts:938-940` | source-verified |
| Alerts | `observe-alerts.ts:554-574` | source-verified |
| Status read | `get_certifications` | source-verified |
| Divergence | `recordsComplete` | source-verified |

## Findings raised by this stage

PF-N3
