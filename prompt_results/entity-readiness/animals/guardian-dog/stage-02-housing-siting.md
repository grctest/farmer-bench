# Stage 2 — Housing and siting (yard)

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. Finding GD-03 (shared cap).

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `HERD_HOUSING_CAPS.guardian_dog = WORKING_DOG_CAP = 4` | `livestock-constants.ts:10/:58` | source-verified |
| Missing cap handled safely (no implicit unlimited cap, no crash) | `registry-livestock-sales.ts:1323`, `livestock-ration.ts:200-208` | source-verified |
| Yard/shelter persisted; welfare reads outdoor exposure | `engine/livestock-welfare.ts:88-133` | source-verified |

## Full trace

- **Public tool/schema:** `buy_livestock` housing arg; yard/shelter levers via husbandry.
- **Registration/availability:** cap enforced by live caller.
- **Handler:** `buyLivestock` housing check then species cap (`registry-livestock-sales.ts:1444-1485`).
- **Engine mutation:** housing/yard state → health/welfare; no crash when species ration/cap table consulted.
- **Scheduler/Night:** nightly welfare via `advanceHerdForTick` (`runTick`).
- **Persisted state/invariants:** `housing`, `head`, health; `state/invariants.ts:104`.
- **Observation/alert:** yard/shelter state in `buildObservation`.
- **Ledger/NAV:** no recurring capital post.
- **Exact symbols:** `HERD_HOUSING_CAPS` `livestock-constants.ts:50/:58`; `herdWelfare` `livestock-welfare.ts:88`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Brief's "no housing cap" premise is stale — cap is 4 and shared (GD-03). Missing ration/cap entry fails safe (pass). Yard exposure consequential (pass).
