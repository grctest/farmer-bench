# Stage 6 — Observation and alerts (`organic_transitional` re-run)

**Stage verdict:** Partially functional — `get_certifications` is authoritative; compact observation uses a bare-counter rule.

**Persona / evidence record.** Fixed seed `rerun-b013-fixed-seed` (recorded only; no public-dispatcher probe, `bun test`, full check chain or live model provider), ruleset `standard` (`catalog/data/run-modes/modes.json`), opening scenario `standard` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), horizon 365 days (yearIndex 0, days 1–365). Source-first; prior reports used only for finding-ID continuity.

**source-verified** = current `src/`/`lat.md/` direct read; **committed-artifact** = shipped catalog/register/report row as dated evidence only; **runtime-probed** = executed fixed-seed dispatcher probe (none in this re-run); **historical** = superseded prior claim.

## Complete trace (tool → handler → engine → settlement)

| Gate | Current reality | Evidence class |
|---|---|---|
| Exposed | `get_certifications` phase `*` read-only (`certification.ts:337-345`). | source-verified |
| Reachable | No prerequisites; available in all phases. | source-verified |
| Executed | `buildObservation` sales slice maps applications (`observe-views.ts:642-666`). | source-verified |
| Effective | Status is clock-derived (`certificationStatusFromState:104-130`), so lapse/suspension reads cannot go stale. | source-verified |
| Observable | Status tool publishes terms, daysRemaining, expectedRecords, recordsComplete, audit history, enablingTool (`certification.ts:371-429`). | source-verified |
| Settled | Read-only; no settlement effect. | source-verified |
| Repeatable | Both surfaces are deterministic from state; they disagree only on the records rule. | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Status |
|---|---|---|---|
| Status/due dates/acres/crops/next tool | `certification.ts:371-429` | source-verified | Reproduces |
| No dated payment day | `resolveCertificationSale:884-1048` | source-verified | Sale-time premium, not a payment date |
| Sales-view recordsComplete rule | `observe-views.ts:650-651` | source-verified | Drift — CER-01 |
| Status view recordsComplete rule | `certification.ts:406-410` | source-verified | Authoritative |

## Analysis

The next enabling tool is `log_certification_record` when a certified application lacks records and `get_certifications` otherwise (`certification.ts:418-427`). The sales slice repeats that hint from the bare counter instead of the authoritative gate.

## Findings carried by this stage

CER-01
