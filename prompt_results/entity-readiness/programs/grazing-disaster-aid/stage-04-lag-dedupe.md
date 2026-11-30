# Stage 4 — Lag and dedupe (`grazing_disaster`)

**Bottom line: PASS with GD-01.**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | `disasterAidDedupeKey` (`disaster-aid.ts tool:70-78`), response fields `dedupeKey`, `dueDay`, `dueYearIndex`, `lagDays` (`:251-268`). |
| Reachable | PASS | Dedupe checked after eligibility and prerequisites (`:164-204`). |
| Executed | PASS | `evaluateDisasterAid` returns `dueDay = min(365, reportedDay + 45)` (`engine/disaster-aid.ts:276`); tool schedules `grant_payment` (`:236-248`). |
| Effective | PASS | `grantReceiptsNight` posts the receivable on the due day once and removes the item (`finance/transfers-night.ts:212-264`). |
| Observable | PASS | `ALREADY_FILED` on repeat (`:198-204`). |
| Settled | PASS | Once-only settlement. |
| Repeatable | NOT PROBED | New year → new dedupe key. |

**Caveat (GD-01).** `apply_grant` computes its own 45-day due day (`programs.ts:350-353`) with event-free eligibility and only program-id stacking dedupe, so lag/dedupe parity holds on the event-linked path, not uniformly across both definitions.

Runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **lag dedupe**, the current source is partially functional: `engine/programs.ts#evaluateExtendedProgram/#apply_grant`, `tools/registry/disaster-aid.ts#disasterAidDedupeKey`, `engine/emergency-response.ts#REPLANT_SEED_UNITS/#REPLANT_YIELD_FACTOR`, `engine/water-operations.ts#applyReplantFieldCompletion`, `engine/finance/transfers-night.ts#grantReceiptsNight`. The open item on this stage is GD-01 (`apply_grant` is a second, ungated grazing-aid authority) GD-04 (No double-recovery cap against feed aid or insurance). No runtime provider or full test suite was run.
