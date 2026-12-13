# Stage 9 — Operating cost and labour

**Result: Partially functional.** Energy and handling post nightly from persisted state once per cooler-day; the charge ignores serviceability and there is no labour-hour model for running the cooler (FC-L1).

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Night caller | `postFlowerCoolerOperatingCost` runs inside the market Night pass | `src/farmbench/engine/market-system.ts:550-556` | source-verified |
| Cost formula | energy `900c × temperatureLoad` (0.5–3×), handling `200c × humidityLoad` (0.5–2×), at least 1c each | `src/farmbench/engine/infrastructure-assets.ts:387-388`, `:648-678` | source-verified |
| Posting | `utilities` + `storage` debits, `cash` credit, `onceKey` per structure/year/day | `src/farmbench/engine/infrastructure-assets.ts:680-731` | source-verified |
| Caller cannot set zero cost | the cost derives from persisted structure setpoints; no caller price is read | `src/farmbench/engine/infrastructure-assets.ts:648-678` | source-verified |
| Scope | every bunch-capacity structure, regardless of held bunches or condition | `src/farmbench/engine/infrastructure-assets.ts:390-399`, `:692-696` | source-verified |
| Construction labour | 24 owner hours at build | `src/farmbench/tools/registry/structures.ts:401-419` | source-verified |
| Cut labour | separate per-cut flower labour authority | `src/farmbench/engine/labor.ts#postFlowerCutLabour` (per `lat.md/flowers.md`) | source-verified |
| Score inclusion | the postings reduce cash and therefore NAV/profit | `src/farmbench/engine/scoring.ts#computeNav` | source-verified |

## Finding FC-L1 (Low) — operating cost is charged on a failed or empty cooler

`postFlowerCoolerOperatingCost` loops `flowerCoolerStructures(state)` and charges the energy/handling fee without checking the linked asset's `failed` flag or structure condition. A cooler that cannot preserve anything keeps billing, and the agent gets no cost relief when it is out of service; the fee is also independent of load (empty or full). Fix: scale or skip the charge from the same service predicate the gates use (and consider the held-bunch load), keeping the once-key. Regression: a failed cooler posts no energy charge (or a published standby charge) while a serviceable loaded one posts the full amount; a replay posts once.

## Note

The "handling" leg is a ledger expense, not labour hours; the only modelled cooler labour is the 24 owner hours at build plus the separate flower cut labour. That is a minimal but coherent model; the prompt's "labour bill" is not a separate cooler labour path.
