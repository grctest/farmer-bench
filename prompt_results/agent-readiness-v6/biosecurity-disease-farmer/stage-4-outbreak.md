# Stage 4 — Outbreak

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/livestock/registry-livestock-followups.ts; schema: pathogen/severity/duration validated against REPORTABLE_PATHOGENS closed set | source-verified |
| Reachable | Partially functional | livestock domain; M/A/E | source-verified |
| Executed | Partially functional | advanceHerdDisease (livestock-disease.ts), advanceAnimalsSeir (livestock-cohorts.ts), orderStandstill/depopulationPlan (livestock-reportable.ts); Night caller: advanceHerdForTick / advanceHerdDetail (livestock-tick.ts, livestock-detail-tick.ts) | source-verified |
| Effective | Partially functional | Seeded infection pressure, severity, quarantine, mortality | source-verified |
| Observable and recoverable | Partially functional | herdDecisionProjection + namedDeadlines; source symbols: tools/livestock/registry-livestock-followups.ts | source-verified |
| Settled and durable | Partially functional | No direct cash; state/invariants: Herd disease + standstill persisted | source-verified |
| Repeatable and economical | Partially functional | Reportable closed set REPORTABLE_PATHOGENS, REPORTABLE_STANDSTILL_DAYS and orderStandstill exist (engine/livestock-reportable.ts); caller severity/duration values are validated. A live outbreak is distinguished from a caller-created order. source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | manage_livestock action=report_disease/reportable_disease/disease_order (M/A/E) | source-verified |
| Exact schema (aliases / required / alternatives) | pathogen/severity/duration validated against REPORTABLE_PATHOGENS closed set | source-verified |
| Registration entry (exactly one) | tools/livestock/registry-livestock-followups.ts | source-verified |
| Availability predicate | livestock domain; M/A/E | source-verified |
| Handler | advanceHerdDisease (livestock-disease.ts), advanceAnimalsSeir (livestock-cohorts.ts), orderStandstill/depopulationPlan (livestock-reportable.ts) | source-verified |
| Engine mutation | Seeded infection pressure, severity, quarantine, mortality | source-verified |
| Scheduler / Night caller | advanceHerdForTick / advanceHerdDetail (livestock-tick.ts, livestock-detail-tick.ts) | source-verified |
| Persisted state and invariants | Herd disease + standstill persisted | source-verified |
| Observation / alert | herdDecisionProjection + namedDeadlines | source-verified |
| Ledger / NAV settlement | No direct cash | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

Reportable closed set REPORTABLE_PATHOGENS, REPORTABLE_STANDSTILL_DAYS and orderStandstill exist (engine/livestock-reportable.ts); caller severity/duration values are validated. A live outbreak is distinguished from a caller-created order. source-verified.

## Findings touching this stage

- **BF-02 [Medium, OPEN]** — Unreported HPAI evasion fine is deferred to a later sale

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
