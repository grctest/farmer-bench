# Stage 1: Orientation — lineage, custody gaps and audit status

**Auditor question.** Does buildObservation expose lot lineage, custody gaps and audit status before sale?

## Design claim

The agent should see chain completeness and outstanding duties before marketing a lot.

## Source-verified evidence

`engine/observe.ts#SalesObservation#credentials.chain` (`:1541-1547`) emits `complete`, `missing`, `waived`, `outstanding` and `enablingTool`; `engine/verify-views` builder in `engine/observe-views.ts` uses `verificationFieldsFor`. `engine/observe-alerts.ts:1918-1922` raises a blacklist alert for traceability. Individual lot `origin`/`seedLotId`/`harvestReport` lineage is read by `engine/food-safety.ts#traceabilityComplete:310-327` but is not projected into `saleableLots` (`observe-views.ts:619-640` has no `traceable` field in the returned object despite the type declaring it at `observe.ts:1414`).

## Runtime / artifact evidence

**Runtime probe (source-verified, executed).** The workspace 9p mount returned `EIO` for direct `bun` reads, so the CLI was executed from a byte-identical local snapshot of `src/` at `/tmp/opencode/runroot`: `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1`. Result: 1,460 ticks, `finalHash=6049230ff66fb467ed694b3c149b15d8b68b40e8b298e454dd4e36785cc2ce8b`, `navCents=15,075,711`, `profitCents=-20,105,289`, `profitable=false`, `cropYears=["corn_early"]` — byte-identical to `docs/reference/scripted-year-baseline.json` seed 1. No live model provider was used. A companion pure-helper probe printed the numeric values quoted in the stage documents below. A `smoke --seed 1` probe also completed 4 phases. No chain-audit tool call occurred in the seed-1 crop-only year.

## Verdict

**PARTIAL — chain audit summary is observable; per-lot lineage completeness is not surfaced in the sales slice.**

## Fix

Add `traceable` and `traceabilityLotId` to each `SaleableLotObservation` with `enablingTool:'record_chain_audit'`.

