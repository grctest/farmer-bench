# Stage 10 — Byproducts and manure

**Verdict: Mostly functional.** 0.5 kg/day manure is catalog-driven and enters the generic manure store. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Dog manure 0.5 kg/day | `animals.json:143` | source-verified |
| Generic manure accrual at tick | `src/farmbench/engine/livestock-tick.ts` (`advanceHerdForTick`) | source-verified |
| Setback/once-credit rules | `src/farmbench/engine/manure-storage.ts` | source-verified |
| Non-negative/duplicate stock invariants | `src/farmbench/engine/state/invariants.ts:104` | source-verified |

## Full trace

- **Public tool / exact schema.** Generic manure application tools; setback derived from landscape.
- **Handler / engine mutation.** Tick accrues `herd.manureKg` from catalog rate; application debits store and credits soil once.
- **Night caller.** `advanceHerdForTick`.
- **State + invariants.** Non-negative store stock.
- **Observation / alert.** Nutrient status published.
- **Ledger / NAV.** Handling cost posted; store valued in NAV.
- **Exact source symbols.** `animals.json:143`; `manure-storage.ts`; `invariants.ts:104`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Mass balance feed 0.5 kg in → manure 0.5 kg out is catalog-consistent.
- No fabricated "dog product" by-product exists. Pass.
