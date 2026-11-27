# Stage 1: Orientation — certification status and premium channels

**Auditor question.** Does buildObservation show certification status, transition stage and available premium channels before sale?

## Design claim

The agent needs status, record completeness and the enabling tool before it can plan a certified sale.

## Source-verified evidence

`engine/observe.ts#SalesObservation#credentials` (`:1520-1532`) carries `certifications[]` with `id`, `certificationId`, `status`, `recordCount`, `expectedRecords`, `recordsComplete`, `cropIds`, `feeCentsPerAcre`, `premiumPct` and `enablingTool`; the builder is `engine/observe-views.ts:907-929` using `certificationStatusFromState` (`engine/certifications.ts#certificationStatusFromState:104`). The `enablingTool` is `get_certifications` or `log_certification_record`. `tools/registry/certification.ts` exposes those reads plus `apply_certification`.

## Runtime / artifact evidence

**Runtime probe (source-verified, executed).** The workspace 9p mount returned `EIO` for direct `bun` reads, so the CLI was executed from a byte-identical local snapshot of `src/` at `/tmp/opencode/runroot`: `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1`. Result: 1,460 ticks, `finalHash=6049230ff66fb467ed694b3c149b15d8b68b40e8b298e454dd4e36785cc2ce8b`, `navCents=15,075,711`, `profitCents=-20,105,289`, `profitable=false`, `cropYears=["corn_early"]` — byte-identical to `docs/reference/scripted-year-baseline.json` seed 1. No live model provider was used. A companion pure-helper probe printed the numeric values quoted in the stage documents below. A `smoke --seed 1` probe also completed 4 phases. The seed-1 driver's tool log contained no certification application; source-verified only.

## Verdict

**WORKS — status, transition and record completeness are observable with enabling tools.**

## Fix

None.

