# Stage 6 — Dating

Question: does information-date arithmetic make result staleness explicit to the agent?

## What works

- `SoilTestNitrateCredit` publishes `ageDays`, `halfLifeDays`, `freshnessFactor` and `creditedKgHa`, so staleness is explicit in the returned value (source-verified, `soil-test.ts` lines 495–527).
- `soilTestAgeDays` uses absolute run days from `InfoDate`-style fields; the settlement stamp carries `settledAt`.
- Reads such as `get_soil_report` gate on availability and report the record's date fields.

## What is broken or missing

- The half-life applies only under active growth; an agent cannot tell from the readout which mode was used to compute `freshnessFactor` (it can infer from `freshnessFactor === 1` with age > 0, which also happens if age is 0). Low.

## Evidence

- Source-verified: `soil-test.ts` lines 453–527.
