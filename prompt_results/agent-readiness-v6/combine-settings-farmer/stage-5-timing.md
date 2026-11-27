# Stage 5: Timing

Combine work-window suitability, trafficability, forecast frost, calibrated dry-down/shatter, moisture loss and operator skill; verify revalidation on queued activation.

**Stage verdict: Fully functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`assessWorkWindow` (work-windows.ts:122), `isTrafficable` (soil.ts:630), `estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct`, `workerSkillFactor` (workforce.ts:1114).

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Executed | observability.ts:2154/2508; crop-completion.ts:1597/1638/1363 | source-verified | Pass |
| Effective | work-windows.ts#workWindowAlerts:221 → observe-views.ts:2893 | source-verified | Pass |
| Caller override | trafficOverride priced | source-verified | Pass |
| Revalidation | registry-work-order-activation.ts gates | source-verified | Pass source-side |
| Settled/durable | completion-time effects | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** Reached through `harvest_field` with settings and traffic override.
- **Registration and availability predicate:** Mature crop; trafficable field by default; `trafficOverride` explicit and priced.
- **Handler / dispatcher validation & normalization:** No separate timing handler; conditions resolve at completion.
- **Engine mutation:** Loss factors applied at completion from persisted weather and skill.
- **Scheduler / Night caller:** Queued orders activate through `maybeActivateCropWorkOrder` with machine/window gates.
- **Persisted state and invariants:** Order state and machine conditions validated.
- **Observation / alert / recovery:** `workWindowAlerts` surfaced in observation.
- **Ledger / NAV settlement:** Loss reaches lot value.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
