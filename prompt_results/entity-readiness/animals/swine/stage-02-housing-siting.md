# Stage 2 — Housing and siting (best/worst)

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. Finding SW-04 (no pre-purchase setback brief).

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `HERD_HOUSING_CAPS.swine = 100`, 8-sow cap read at purchase/tick | `engine/livestock-constants.ts:56`, `registry-livestock-sales.ts:1315/:1458-1485` | source-verified |
| Nonexistent/full facility rejected | `registry-livestock-sales.ts:1444-1504` | source-verified |
| `herdWelfare` from persisted housing/density/ventilation | `engine/livestock-welfare.ts:88-133` | source-verified |
| Ventilation/water levers change thermal outcome in-tick | `engine/livestock-ration.ts:800`, `engine/livestock-tick.ts:236-237` | source-verified |

## Full trace

- **Public tool/schema:** `buy_livestock` facility arg; `husbandry_task`/`manage_livestock` water/ventilation levers.
- **Registration/availability:** capacity checked by live caller; no caller-forged facility.
- **Handler:** `buyLivestock` housing-type and structure headroom checks (`registry-livestock-sales.ts:1444-1504`).
- **Engine mutation:** density/ventilation/water state → `heatIntakeFactor` → reserves/gain → health/welfare.
- **Scheduler/Night:** nightly intake/health in `advanceHerdForTick` via `runTick`.
- **Persisted state/invariants:** housing, head, ventilation/water state; `state/invariants.ts:104`.
- **Observation/alert:** post-purchase welfare disclosures; no pre-purchase setback brief (SW-04).
- **Ledger/NAV:** facility cost at purchase; no recurring capital post.
- **Exact symbols:** `HERD_HOUSING_CAPS` `livestock-constants.ts:50/:56`; `herdWelfare` `livestock-welfare.ts:88`; `heatIntakeFactor` `livestock-ration.ts:800`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Caps enforced at buy and tick (pass). Full/nonexistent facility refused (pass). Welfare reads persisted state (pass). Well/neighbour/crop setbacks only in environmental tools, not at purchase (SW-04).
