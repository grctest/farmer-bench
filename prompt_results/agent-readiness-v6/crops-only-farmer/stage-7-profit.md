# Stage 7 - Profit

Question: can a fixed-seed 365-day rotation reconcile seed, fertilizer, fuel, drying, freight, insurance/FSA costs, receivables, inventory and NAV, repeat a second season path, and fail safely without inferring profitability from the reference?

## Evidence matrix

| Item | Basis | Source | Evidence |
| --- | --- | --- | --- |
| Reference driver band | `crops_only` terminal NAV | min 0.3, max 3.0 (rebaselined from 0.5) | `src/farmbench/runner/lifecycle-drivers.ts:315-325` |
| Observed reference | comment | "a 365-day crops-only year now settles near 0.35x opening NAV" | `lifecycle-drivers.ts:319-323` |
| Band check | driver | `driverWithinBand` | `lifecycle-drivers.ts:697-714` |
| Fixed-seed margin | none | no probe | not verified |
| Crop economics | catalog | seed/fertilizer/price per crop | `catalog/data/crops/*.json` | source-verified (catalog) |
| NAV | engine | `scoreFarmRun`, `computeNav` | `src/farmbench/engine/scoring.ts` | source-verified (symbol) |
| Insurance/FSA cost | programs | `enroll_insurance`, `apply_grant` | `registry/insurance.ts`, `registry/programs.ts` | source-verified (registration) |

## What works

- The runner has a named `crops_only` lifecycle driver and a terminal-NAV band check, so the persona is a first-class reference path with a guard against catastrophic loss and against runaway gains.
- All economic stages needed for a crop budget (input purchase, work-order operations, harvest, storage, spot/elevator/contract sale, insurance/FSA) exist as live tools.
- NAV and forced-liquidation bases are published and scored.

## What is broken or missing

- **The reference crops-only year is deeply unprofitable.** The band comment records ~0.35x opening NAV and the floor was lowered from 0.5 to 0.3 rather than fixing the economics (`lifecycle-drivers.ts:315-325`). That is a committed-source statement, not a run I made, but it is the project's own reference result.
- **No fixed-seed crops-only margin exists** (prior CRO-01 still open), so I cannot separate "the opening state carries non-crop fixed costs" from "crop operations lose money".
- **Precision/VRI (zone) behavior needs `realism_v1`** (prior CRO-03): `gridRef` is attached only there, and `gridTickEnabled` requires `gridRef` + `zones` (`src/farmbench/engine/spatial/grid-tick.ts:1-30`, `:347-351`). Standard runs cannot exercise zone-level crop management.
- **Insurance/FSA costs were not reconciled into a full rotation budget**, so the arithmetic remains partial.

## Verdict for this stage

Not economically viable as evidenced: the reference path loses about two-thirds of NAV, and no fixed-seed margin or remediation proves the persona can turn a profit.

## Fixes

1. Diagnose the 0.35x reference: split opening fixed obligations from crop enterprise P&L, then either rebalance crop prices/costs or the opening scenario.
2. Add a fixed-seed crops-only regression that reconciles terminal cash + receivables + inventory + NAV to the opening state.
3. Decide whether zone VRI should be available in `standard` runs or document it as a realism-only capability in the readiness matrix.

## Regression scenarios

- Positive: a 365-day crops-only run ends at or above the band floor with every ledger account reconciled, and a second year starts without invariant failures.
- Negative: a run that plants nothing does not beat the crops-only driver; an unprofitable path cannot be hidden by the lowered band floor.
