# Stage 2 — Testing

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry/observability.ts#observabilityToolEntries; schema: field_id/fieldId, sampling_mode standard/precision_grid, optional zone_id | source-verified |
| Reachable | Partially functional | *; M/A/E mutation | source-verified |
| Executed | Partially functional | SOIL_TEST_COST_CENTS_PER_COMPOSITE, createSoilTestRecord, soilTestResultAvailable, soilTestTurnaroundDays, addSoilTestBusinessDays, assessSoilTestSamplingConditions, interpolateSoilTestIdw (engine/soil-test.ts); Night caller: Night turnaround via clock | source-verified |
| Effective | Partially functional | Composite cost, sampling conditions, seeded results, 1-3 business-day turnaround, nitrate credit, zone/prescription creation | source-verified |
| Observable and recoverable | Partially functional | Observed deadlines/results; source symbols: tools/registry/observability.ts#observabilityToolEntries | source-verified |
| Settled and durable | Partially functional | Ledger cost posting; state/invariants: Test record seam persisted | source-verified |
| Repeatable and economical | Partially functional | All named soil-test helpers exist with completed-result gating; nitrate credit timing uses business-day arithmetic. source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | soil_test (*; mutation blocked in non-interactive Night) | source-verified |
| Exact schema (aliases / required / alternatives) | field_id/fieldId, sampling_mode standard/precision_grid, optional zone_id | source-verified |
| Registration entry (exactly one) | tools/registry/observability.ts#observabilityToolEntries | source-verified |
| Availability predicate | *; M/A/E mutation | source-verified |
| Handler | SOIL_TEST_COST_CENTS_PER_COMPOSITE, createSoilTestRecord, soilTestResultAvailable, soilTestTurnaroundDays, addSoilTestBusinessDays, assessSoilTestSamplingConditions, interpolateSoilTestIdw (engine/soil-test.ts) | source-verified |
| Engine mutation | Composite cost, sampling conditions, seeded results, 1-3 business-day turnaround, nitrate credit, zone/prescription creation | source-verified |
| Scheduler / Night caller | Night turnaround via clock | source-verified |
| Persisted state and invariants | Test record seam persisted | source-verified |
| Observation / alert | Observed deadlines/results | source-verified |
| Ledger / NAV settlement | Ledger cost posting | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

All named soil-test helpers exist with completed-result gating; nitrate credit timing uses business-day arithmetic. source-verified.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
