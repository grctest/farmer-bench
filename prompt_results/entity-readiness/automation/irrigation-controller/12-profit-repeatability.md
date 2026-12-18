# Stage 12: Profit, invariants and repeatability

**Stage verdict: Not verifiable** - no fixed-seed 365-day run was executed (the operator forbids tests and probes). The source-derived economic arithmetic is **negative** within the horizon.

Reasoning basis: fixed seed `entity-irrigation-1`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. No runtime probe; runtime behaviour is **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | All tools in the loop are registered (`buy_automation`, `set_automation`, `service_automation`, `sell_automation`, `get_automation_status`, `get_power_status`, `manage_water_ops`, `inspect_pivot`, `activate_work_order`, `buy_water_right`, `buy_machine`, `configure_machine`). |
| Reachable | PARTIAL | The pivot marker and exact asset binding have provider-schema friction (IC-M1, IC-M2, IC-M3, IC-M4). |
| Executed | PARTIAL | Tuning and the work-order proposal run at Night; the order needs activation and a pivot machine to deliver water. |
| Effective | PARTIAL | Water reaches soil, but permit/energy settlement is skipped on zoned fields (IC-H1). |
| Observable and recoverable | PASS | Status, observation, alerts and power readouts (Stage 9). |
| Settled and durable | PASS | NAV bucket, maintenance, labour upkeep and resale post once per event; state persists across the year boundary. |
| Repeatable and economical | FAIL (arithmetic) | Payback exceeds the horizon; see below. |

## Reconciliation (source-derived arithmetic)

Assumes the controller is bought on day 1, kept all year, and one tracked pivot:

| Line | Cents | Basis |
|---|---|---|
| Capital (one-time) | -1,200,000 | `AUTOMATION_ASSET_PROFILES.irrigation_controller.capitalCents` |
| Annual maintenance | -90,000 | `chargeAutomationAnnualMaintenance`, day 1 |
| Residual labour charge | -164,250 | 0.25 h/night x 1,800 c/h x 365 (`DIRECT_LABOUR_CENTS_PER_HOUR`) |
| **Year-1 cash cost** | **-1,454,250** | |

| Offset | Cents | Basis |
|---|---|---|
| Schedulable capacity credit | +164,250 at most | `netHoursSavedPerDay` 0.25 -> `overheadReserveHoursForState`; 0.25 x 365 x 1,800, only if the freed hours are used |
| Pivot uniformity repair | bounded | `pivotUniformityFactor` is 1 at >= 85, so the +2/night tuning has zero water value once the pivot reaches 85 |

Uniformity is bounded, not perpetual: at 60% uniformity the factor is `0.55 + 60/200 = 0.85`; 13 nights of +2 reaches 85 and factor 1. The whole gain (0.15 factor) is worth about 0.9 mm extra effective water per 6 mm pass on 40 acres (145,687 L). Even generously pricing corn at 0.4 bu/ac per mm and 500 c/bu, ten passes are worth about 72,000c - less than one year's maintenance.

Best-case annual net with both offsets fully realized: `164,250 + 72,000 - 164,250 - 90,000 = -18,000c` (and `-90,000c` once the pivot is at 85). Payback on 1,200,000c is therefore longer than 16 years in the most generous case, and never in the ordinary case - far beyond the 365-day scored horizon.

The direct alternatives are far cheaper: `manage_water_ops` pivot service costs 6,000c for +8 uniformity (or fills an unmetered pivot to 95), and `inspect_pivot` service clears clogs to 95. The controller's marginal uniformity value over those paths is small.

Dependent capital not included above: an `irrigation_pivot` machine is 12,000,000c (lead time 28 days) and a water right is separately priced. The controller cannot deliver field water without them (`irrigationPivotFor` requires `equipmentId === 'irrigation_pivot'`).

## Invariants and repeatability

- `assertStateInvariants` validates the asset list (cap, known kind, condition 0..100) through `assertLeverageState`, and the optional power-availability parity when `powerAvailabilityBucketEnabled` is set.
- A second season keeps `conditionPct`, the rule list and `installedYearIndex`; `lastMaintenanceYearIndex` makes the annual charge bill once per year.
- No golden or reference artifact was regenerated or run.

## Findings

No new code finding. Economic result: **not viable within the horizon** on source arithmetic; no seed establishes entity profitability. Technical support remains **partially functional** (IC-H1, IC-H2 and the schema gaps).
