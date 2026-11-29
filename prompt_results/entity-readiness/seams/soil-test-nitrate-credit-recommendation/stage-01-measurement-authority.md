# Stage 1 — Measurement authority

Verifies that the nitrate value comes from state composites and freshness weighting, never a caller-declared number.

| Claim | Evidence | Class |
|---|---|---|
| Test request is provider-visible | `tools/registry/field-work.ts#fieldWorkToolEntries` `request_soil_test` handler (cost check `:880`, ledger `:887`) | source-verified |
| Result is state-bound and dated | `engine/soil-test.ts#createSoilTestRecord:353-437`, composites from `input.soil` via `measureComposite:757`, `availableAt` via `addSoilTestBusinessDays:399` | source-verified |
| Turnaround gates the read | `#soilTestResultAvailable:440` compared in `observe.ts:742` and `settleSoilTestNitrateCredits:528` | source-verified |
| Freshness and composite weighting | `#soilTestNitrateCredit:471-512`: mean of composite ppm → kg/ha, `0.5 ** (age/30)` under active growth, `null` on invalid analytes | source-verified |
| No caller nitrate value | `SoilTestRecord` has no caller nitrate field; handler never reads a `nitrate` argument (`field-work.ts:911-919`) | source-verified |

**Trace:** `request_soil_test` → `createSoilTestRecord` → `field.soilTests[]` → `soilTestResultAvailable` → `soilTestNitrateCredit`.
**Verdict:** PASS.
