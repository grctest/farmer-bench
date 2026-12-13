# Stage 4 - Delivery discipline

Persona feeds integer kilograms from a real lot and watches what the herd actually eats. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Item | Source | Notes |
| --- | --- | --- |
| Integer kg and real lot | `feedLivestock:536,576-586` | `Number.isSafeInteger(quantityKg)`, `quantityKg > lot.quantity` refused |
| Sequential share allocation | `src/farmbench/engine/livestock-reserves.ts#allocateProportionalShares` (`513-544`), alias `#allocateSequentialShares` (`548`) | consumed by `rollupCohortsHungerThirst` (`669-700`) |
| Hunger/thirst tiers | `#hungerTierForShare` (`435-...`), `#thirstTierForShare` (`445-...`), `#tierHeadsNutrition` (`551-564`), `#rollupCohortNutritionFlags` (`566-...`) | live via `livestock-cohorts.ts:1963` and `livestock-reserves.ts:846` |
| Bunk space | `src/farmbench/engine/livestock-ration.ts#assessBunkSpace` (`743-...`), consumed `feedLivestock:810-813` and `herdDiscipline:519-531` | - |
| Sorting waste | `sortingWastePct` (`feedLivestock:814-828`) | grain-inclusion-based |
| Switch penalty | `#rationSwitchPenalty` (`460-472`), stamp `feedLivestock:678-696,983-988` | 7-day window |
| Repeated/failed call | dispatcher idempotency (`dispatcher.ts:901-919`); refusal happens before debits | - |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Integer kg | non-integer or over-lot quantity refused | pass | `feedLivestock:576-586` | source-verified |
| Sequential allocation | proportional shares across heads, tiered for hunger/thirst | pass | `allocateProportionalShares`, `rollupCohortsHungerThirst` | source-verified |
| Bunk discount | inadequate bunk discounts gain and half-discounts yield at Night | pass | `herdDiscipline:519-531` | source-verified |
| Sorting waste | credited reserve is net of sorting waste | pass | `825-828,937-938` | source-verified |
| Switch penalty | abrupt change stamps a 7-day acidosis window | pass | `rationSwitchPenalty` | source-verified |
| Transition | a declared 7-day transition actually stages the change | **fail** - it only skips the stamp (RF-08) | `696,983-988` | source-verified |
| Component shares | every declared component is debited at least 1 kg | **fail** when `quantityKg < components.length` (RF-10) | `859-889` | source-verified |
| No double consumption | a failed or repeated call cannot consume the same lot twice | pass - refusals precede the debit loop; identical calls in the same round are cached | `dispatcher.ts:901-919,1475-1493` | source-verified |
| Observable | consumed components, waste, bunk note returned | pass | `1077-1145` | source-verified |

## Trace

1. **Validation.** quantity is an integer in `(0, lot.quantity]`; the primary lot is a kg feed lot not under quarantine.
2. **Share allocation.** For `n` components each gets `floor(q/n)` kg, with the remainder distributed one kg at a time in declared order; the primary lot carries its own share. Each component must have a backed lot with enough kg, otherwise the whole call is refused with no state change.
3. **Debit and value.** Each lot loses its share and a proportional slice of value; the taken value is summed and adjusted by the hazard value factor and the layer season index.
4. **Reserve credit.** The herd reserve gains `q*(1-sortingWaste)` kg and the taken value; `feedQuality` is refreshed from value/kg.
5. **Night.** `advanceHerdForTick` computes feed sufficiency from reserves plus pasture against need, allocates shares across cohorts, tiers hunger/thirst, consumes reserves, and rolls mortality (`dailyMortality` reads feed and water sufficiency).
6. **Bunk.** Persisted `bunkCmPerHead` is re-assessed at Night and discounts gain.
7. **Switch.** The acidosis window is read from the persisted change stamp against the clock ordinal.

## Notes

- Because the change stamp is the only memory of a transition, a caller can declare `transitionDays: 7` and switch instantly with no penalty; a caller that declares a shorter transition pays 0.6 health/day for up to seven days.
- The zero-kg share case is a unit quirk of the equal-share loop: `q=1` with 8 declared components debits 1 kg from the first and 0 from the rest, yet all eight count toward completeness.
