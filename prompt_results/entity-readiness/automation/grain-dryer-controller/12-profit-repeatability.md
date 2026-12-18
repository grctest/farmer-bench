# Stage 12: Profit, invariants and repeatability

**Stage verdict: Not verifiable** (runtime) - evidence class **source-derived arithmetic** plus **source-verified** invariants (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | Capital, rule, service, sale and status tools are registered. |
| Reachable | PARTIAL | Purchase requires 60 acres; the served dryer is unreachable. |
| Executed | FAIL | The Night effect never dries a lot. |
| Effective | FAIL | No production, quality or economic variable changes. |
| Observable and recoverable | PARTIAL | Status and alerts exist; some remedies misdirect. |
| Settled and durable | PASS | Ledger and NAV bucket post once; asset state persists. |
| Repeatable and economical | FAIL | Repeating the season repeats the costs with no benefit. |

## Trace

| Element | Value | Evidence class |
|---|---|---|
| Public tool/action and schema | `buy_automation`, `set_automation`, `service_automation`, `sell_automation`, `get_automation_status`, `get_power_status`. |
| Registration/availability predicate | Operations domain, `M/A/E` (mutations) and `*` (reads). |
| Handler | `buyAutomationAsset`, `chargeAutomationAnnualMaintenance`, `chargeAutomationLabourNight`, `executeAutomationAsset`, `serviceAutomationAsset`. |
| Engine mutation | Asset purchase, condition wear, fuel post, labour/maintenance posts; no drying. |
| Scheduler/Night caller | `createSchedulerSystem` → `runNightAutomations`. |
| Persisted state/invariants | `assertStateInvariants` covers automation cap/condition, power parity, dryer state, drying batches and ledger cash equality. |
| Observation | `get_automation_status`, `get_power_status`, observation automation/power views. |
| Ledger/NAV settlement | Equipment/cash purchase; utilities/cash maintenance; equipment/cash service; fuel_expense/cash drying fuel; automation NAV bucket at capital × condition. |
| Exact source symbol | `src/farmbench/engine/automation-assets.ts`, `src/farmbench/engine/automation.ts`, `src/farmbench/engine/automation-effects.ts`, `src/farmbench/engine/scheduler/capacity.ts#overheadReserveHoursForState`. |

## Fixed-seed year (source-derived, not executed)

Parameters: seed `1`, ruleset `realism_v1`, canonical `standard` opening, 365 days. No run was performed.

### As implemented (no dryer asset can exist)

| Line | Cents | Basis |
|---|---|---|
| Capital at purchase | 0 net NAV | cash -900,000, automation bucket +900,000 |
| Annual maintenance | -70,000/yr | `chargeAutomationAnnualMaintenance`, day 1 |
| Still-required labour | -164,250/yr | 0.25 h/day × 1,800c/h × 365 |
| Service | 0 | condition never falls (no executed work) |
| Fuel | 0 | no drying |
| Capacity benefit | +0.25 h/day reserve relief | `netHoursSavedPerDay` in `overheadReserveHoursForState` |
| Realized drying benefit | 0 | `AUTOMATION_NO_DRYER` every Night |
| Holding NAV delta vs. never buying (first year) | about -164,250 if bought after day 1; about -234,250 if held through a day-1 charge | recurring posts only |
| Forced-basis delta at terminal | about -524,250 (or -594,250) | plus 0.4 × 900,000 haircut |

The 0.5 h/day saved is only a capacity-reserve credit; it posts no cash. The controller is a cost-only asset.

### Hypothetical with a persisted dryer (not reachable today)

One Night: 9 h window × 500 bu/h = 4,500 bu accepted from a 20%-moisture lot dried to 15% (5 points).

| Line | Cents | Basis |
|---|---|---|
| Fuel | about 229,905 | 4,500 × 5 × 0.02 gal = 450 gal = 1,703 L × 135c/L (no bulk tier) |
| Avoided commercial fee | about 135,000 | 4,500 × 5 × 6c (corn band 4-8 midpoint) |
| Net drying disadvantage | about -94,905 per Night | before service and fixed costs |
| Service wear | -3,500 | 5 condition points × 700c |
| Fixed costs | -234,250/yr | maintenance + labour |

Even granting the most favorable assumptions, the metered fuel is above the fee it avoids and the fixed costs dwarf any benefit. The controller cannot pay back 900,000c within the 365-day horizon.

## Invariants and repeatability

- **Invariant hub.** `assertStateInvariants` runs `assertLeverageState` (automation cap, condition 0..100, power bounds), `assertPowerAvailabilityParity` (opt-in), `assertDryerAssetState`, `assertDryingBatchState` and the ledger-cash equality, so a corrupt asset or batch fails at the phase boundary.
- **Second season.** Condition, `lastMaintenanceYearIndex`, installation stamps and rule bindings are persisted; a second year would charge maintenance again and keep the same dead effect. This is source-verified, not run.
- **No committed artifact exercises the asset.** The scripted driver never buys automation or a dryer, and the entity-readiness tests inject `state.dryer` by hand, so no committed run demonstrates a working controller.

## Technical vs. economic result

- **Technical support:** partial - the shell is wired; the core drying loop is not reachable.
- **Economic result:** not viable - negative in every modeled case, and the as-implemented realized benefit is exactly zero.

## Findings

- `GDC-01` **Critical**, `GDC-02` **High**, `GDC-03` **High** as detailed in findings-and-fixes.md.

Back to the [pack index](README.md).
