# Stage 4 — Provisional register check

## Documented intent

`lat.md/catalog-domains.md#Registers and realism data`: `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER` tags uncalibrated values and `assertProvisionalCoverage` enforces coverage. The register is meant to make every uncalibrated modeling number auditable.

## Live-caller trace

- `provisional.ts:52 PROVISIONAL_REGISTER` — declared; **zero callers** outside its own module.
- `provisional.ts:899 assertProvisionalCoverage` — **zero callers**.
- `provisional.ts:889 untaggedProvisional` — **zero callers**.
- `provisional.ts:873 assertProvisionalRegister` — **zero callers** (delegates to `assertProvisionalEstimate` at `:839`).

## Probe

`PROVISIONAL_ROWS=87`; `untaggedProvisional(PROVISIONAL_REGISTER, REQUIRED_SOURCE_CONSTANT_IDS)` → `{total:87, tagged:87, untagged:[]}`; `assertProvisionalCoverage(PROVISIONAL_REGISTER, lowIds)` → `PASS`; `assertProvisionalRegister(PROVISIONAL_REGISTER)` → `PASS`. All three helpers were invoked **directly by the probe**, confirming they work but are not wired.

## What works

- Every shipped low-confidence source row has a matching provisional row with owner, issue, tolerance, unit, `sourceId` binding and a `limitation` explaining why it is not verified.
- `assertProvisionalEstimate` (`:839`) enforces non-empty ids/values/owner/issue and a `sourceId === constantId` binding, so the data model is coherent.

## What is broken or missing

- Coverage is self-referential: the "low-confidence id set" fed to the assertion is derived from `SOURCE_REGISTER`, and every one of its 87 rows is `low` and mirrored in `PROVISIONAL_REGISTER`. The check therefore cannot fail on shipped data and would not notice a new untagged constant introduced by an agent.
- No production caller enumerates the constants a run actually reads, so "provisional coverage" has no relationship to a `--seed 1` season.

## Fix

Replace the input set at `provisional.ts:899` with a versioned `RUN_CONSTANT_IDS` enumerated from catalog schemas and code-level price/calibration constants, call `assertProvisionalCoverage` from `loader.ts:286`, and include its result in the register digest and publication evidence.
