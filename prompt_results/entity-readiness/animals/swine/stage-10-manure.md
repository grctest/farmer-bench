# Stage 10 — Byproducts and manure

**Verdict: Mostly functional.** 1.5 kg/head/day accrues with N/P/K credit and setback rules. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Swine manure 1.5 kg/head/day | `animals.json:106` | source-verified |
| Nightly per-head handling charge | `src/farmbench/engine/livestock-constants.ts:47` (`MANURE_HANDLING_CENTS_PER_HEAD_DAY=1`) | source-verified |
| Nutrient store, setback and once-only credit | `src/farmbench/engine/manure-storage.ts` | source-verified |
| Non-negative/duplicate stock invariants | `src/farmbench/engine/state/invariants.ts:104` | source-verified |

## Full trace

- **Public tool / exact schema.** Manure haul/apply tools; setback derived from landscape.
- **Handler / engine mutation.** Tick accrues `herd.manureKg`; land application debits store and credits soil once.
- **Night caller.** Handling charge posted per head per night (`:47`).
- **State + invariants.** Store stock bounded non-negative.
- **Observation / alert.** Nutrient status published.
- **Ledger / NAV.** Handling cost posted once; store valued in NAV.
- **Exact source symbols.** `MANURE_HANDLING_CENTS_PER_HEAD_DAY` `livestock-constants.ts:47`; `manure-storage.ts`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Mass balance feed→manure is catalog-driven; over-application degraded value is visible in ledger (source-verified).
- Facility variants in catalog each carry their own manure facility id — pass.
