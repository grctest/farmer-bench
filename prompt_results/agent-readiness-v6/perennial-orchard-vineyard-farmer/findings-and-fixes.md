# Findings and fixes — perennial orchard vineyard farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

## Still open in current source

### F17-01 — High — The four persona profiles have `bearingAgeYears` 4 (apple), 3 (grape), 3 (peach), 5 (cherr

**Finding (source-verified).** The four persona profiles have `bearingAgeYears` 4 (apple), 3 (grape), 3 (peach), 5 (cherry) (`perennial-blocks.ts:44,60,76,92`), while `harvestBlock` rejects `age < bearingAgeYears` (477) and the scored horizon is one year. Arithmetic: maximum in-run age = 1, so `1 < 3/4/5` for all four — no saleable fruit lot, cash or realized harvest within the run. `strawberry` (113, bearing 1) is the disclosed alternative but is not an apple/grape/peach/cherry block.

**Fix.** Product decision: keep the in-window `strawberry` option and `noMonetizationPath`/`paybackBeyondHorizon` disclosures, or add fast-bearing variants for the four named crops (or a scored multi-year run), without changing the 365-day audit horizon.

**Positive regression scenario (proposed).** Establish strawberry, prune/thin in-window, harvest at age 1, sell the fruit lot and exit; assert positive fruit cash and correct NAV.

**Negative regression scenario (proposed).** Establish apple/grape/peach/cherry, attempt harvest at day 365; assert `NOT_BEARING` and `paybackBeyondHorizon === true`.

## Resolved since the prior audit

- **F17-02 resolved** — `PerennialYieldRecord.advisory` gates the biennial mean and `record_block_yield` validates a finite `yieldScore` in [0,1] with `PRECONDITION_FAILED`.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`, `src/farmbench/engine/lender.ts#warehouseReceiptKey`. Changed files: `src/farmbench/engine/lender.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/storage-logistics.ts`, `src/farmbench/tools/registry/field-work.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Persona profitability is not claimed where no fixed-seed persona driver exists.
