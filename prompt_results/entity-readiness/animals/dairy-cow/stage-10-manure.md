# Stage 10 — Byproducts and manure (plus calf)

**Verdict: Mostly functional.** 25 kg/day manure, calf inventory and colostrum path are live. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Dairy manure 25 kg/head/day; beef-calf product | `animals.json:121`, `:125` | source-verified |
| Nutrient store / setback / once-credit | `src/farmbench/engine/manure-storage.ts` | source-verified |
| Colostrum window and litres | `src/farmbench/engine/livestock-nutrition.ts:26-28`, `:440-474` | source-verified |
| Calf is real inventory animal with genetics | `src/farmbench/engine/livestock-cohorts.ts:1186-1291` (`calveAnimals`) | source-verified |
| Invariants bound manure/calf stock | `src/farmbench/engine/state/invariants.ts:104` | source-verified |

## Full trace

- **Public tool / exact schema.** Manure application tools; calf raised via `weanEligibility`/`weanedCalfProductId`.
- **Handler / engine mutation.** Tick accrues manure; calving creates a real animal row with sire/dam and EPD; colostrum feeding persists.
- **Night caller.** Night manure accrual and calving.
- **State + invariants.** `herd.manureKg`, calf genetics records, non-negative stock.
- **Observation / alert.** Nutrient and calf status published.
- **Ledger / NAV.** Manure haul/apply costs; calf inventory value in NAV.
- **Exact source symbols.** `calveAnimals` `livestock-cohorts.ts:1187`; `COLOSTRUM_WINDOW_DAYS` `livestock-nutrition.ts:28`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Crop side receives credited nutrients once (`manure-storage.ts` setback/efficacy seam).
- Calf colostrum health path is persisted, not advisory. Pass.
