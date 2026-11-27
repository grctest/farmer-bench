# Stage 4 — Weather and thermal

**Verdict: Mostly functional.** Generic thermal/care seams reach an outdoor working dog through health and yard siting; no dedicated dog thermal curve exists. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Thermal bands and shelter relief applied at tick | `src/farmbench/engine/livestock-ration.ts:905-946`, `:861-889` | source-verified |
| Yard shelter is read by welfare and guardian efficacy | `src/farmbench/engine/livestock-welfare.ts:175-188`; `species-husbandry.ts:410-416` | source-verified |
| Weather required by tick | `livestock-ration.ts:912-914` | source-verified |

## Full trace

- **Public tool / exact schema.** Weather from `dailyWeather`; shelter/yard state persisted by husbandry tools.
- **Handler / engine mutation.** Heat/cold health penalties apply to the dog herd; shelter and water in `yardSiting` fail closed for guardian efficacy.
- **Night caller.** `advanceHerdForTick` and `advancePredationNight`.
- **State + invariants.** Herd health/condition and yard siting.
- **Observation / alert.** Thermal/yard alerts with enabling tools.
- **Ledger / NAV.** Health affects value write-down; no direct thermal cash.
- **Exact source symbols.** `thermalBandsForDay` `livestock-ration.ts:905`; `mitigateThermalLoad` `:861`; `guardianWalkReduction` `species-husbandry.ts:387`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- No literal dog-specific heat threshold; generic bands apply. GD-04 (Low).
- Shelter intervention reaches next tick via persisted yard state. Pass.
