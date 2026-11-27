# Stage 3 — Ration and nutrition (syrup/winter)

**Verdict: Mostly functional.** Winter target 15 kg, nectar 0.08 kg/day, water draw and starvation debt are live. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Winter target 15 kg, nectar season 60–240, 0.08 kg/day | `apiary.json:14-19`; `src/farmbench/engine/bees.ts:79-92` | source-verified |
| `consumeColonyWater` deducts reserve and stresses nectar/health | `bees.ts:115-125` | source-verified |
| `deriveWinterRisk` from persisted store/deficit/mites | `bees.ts:263-273` | source-verified |
| Syrup feeding mutates store | `tools/livestock/registry-livestock-bees-actions.ts` (`manageBeesFeed`) | source-verified |
| 45-day regrowth / starvation seam | `src/farmbench/engine/apiary-gates.ts` (`FORAGE_DEARTH_*`, `splitGate`) | source-verified |

## Full trace

- **Public tool / exact schema.** `manage_bees action=feed/water/forage`; no caller-declared feed reserve.
- **Handler / engine mutation.** Feeding debits syrup inventory and increments `syrupReserveKg`/value; water draws from `waterL`; dearth stamps `forageDearthTicks`.
- **Night caller.** Apiary night settlement applies starvation debits when reserve hits zero (`WINTER_STARVATION_HEALTH_PER_TICK`, `bees.ts:67`).
- **State + invariants.** `syrupReserveKg`, `waterL`, `winterFeedDeficitKg`, `starvationTicks` persist.
- **Observation / alert.** Feed ETA (`beeFeedTicksRemaining`) and winter-risk band published.
- **Ledger / NAV.** Syrup purchase debited; colony value reflects feed state.
- **Exact source symbols.** `winterFeedRationKg` `bees.ts:86`; `deriveWinterRisk` `:263`; `consumeColonyWater` `:115`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Mowing a flower strip inside the regrowth window creates a persisted dearth that raises `deriveWinterRisk` and starvation debits — source seam present (not runtime-probed).
- Feed in → honey/stores out mass balance is persisted. Pass.
