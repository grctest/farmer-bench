# Stage 2 — Housing and siting (freestall/parlor/bulk tank)

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. Finding DC-05 (no pre-purchase brief).

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| 40-head cap and facility capacity enforced at purchase/tick | `livestock-constants.ts:57`, `registry-livestock-sales.ts:1458-1504` | source-verified |
| Tank temperature / full dump at 9°C persisted and advanced | `engine/dairy-operations.ts:264-298` (`honeyStorageTempC` pattern), `engine/observe-alerts.ts:1248` | source-verified |
| `herdWelfare` reads persisted housing/stall state | `engine/livestock-welfare.ts:88-133` | source-verified |
| Full dump is a real loss event | `engine/dairy-operations.ts`, `engine/livestock-tick.ts` | source-verified |

## Full trace

- **Public tool/schema:** `buy_livestock` facility arg; `manage_livestock`/`husbandry_task` cooling/tank levers.
- **Registration/availability:** capacity checked live; no caller-forged facility.
- **Handler:** `buyLivestock` housing-type/structure headroom checks; tank state advanced in tick.
- **Engine mutation:** stall cleanliness, tank temperature, cooling state → health/milk quality; warm tank posts dump loss.
- **Scheduler/Night:** tank/milking state advanced nightly (`runTick`).
- **Persisted state/invariants:** facility, tank temp, cleanliness; `state/invariants.ts:104`.
- **Observation/alert:** tank temp/cleanliness after purchase (`observe-alerts.ts:1248`); no pre-purchase brief (DC-05).
- **Ledger/NAV:** facility cost at purchase; dump loss in ledger; herd value in NAV.
- **Exact symbols:** `HERD_HOUSING_CAPS` `livestock-constants.ts:50/:57`; `herdWelfare` `livestock-welfare.ts:88`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Caps enforced at purchase/tick (pass). Tank temp/cleanliness persisted and consequential (pass). Agent cannot see tank/stall risk before buying (DC-05).
