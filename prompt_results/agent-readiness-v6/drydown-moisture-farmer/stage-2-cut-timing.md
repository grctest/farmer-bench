# Stage 2: Cut timing

Trace humidity/calibrated dry-down, moisture-coupled loss, soybean shatter, delay, grade and lot creation; verify caller settings cannot replace persisted weather truth.

**Stage verdict: Fully functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`harvest_field` (field-work.ts `field_work/*`); `estimateHarvestMoisture` (crop-completion.ts:1597-1603) uses persisted stand/weather and field microclimate.

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | field-work.ts#harvest_field | source-verified | Pass |
| Executed | harvest-moisture.ts#estimateFieldHarvestMoistureWithHumidityPct:136 → crop-completion.ts:1597 | source-verified | Pass |
| Effective | #moistureCoupledHarvestLossPct:373 → crop-completion.ts:1638; calibrated-weather.ts#soybeanShatterBushelsPerAcre:471 → :1656 | source-verified | Pass |
| Caller-truth integrity | crop-completion.ts:1597-1603 | source-verified | Pass — no caller moisture override |
| Settled/durable | harvestToInventory:2203 | source-verified | Pass |
| Observable | predicted harvest moisture read | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** `harvest_field` (`*`) with settings and `trafficOverride`.
- **Registration and availability predicate:** Mature, trafficable field; work-order prerequisites.
- **Handler / dispatcher validation & normalization:** Dispatcher validates then routes to `createHarvestWorkOrder`; moisture derived from stand/weather, not caller.
- **Engine mutation:** Harvest loss and shatter reduce yield; lot created with moisture and grade.
- **Scheduler / Night caller:** Completion runs in the scheduler system set.
- **Persisted state and invariants:** Lot quantity integer and unique; invariants validated.
- **Observation / alert / recovery:** Predicted harvest moisture read tool available before the cut.
- **Ledger / NAV settlement:** Lot value derived from persisted grade.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
