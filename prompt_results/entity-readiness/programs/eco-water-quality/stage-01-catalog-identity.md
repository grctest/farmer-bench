# Stage 1 — Catalog identity (`eco-water-quality`)

**Bottom line: PASS (source-verified).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | One row `eco-water-quality` in `catalog/data/ecosystem-markets/programs.json`; enrollment/verify/settle/cancel tools are single registry entries. |
| Reachable | PASS | Catalog lookup by `programId` (`advanced-systems.ts:1550-1554`, `programs.ts:793-799`); no placeholder gating. |
| Executed | PASS | `ecosystemPracticeEligible(program, cropId, practice)` (`ecosystem-markets.ts:89-100`) requires exact `nutrient_management` and an eligible crop; `ecosystemEnrollmentRecord` throws otherwise (`:137-141`). |
| Effective | PASS | Row supplies 250¢/acre fee, 3-year contract, 3-year permanence, 900¢/credit, `lb-N-reduced`, `soil_test`/`registry` metadata. |
| Observable | PASS | Enrollment response echoes `record` and `feeCents`; catalog provenance `estimate/low` disclosed in the row. |
| Settled | PASS | Fee posted to ledger on enrollment. |
| Repeatable | NOT PROBED | — |

**Caller-label rejection (source-verified).** A request naming `practice: 'cover_crop'` or `habitat_strip'` against this `programId` is thrown by `ecosystemEnrollmentRecord` and returned as `VALIDATION_ERROR` by both enrollment tools; a non-eligible crop is rejected by the same predicate. The row, not the caller string, is authoritative.

Runtime **not re-probed**.
