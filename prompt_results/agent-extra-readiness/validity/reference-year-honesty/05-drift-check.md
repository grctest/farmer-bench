# Stage 5 - Drift check

Trace `scripts/check-reference-year.ts`; which recorded fields are actually compared for drift?

## Fields compared

Attempts, per seed (`check-reference-year.ts:151-220`):

- `finalHash` (`:176-183`)
- `profitable` (`:184-189`)
- `outcome` (`:191-199`)
- `openingNavCents`, `terminalNavCents`, `profitCents`, `harvestedCropLots` (`:200-219`)

Other sections:

- `kind` (`:142-144`) and `years` (`:145-149`).
- `scenarioSeed` (`:259-261`).
- `mechanicBands`: `basis`, `minTerminalNavRatio`, `maxTerminalNavRatio` compared to the constants (`:262-287`).
- `mechanicScenarios`: `finalHash`, `ledgerBalanced`, `targetValueFlowCents`, `outcome`, `core` (`:289-330`), plus core scenarios must have positive target value flow and a balanced ledger.
- `lensCounterfactuals`: `deltaCents`, `seed`, `carefulHash`, `controlHash`, `metric`, `pass`, and `actual.pass` must be true (`src/farmbench/runner/scenario-library.ts:985-1019`).

## Fields recorded but not compared

- Artifact metadata: `schemaVersion`, `driver`, `ruleset`, `days`, `allFields`, `seeds` (`reference-year.ts:57-63`).
- `mechanicScenarios[]`: `seed`, `openingNavCents`, `terminalNavCents`, `profitCents`, `targetAccount`, `toolCodes` (`reference-year.ts:34,38-44`).
- `mechanicBands` are checked for their constant values but never applied to the scenario results (the scenario's terminal/opening NAV ratio is not computed).

## What works

- Every economically meaningful attempt field is compared, including all three NAV/profit numbers and the harvested-lot count, not just the boolean.
- The README and `lat.md/validity-evidence.md` profit prose is checked against the recomputed line (`check-reference-year.ts:224-245`), so documentation drift fails too.
- The lens comparison is strong: hashes, metric, delta and a positive-delta requirement.

## What is broken or missing for an agent

1. The published mechanic bands are decorative: a scenario could fall outside `[0.5, 3] × opening NAV` and still pass because only the band constants are compared.
2. Scenario NAV/profit fields are recorded but never verified; a regression that changes them without changing `finalHash` (e.g. a reporting-only bug) is invisible.
3. Artifact metadata can lie about the driver/ruleset/days it represents.

## How to fix

- Compute `terminalNavCents / openingNavCents` per scenario and assert it lies in the recorded band.
- Compare the recorded scenario NAV/profit fields.
- Validate metadata fields on read.

## Evidence class

Source-verified + committed artifact. Runtime not re-probed.
