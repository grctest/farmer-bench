# Stage 2 - Claim inventory

From a `--seed 1` run, are registry calibration claims actually collected?

## Trace

`buildCalibrationRelease` (`scripts/calibration-report.ts:1286-1288`) builds the claim list as:

- `collectCalibrationClaims(root)` (`:312-394`) - walks catalog JSON files, and for every object with a `provenance` object emits a claim with id `<relative file>:<path>`, source, confidence (defaulting to `low`), optional unit/edition/url/range/test/deviation/reviewer, and an optional `band` parsed from `sourceRecord['band']` (`:366`).
- `collectSourceRegisterClaims()` (`:396-420`) - one claim per `SOURCE_REGISTER` record, id `source-register:<constantId>`, carrying the record's source/confidence/unit/edition/url/range/testId and operator-evidence backing when present.

## What works

- Claims are collected from real catalog data and the canonical source register, not asserted in prose.
- Confidence is defaulted to `low` for unknown values, which fails closed.
- Source-register claims carry edition/url/range/test metadata when the register has it.

## What is broken or missing for an agent

1. **Claims are not tied to a `--seed 1` run.** The inventory is catalog provenance, not the state of a played season; there is no run-derived claim.
2. **The band on a claim is a separate, optional catalog field** parsed at `:366`, not the `CALIBRATION_BANDS` entry for the same source. A claim can carry a wide band (or none) while the acceptance band is narrow.
3. **Metadata gaps are recorded, not enforced** (stage 3).
4. **Claim ids are path-shaped**, so renaming a catalog file changes the claim id without changing the value - no stable source-keyed identity.

## How to fix

- Key claims by `sourceId` (source register constant) and join them to `CALIBRATION_BANDS` by that key.
- Add run-derived claims for values a season observes.
- Treat missing edition/url/test/reviewer as blockers or drop them from the report.

## Evidence class

Source-verified. Runtime not re-probed.
