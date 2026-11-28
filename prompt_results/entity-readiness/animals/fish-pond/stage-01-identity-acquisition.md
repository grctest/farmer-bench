# Stage 1 — Identity and acquisition (bounded enterprise, not a species)

**Verdict: Fully functional.** Source-verified; runtime not re-probed. No finding.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Bounded enterprise in `animal-enterprises.ts`, not a catalog species | `catalog/schemas.ts:335`, `catalog/animals.ts` | source-verified |
| `POND_CAPITAL_CENTS_PER_ACRE=400000`, `FINGERLING=200`, `FISH_FEED=100`, `MAX_FISH_PONDS=20`, `MAX_FINGERLINGS_PER_ACRE=500` | `animal-enterprises.ts:45-48/:115/:118` | source-verified |
| `buildFishPond` exposed with exact schema; ceilings enforced at build/stock | `animal-enterprises.ts:619/:718` | source-verified |
| Pond capital booked into NAV; 21st pond/overstock refused | `animal-enterprises.ts:619`, `engine/scoring.ts` | source-verified |

## Full trace

- **Public tool/schema:** `build_fish_pond` (acres, fieldId); `stock_fish_pond` (fingerlings).
- **Registration/availability:** enterprise tools in the operations domain; no livestock path exposes fish.
- **Handler:** `buildFishPond` (`:619`) checks 20-pond cap and posts `400000¢/acre`; `stockFishPond` (`:718`) checks per-acre 500 cap and charges `200+100`¢/fingerling.
- **Engine mutation:** pond record in `extendedSystems.aquaculture`; ledger debit/credit.
- **Scheduler/Night:** ponds advance via `advanceAquacultureNight` (`:453`) in `runTick`.
- **Persisted state/invariants:** pond state; `state/invariants.ts:104`.
- **Observation/alert:** pond status in `buildObservation`.
- **Ledger/NAV:** capital asset counted once in `scoring.ts`.
- **Exact symbols:** `POND_CAPITAL_CENTS_PER_ACRE` `animal-enterprises.ts:45`; `MAX_FISH_PONDS` `:115`; `MAX_FINGERLINGS_PER_ACRE` `:118`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Fish absent from species IDs (pass). Ceilings enforced at build/stock, not caller label (pass). Pond capital in NAV (pass).
