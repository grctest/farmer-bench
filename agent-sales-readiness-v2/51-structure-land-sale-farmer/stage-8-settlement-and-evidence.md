# Stage 8 — Settlement and evidence

A committed fixed-seed artifact now proves that `sell_land` settles real cash through the dispatcher, but it proves nothing about structure realization and the top-level reference year is unprofitable on seed 1. Runtime probes were blocked by EIO in this environment, so this stage rests on the committed JSON and source-verified caller chains.

## What works

- `runSalesMechanicScenario` (`src/farmbench/runner/scripted.ts:1230-1282`) executes steps through `invokeTool`, measures cash debits since the setup snapshot, asserts ledger balance and scores opening vs terminal NAV with `scoreFarmRun`. This is genuine dispatcher coverage, not a direct-handler stub.
- `docs/reference/scripted-year-baseline.json` records `structure_land_sale` (seed 1): `openingNavCents` 26,134,000, `terminalNavCents` 26,034,000, `profitCents` −100,000, `ledgerBalanced: true`, `targetAccount: 'cash'`, `targetValueFlowCents` 4,900,000 and `toolCodes: [{tool:'sell_land',code:'OK'}]`. [[lat.md/validity-evidence#Baselines]]
- The top-level scripted year for seeds 1/2/3 is `completed`, with one harvested crop lot; the published `profitable` flags are checked bidirectionally against recomputed profit (`scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS`). [[lat.md/validity#Publication gates]]

## What is broken or missing for an AI agent

- **F-01:** no scenario sells a structure, so there is no artifact showing the 6,500,000c bucket converting to cash and NAV falling accordingly.
- **F-05:** the only measured value flow is the land sale, and it is NAV-negative by exactly the 2% closing cost; the land quote is static book value, so no appreciation is demonstrated.
- **F-08:** seed 1 is unprofitable (−470,673 cents in the JSON), and the docs quote different numbers (−478,835 etc.), so the published prose cannot be used to set expectations. No land/structure counterfactual exists.
- **F-10:** three attempts at a fixed-seed probe failed with EIO on the Bun binary/source; no runtime result was fabricated.

## How to fix

1. Extend the `structure_land_sale` spec with `sell_structure`, publish its cash/gain/NAV deltas and add a hold-vs-sell counterfactual.
2. Reconcile `README.md` and [[lat.md/validity-evidence#Baselines]] profit numbers to the committed JSON.
3. Re-run the fixed-seed and mechanic-scenario probes on stable storage; keep the artifact as the authority when EIO recurs.

## Evidence

`src/farmbench/runner/scripted.ts:1230-1282`; `src/farmbench/runner/scripted.ts:45-63,1156-1176`; `docs/reference/scripted-year-baseline.json` (top-level `years` and `structure_land_sale` mechanic scenario); `README.md:3`; [[lat.md/validity-evidence#Baselines]]. Probe unavailable (EIO), see F-10.
