# Stage 10 — Byproducts and manure

**Verdict: Mostly functional.** Manure accrues per head/day, is stored and can be land-applied with setback/credit rules. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Sheep manure 1 kg/head/day | `src/farmbench/catalog/data/animals/animals.json:88` | source-verified |
| Manure accrual/advance at tick | `src/farmbench/engine/livestock-tick.ts` (`advanceHerdForTick`); `src/farmbench/engine/calibrated-livestock.ts:125-126` | source-verified |
| Manure store, nutrient content, setback/once-credit | `src/farmbench/engine/manure-storage.ts` (setback `~:809-865`) | source-verified |
| Paddock manure kept distinct from saleable store | `src/farmbench/engine/grazing.ts:38-83` (`pasture` paddocks, per-pen manure) | source-verified |
| Non-negative/duplicate stock invariants | `src/farmbench/engine/state/invariants.ts:104` | source-verified |

## Full trace

- **Public tool / exact schema.** Manure application/haul tools consume stored stock; setback inputs are landscape-derived, not caller labels.
- **Registration / availability.** Provider-visible nutrient/manure tools.
- **Handler / engine mutation.** Tick accrues `herd.manureKg`; application debits store and credits soil N/P/K once.
- **Scheduler/Night caller.** `advanceHerdForTick` nightly accrual; land application is synchronous work.
- **Persisted state + invariants.** `herd.manureKg` and manure-store lots persist across ticks and phase boundaries; invariants reject negative stock.
- **Observation / alert.** `buildObservation` publishes manure store and nutrient status.
- **Ledger / NAV settlement.** Hauling/application costs post through ledger; store inventory valued in NAV.
- **Exact source symbols.** `calibrated-livestock.ts:125`; `manure-storage.ts`; `grazing.ts:38`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- 1 kg/day matches catalog; mass balance from feed in → manure out is engine-tracked.
- Paddock-rest logic (`grazing.ts:294-345`) keeps grazing deposition distinct from the saleable store — pass (source-verified).
