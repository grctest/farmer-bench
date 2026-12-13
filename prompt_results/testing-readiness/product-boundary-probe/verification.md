# Verification

## What was verified

- Perennial boundary: `src/farmbench/engine/perennial-blocks.ts:105-214, 399-449, 984-993, 1521-1603`; `src/farmbench/tools/registry/perennial-blocks.ts:42-64, 141-200, 380-613`; `src/farmbench/engine/observe-alerts.ts:1043-1060`.
- Fixed-cost calibration: `src/farmbench/engine/crop-valuation.ts:1-111`; call sites `crop-completion.ts:1150-1155`, `crop-zones.ts:465-471`, `profit-levers.ts:50-56`.
- Fish price authority: `src/farmbench/engine/animal-enterprises.ts:44-110, 1340-1360, 1540-1620`; `src/farmbench/catalog/provisional.ts:827-836`; `src/farmbench/catalog/source-register.ts:1408-1419`; `src/farmbench/public/engine.ts:930`; `src/farmbench/tools/registry/crop-animal-expansion.ts:715-725`.
- Refuge acres: `src/farmbench/engine/input-market.ts:315-390, 1150-1330`; `src/farmbench/engine/specialty-contracts.ts` refuge constants via `lat.md/compliance-trade.md:73-75`; `src/farmbench/tools/registry/inputs.ts:280-330`; `src/farmbench/tools/registry-work-order-planting.ts:1520-1600`; `src/farmbench/tools/registry/market-input-read.ts:1-60`.
- Tool codes: `src/farmbench/tools/tool-codes.ts` contains `NOT_BEARING` (280), `UNKNOWN_FIELD` (438), `UNKNOWN_PRODUCT` (453), `FIELD_OCCUPIED` (240), `PRECONDITION_FAILED` (37).
- Docs: `README.md`, `lat.md/crops.md:99-109`, `lat.md/crop-operations.md:67`, `lat.md/tools.md:51`, `lat.md/marketing-channels.md:109-125`, `lat.md/compliance-trade.md:73-75`, `lat.md/design-decisions.md:29-35`.

## What was not verified

- No tool, run, dispatcher probe or model provider was executed. **Runtime not re-probed.**
- No runtime attempt to pass extra arguments to a tool (schema-level analysis only).
- No archive/golden regeneration or comparison.
- `lat.md/v6-remediation.md#Product-decision boundaries` and `lat.md/agent-readiness.md#Final remediation pass` are named by the prompt but absent from the working tree; cached copies under `lat.md/.cache/` were not read, per the prompt's read rules.

## Environment notes

- No EIO or unreadable path was encountered.
- `lat check` was not run: batch rules forbid the full check chain and no `lat.md/` file was edited.
- Fixed setup for a future probe: seed `1`, current ruleset.

## Queries used

- `bearingAgeYears|yearsToBearing|PERENNIAL_PROFILES|NOT_BEARING` over `src/farmbench/engine/perennial-blocks.ts`, `observe-alerts.ts`, `tools/registry/perennial-blocks.ts`.
- `FISH_CENTS_PER_LB|fishProvisionalPrice|FISH_PROVISIONAL_PRICE` over `src/farmbench`.
- `refugeAcres|persistedRefugeAcres|refugeOrderGate|refugeComplianceMet` over `src/farmbench/engine`, `src/farmbench/tools`.
- `PROVISIONAL_HARVEST_COST_RATE|harvestCostCentsPerUnit` over `src/farmbench`.
- `fixed cost|fixedcost|fixed_cost` over `src/farmbench` and `lat.md`.

## Evidence summary

| Finding | Evidence class | Confirmed by |
| --- | --- | --- |
| F-52-1 fish fallback | source-verified | `animal-enterprises.ts:64, 80-107`; `public/engine.ts:930` |
| F-52-2 refuge attestation | source-verified | `input-market.ts:1206-1243`; planting path `:1556-1595` |
| F-52-3 unregistered profiles | source-verified | `perennial-blocks.ts:113-214` vs `provisional.ts` |
| F-52-4 `yearsToBearing` ambiguity | source-verified | `tools/registry/perennial-blocks.ts:498` vs `:538-541` |
| F-52-5 global harvest-cost rate | source-verified | `crop-valuation.ts:5-15` and three call sites |
