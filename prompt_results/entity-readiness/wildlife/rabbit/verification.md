# Rabbit/Rabbits pressure — verification record

## What was verified
- Direct reads of src/farmbench/engine/wildlife.ts, src/farmbench/engine/pests.ts, src/farmbench/engine/agronomy.ts, src/farmbench/tools/registry/wildlife.ts, src/farmbench/tools/registry.ts, src/farmbench/engine/observe.ts, src/farmbench/engine/state/field-state.ts, dispatch/validation files, and lat.md/precision-agronomy.md, plus root README.md/CHANGELOG.md.
- Symbol existence and exact values/line numbers cited in every stage document.
- Cross-check of prompt claims against current source.

## What was NOT verified
- No `bun test`, no `lat check`, no full check chain, no public-dispatcher invocation, no live model provider, no fixed-seed 365-day run.
- No runtime proof that a control install or scout succeeds through the dispatcher; no runtime proof of tick/year-boundary persistence.
- Prior audit folders were not used as evidence of current status.

## Evidence classification
- source-verified: all stage claims (direct file reads on 2026-11-27).
- committed-artifact: none relied on.
- runtime-probed: none.
- historical: pre-existing prompt_results/entity-readiness/** files, deliberately not consulted.

## Verdict reconciliation
Overall **Partially functional**: technical loop is source-verified present (`repellent` control targets `rabbit`; damage reaches persisted crop quality), but prompt-specified constants/formula are stale, the payback gate is advisory in the public tool, and economics/persistence were not runtime-established.
