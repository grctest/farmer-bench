# Stage 2 — Housing and siting (best/worst)

**Verdict: Mostly functional.** Housing caps and welfare are live; heat-relief/shear gating exists but siting is not pre-purchase briefed. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `HERD_HOUSING_CAPS.sheep = 80`, enforced by buy handler | `src/farmbench/engine/livestock-constants.ts:50-59`; `registry-livestock-sales.ts:1472-1485` | source-verified |
| Buy-side/tick-side cap parity helper | `livestock-constants.ts:67-73` | source-verified |
| Welfare reads persisted housing, density, bunk/trough/creep | `src/farmbench/engine/livestock-welfare.ts:88-133` | source-verified |
| Overstocking and grazing-density penalty at tick | `src/farmbench/engine/livestock-tick.ts` (`advanceHerdForTick`); `src/farmbench/engine/grazing.ts:218-344` | source-verified |
| `shearReliefActive` real relief state | `src/farmbench/engine/livestock-husbandry.ts:1616`, used `:224`, `:411`, `:436` | source-verified |
| Paddock rest / parasite decay on rest | `grazing.ts:294-345`, required-rest gate `:357-398` | source-verified |
| Thermal relief from standing shelter | `src/farmbench/engine/livestock-ration.ts:861-1004` | source-verified |

## Full trace

- **Public tool / exact schema.** Housing is a `buy_livestock` argument (`housing: 'confined'|'range'`, optional `housingId`) validated at `registry-livestock-sales.ts:1444-1504`; paddock rotation is a separate `manage_grazing` seam (`grazing.ts`).
- **Registration / availability.** Buy path as stage 1; grazing rotation tools are provider-visible in their domain.
- **Handler / engine mutation.** `buyLivestock` checks species cap and structure headroom; `grazePaddock` reduces forage/residual and raises parasite load (`grazing.ts:218-284`); `restPaddock` regrows forage and decays `parasiteLoad` (`:294-345`).
- **Scheduler/Night caller.** `advanceHerdForTick` (`livestock-tick.ts`) consumes density/heat; `grazing.ts` rotation is a synchronous work path.
- **Persisted state + invariants.** Housing/kind on herd and `state.housings`; paddock state includes `forageKgHa`, `residualCm`, `parasiteLoad`, `restDays` (`grazing.ts:38-83`). `assertStateInvariants` checks facility bounds.
- **Observation / alert.** `buildObservation` publishes herd housing and heat/stocking views; `shearReliefActive` is consumed by husbandry scoring. No explicit pre-purchase "worst siting" warning for `sheep`.
- **Ledger / NAV settlement.** Structure capital lives in `state.structures`; NAV includes structures and herd value (`scoring.ts`).
- **Exact source symbols.** `HERD_HOUSING_CAPS` `livestock-constants.ts:50`; `herdWelfare` `livestock-welfare.ts:88`; `shearReliefActive` `livestock-husbandry.ts:1616`; `restPaddock` `grazing.ts:299`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- **Best/worst housing:** good = pasture with rest (live `restPaddock`), bad = continuous grazing (forage/condition penalty) or unrelieved heat (`heatIntakeFactor`, `shelterThermalRelief`). Source-verified.
- **`shearReliefActive`:** real persisted relief state with live consumers in husbandry scoring; not cosmetic.
- **Disclosure gap:** siting/heat are observable after purchase, but there is no sheep-specific pre-buy brief → Medium friction (SH-04).
