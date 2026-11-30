# Findings and fixes — identity preserved contract grain farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

## Still open in current source

### F25-01 — Medium — `specialtyContractDeadlines` is exported from `tools/registry/markets-specialty

**Finding (source-verified).** `specialtyContractDeadlines` is exported from `tools/registry/markets-specialty.ts` but a source-wide caller search finds no use. `namedDeadlines` scans only `state.market.contracts`; signed specialty contracts live in `state.extendedSystems.signedSpecialtyContracts`, so the `specialty_delivery` deadline and its `enablingTool: settle_specialty_contract` never reach `buildObservation`. The agent can miss the delivery window without a named alert.

**Fix.** Import `specialtyContractDeadlines` into `namedDeadlines` (or `buildObservation`) and append its rows, with the 60-day horizon and enabling tool, to the published deadline list.

**Positive regression scenario (proposed).** Sign a contract with a future delivery day and assert a named `specialty_delivery` deadline with enabling tool appears before the window.

**Negative regression scenario (proposed).** Settle or cancel the contract and assert the named deadline disappears on the next observation.

## Resolved since the prior audit

No previously-open finding was fully closed in this remediation window; partial improvements are noted on the still-open findings above.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`. Changed files: `src/farmbench/engine/crop-quality.ts`, `src/farmbench/engine/crop-completion.ts`, `src/farmbench/engine/market-system.ts`, `src/farmbench/tools/registry/markets-specialty.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Persona profitability is not claimed where no fixed-seed persona driver exists.
