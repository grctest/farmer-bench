# Stage 3: Public view versus real slots

This document audits the **public view versus real slots** stage of the entity against current source. Every trace row is a direct read of the current tree; no runtime claim is made.

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

## End-to-end trace (current source)

| Trace field | Current source value | Evidence |
|---|---|---|
| Public rows | `publicCompetitorRows:232-237` returns a shallow copy of persisted competitors (no private seed/state) | source-verified |
| Physical slots | `elevatorSlots:104-137` uses only `catalog.competitors[0]` (NH-02); `bookedUnits` from `competitorBookedUnits:28-33` | source-verified |
| Summary | `competitorArenaSummary:245-285` publishes `contractorSource` and aggregated capacity | source-verified |
| Removal | Farm deliveries decrement `farmBookedUnits` on the same slot id (`logistics.ts`); no double-booking of that field | source-verified |

## Gate assessment

Observable: public rows redact private state; physical slots are real and farm bookings are persisted. Gate failure: only the first competitor occupies slots while the summary aggregates all four (NH-02).

**Stage verdict:** Partially functional

## Evidence matrix

| Claim | Symbol / artifact | Class |
|---|---|---|
| Public rows | `publicCompetitorRows:232-237` | source-verified |
| Physical slots | `elevatorSlots:104-137` | source-verified |
| Summary | `competitorArenaSummary:245-285` | source-verified |
| Removal | `farmBookedUnits` | source-verified |

## Findings raised by this stage

NH-02
