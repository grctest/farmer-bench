# Stage 02 — Housing and siting: best and worst

## Scope

Stocking-density cap enforcement, confined/facility assignment, welfare from
persisted housing/density/ventilation, water and ventilation levers changing
thermal outcome in the same tick.

## Evidence matrix

| Gate | Result | Evidence class | Notes |
|---|---|---|---|
| Exposed | Pass | source-verified | `buy_livestock` `facilityId`/`housingId`; `manage_housing`; `manage_livestock action:microclimate` |
| Reachable | Pass | source-verified | phase `M/A/E`; no hidden prerequisites |
| Executed | Pass | source-verified | bad `facilityId` → `UNKNOWN_ID`; full facility → `HOUSING_CAP_EXCEEDED`; over species cap → `HOUSING_CAP_EXCEEDED` |
| Effective | Partial | source-verified | density/welfare use `HERD_HOUSING_CAPS.swine`; facility design capacity and `au_factor` never read by tick/welfare |
| Observable | Pass | source-verified | `herdWelfare` issues (`overstocked`, `crowded bunk`, `too few trough spaces`, `unheated creep zone`), `ventilationAirflowHours` in detail |
| Settled & durable | Pass | source-verified | `housingId`/`facilityId` persisted on herd; welfare computed from persisted state; `herdWelfare` feeds processor price |
| Repeatable | Pass | source-verified | same rules apply to every tick |

## Trace

| Layer | Detail | Symbol | Evidence |
|---|---|---|---|
| Tool / schema | `buy_livestock {species, head, housing, housingId, facilityId}` | `livestock.ts:151-190` | source-verified |
| Registration / availability | `buy_livestock` M/A/E; `manage_housing` in housing domain | `housingToolEntries` | source-verified |
| Handler (acquisition) | species cap 100 across herds (unconditional), housing struct capacity via `checkHousingCapacity`, `facilityId` species-match + `design_head_capacity` check | `registry-livestock-sales.ts:2001-2047,2170-2198` | source-verified |
| Engine mutation (housing) | `herd.housingId`/`herd.facilityId`, `bunkCmPerHead`, trough spaces persisted | `buyLivestock`; `manageLivestock action:microclimate` | source-verified |
| Scheduler / Night | tick density `densityRatio = head / HERD_HOUSING_CAPS[species]` → overstock penalty above 85%; heat `densityRatio` → intake | `livestock-tick.ts:260,1132` | source-verified |
| Persisted state / invariants | herd record; `assertLivestock` bounds reserves/health/sowHead | `invariants-livestock.ts:539` | source-verified |
| Observation / alert | `herdWelfare` report; tick raises `HERD_ATTRITION`; feed/water shortage alerts | `livestock-welfare.ts:97-190`; `observe-alerts.ts` | source-verified |
| Ledger / NAV | welfare affects processor payout multiplier via `processorDeliveryAcceptance`; no direct housing cost (facilities unpriced) | `livestock-processing.ts:1006` | source-verified |
| Levers | `ventilationAirflowHours` persisted by `manage_livestock action:microclimate`; `heatIntakeFactor` consumes airflow/density/water | `livestock-ration.ts:936-1010`; `livestock-husbandry.ts:216-241` | source-verified |

## Findings

- **SW-05 (Medium)** — facility capacity is not a density denominator; only
  the species cap (100) is. Three facilities (1000/2400/3500 head) never bind
  the tick/welfare; facilities carry no cost.
- **SW-07 (Low)** — an unknown `housingId` is silently ignored rather than
  rejected.
- **SW-10 (Low)** — no ventilation chore in `CARE_TASK_SPECS`; ventilation is
  only `manage_livestock action:microclimate`.

## Verdict

**Reachable and partially effective.** Stocking cap and welfare density are
live and consequential; facility capacity and cost are not wired into the
daily path (SW-05).

