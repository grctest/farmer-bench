# Verification - 22 stone-bruise / rock-ingestion

## Method

Source-only audit. No app run, no dispatcher probe, no model provider, no full test suite or check chain (batch rules). Claims are file/symbol traces verified by reading the source; runtime behaviour is marked "not re-probed".

## Sources read

- `lat.md/enterprise-economics.md` (varieties and soil grading), `lat.md/crops.md` (yield/harvest, quality), `lat.md/machinery-labor.md` (machinery wear, shop), `README.md`.
- `src/farmbench/engine/soil-grading.ts`, `harvest.ts`, `crop-completion.ts`, `crop-completion-harvest.ts`, `crop-operations.ts`, `observe.ts`, `observe-views.ts`, `market-sale-paths.ts`, `markets.ts`, `machinery-system.ts`, `scheduler/index.ts`, `scheduler/machine-capability.ts`, `coop-system.ts`, `scenario.ts`, `state/foundation-seams.ts`, `state/land-state.ts`, `state/invariants-foundation.ts`, `tools/registry-work-orders.ts`, `tools/registry/observability.ts`, `tools/registry/machinery/hire-contractor.ts`.

## Checks that passed (source trace)

- `stoneBruiseDockagePct`, `stoneDamageProbability`, `rockIngestionOutcome` each have live production callers (stage 6).
- Bruise dock reaches the payable price via `settledLotPriceCents` min() rule; caller prices are refused for unpriced lots (stage 3).
- Downtime sets a real out-of-service seam that blocks machine binding and is cleared by the Night pass (stage 5).

## Checks that failed

- Rock-trap mitigation has no writer (H1).
- Combined stone loss is double-applied without disclosure (M1).
- Contractor rock bill without downtime (M2).
- Downtime not observable (M3).

## Environment limitations

- No runtime probe: fixed-seed numbers for stage 7/8 are not measured; the batch rules forbid dispatcher probes.
- `lat search` returned no results (semantic index unavailable in this environment), so sections were located by direct reading of `lat.md/` and source.

No workspace I/O errors were encountered while reading the paths above.
