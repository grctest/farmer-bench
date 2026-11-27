# Stage 5 — Health, mortality and biosecurity

**Verdict: Mostly functional.** 0.005/day base mortality compounds with stress; deaths reduce stock and post disposal cost. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `FISH_DAILY_MORTALITY_RATE = 0.005` | `src/farmbench/engine/animal-enterprises.ts:119` | source-verified |
| Mortality `0.005*(1+stress)` applied nightly | `animal-enterprises.ts:519-534` | source-verified |
| Count floored at 0 | `animal-enterprises.ts:527-533` | source-verified |
| Mortality disposal 5¢/fish posted to `losses`/`cash` | `animal-enterprises.ts:535`, `:553-566` | source-verified |
| `POND_MORTALITY` / `POND_HEALTH_ALERT` notices | `animal-enterprises.ts:569-590` | source-verified |

## Full trace

- **Public tool / exact schema.** No caller health/mortality label accepted; `ration`, care and water are persisted inputs.
- **Handler / engine mutation.** `survivalPct`, `healthPct`, `fingerlings` updated each night; disposal posted.
- **Night caller.** `advanceAquacultureNight`.
- **State + invariants.** Non-negative integer fingerlings; health floored 30, survival floored 40.
- **Observation / alert.** Mortality and health notices published.
- **Ledger / NAV.** Disposal cost real; fewer survivors reduce harvest lot size.
- **Exact source symbols.** `FISH_DAILY_MORTALITY_RATE` `animal-enterprises.ts:119`; `POND_MORTALITY_DISPOSAL_CENTS_PER_FISH` `:110`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Disease/water failure produces a durable health/survival state, not a silent recovery; no reset-label path exists. Pass.
- No dedicated treatment tool for ponds — biosecurity is via care/ration/water; Low drift (FP-04).
