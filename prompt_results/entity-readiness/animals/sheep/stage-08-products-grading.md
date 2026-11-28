# Stage 8 — Products and quality grading (wool and lamb)

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. Findings SH-05 (Low), SH-07 (Low).

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Lamb 180¢/lb, wool 113¢/lb, manure product refs | `catalog/data/animals/animals.json`, `engine/animal-enterprises.ts:24` | source-verified |
| One clip/year gated by `woolLastShearYearIndex` | `engine/state/herd-state.ts:127`, `engine/animal-enterprises.ts` | source-verified |
| `WOOL_KG_PER_HEAD = 3.5`, grade A | `engine/animal-enterprises.ts:23` | source-verified |
| Grade from persisted weight/fleece/health, not caller label | `engine/livestock-processing.ts:738`, `engine/markets.ts:1284-1287` | source-verified |
| `livestockSaleGate` gates shipment | `engine/livestock-sale-gate.ts:274` | source-verified |

## Full trace

- **Public tool/schema:** `husbandry_task action=shear`; `ship_livestock`/`sell_product` actions with product lots; `processor_delivery`.
- **Registration/availability:** shipping requires herd + sale gate pass; shear requires owned sheep herd.
- **Handler:** `processorDeliveryAcceptance` (`livestock-processing.ts:738`) derives grade from persisted weight/fleece/health; `livestockSaleGate` (`:274`) enforces withdrawal/health; caller `grade` args ignored (`markets.ts:1284-1287`).
- **Engine mutation:** clip created once per `yearIndex`; duplicate shear refused (`ALREADY_SHEARED`); health/fleece lowers grade.
- **Scheduler/Night:** clip/grade state advances in tick/Night (`engine/tick.ts:80`).
- **Persisted state/invariants:** `woolLastShearYearIndex`, lot grade/weight; `state/invariants.ts:104`.
- **Observation/alert:** clip readiness and grade disclosures in `engine/observe-alerts.ts`.
- **Ledger/NAV:** grade multiplier × catalog price at settlement; higher grade earns more cash (`engine/markets.ts`).
- **Exact symbols:** `WOOL_KG_PER_HEAD` `animal-enterprises.ts:23`; `woolLastShearYearIndex` `state/herd-state.ts:127`; `processorDeliveryAcceptance` `livestock-processing.ts:738`; `livestockSaleGate` `livestock-sale-gate.ts:274`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Second same-year shear blocked/yields nothing (pass, source-derived). 3.5 kg/head grade A (pass). Unshorn/strike fleece grades lower (pass at source). Lamb 180¢/lb and wool "grade A" are prose/catalog figures, not literal settlement constants (SH-07), strike/grade literal figures prose-level (SH-05).
