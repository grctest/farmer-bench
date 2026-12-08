# Gate 6 — Observable and actionable

`get_herd_status`, `get_herd_health_status`, reserve and care alerts must disclose cause,
severity, ids, deadline and enabling tool before irreversible loss.

## Trace tuple

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Care reasons | feed/water/bedding/pen/vet/inspection + empty reserve | `careStatus` (`care.ts:402-453`) | source-verified |
| Reserve alerts | feed cover, frozen water, falling condition | `reserveAlerts` (`livestock-reserves.ts:765-824`) | source-verified |
| Nutrition share alerts | worst hunger/thirst, affected head | `nutritionShareAlerts` (`livestock-reserves.ts:867`) | source-verified |
| Health programme alerts | overdue task, high past 30d | `herdHealthAlerts` (`herd-health-programme.ts:469-485`) | source-verified |
| Tick notices | CARE_OVERDUE, WATER_AVAILABILITY_LOW, HERD_PREVALENCE, DYSTOCIA, DISPOSAL preview | `livestock-tick.ts:451-467, 217-229, 1182-1198, 984-996`; `disposalCompoundingPreview` (`livestock-husbandry.ts:1602`) | source-verified |
| Enabling tool | each alert names a resolvable tool (e.g. `manage_livestock action=feed`) | `livestock-reserves.ts:800`, `herd-health-programme.ts:482` | source-verified |
| Aggregator | `buildObservation` | `observe.ts:2931` | source-verified |

## Verdict

Functional for the reserve/care/health-programme/disposal-preview legs. Notices carry
codes and enabling tools; the disposal preview is published even when the charge is not
posted by the feature flag contract.

## Gap

The beef-specific observation set is limited to the shared herd observation. A missed
colostrum window *is* covered by a generic alert: `observe-alerts.ts:2762-2774` emits
`colostrum:window:<herd>` with `enablingTool: 'give_colostrum'` when the window is open
and calves are un-fed, and `observe.ts:2931` publishes it through `buildObservation` -
so the earlier statement that no deadline alert exists beyond the mortality input is
corrected here (source-verified). `milkHold` and some grade/hold readouts remain
dairy-specific and are not applicable to beef.
