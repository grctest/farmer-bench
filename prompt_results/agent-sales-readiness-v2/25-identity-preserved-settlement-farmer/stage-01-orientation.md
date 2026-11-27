# Stage 1: Orientation — contract terms, gates and sample status

**Auditor question.** Does buildObservation show specialty contract terms, identity gates and sample status before sale?

## Design claim

The agent needs programme terms, gate outcomes and lot identity before settling.

## Source-verified evidence

`engine/observe.ts#SalesObservation#credentials` (`:1533-1540`) carries `identityPreserved[]` with `lotId`, `programmeId`, `premiumCentsPerBu` and `enablingTool`; `engine/observe-views.ts:907+` also builds the credentials slice. `tools/registry/markets-specialty.ts` exposes `get_specialty_terms`, `file_specialty_document`, `sample_lot`, `record_isolation`, `sign_specialty_contract` and `settle_specialty_contract` (`:400,588,653,726,793,839`), all registered in `tools/registry.ts:163`.

## Runtime / artifact evidence

**Runtime probe (source-verified, executed).** The workspace 9p mount returned `EIO` for direct `bun` reads, so the CLI was executed from a byte-identical local snapshot of `src/` at `/tmp/opencode/runroot`: `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1`. Result: 1,460 ticks, `finalHash=6049230ff66fb467ed694b3c149b15d8b68b40e8b298e454dd4e36785cc2ce8b`, `navCents=15,075,711`, `profitCents=-20,105,289`, `profitable=false`, `cropYears=["corn_early"]` — byte-identical to `docs/reference/scripted-year-baseline.json` seed 1. No live model provider was used. A companion pure-helper probe printed the numeric values quoted in the stage documents below. A `smoke --seed 1` probe also completed 4 phases. No specialty tool was called in the seed-1 crop-only driver.

## Verdict

**PARTIAL — gate results are observable after sampling, but the full per-gate pass/fail vector is not exposed in `buildObservation`; the agent relies on `sample_lot` responses.**

## Fix

Add a per-gate readout (`cleanout`, `isolation`, `offType`, `refuge`, `audit`) to `credentials.identityPreserved`.

