# Stage 4 — Zone blocks

**Verdict: partially functional.** Whole-field and zoned creation share one per-zone scan, but target-zone validation and parity of legal inputs between creation and activation are incomplete.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | zone-scope properties on `spray_field`; `checkZoneSprayBlocks` takes `targetZoneIds` | source-verified |
| Reachable | pass | unknown zone ids are validated at creation (`acresForZoneCreate` / `zoneScopeRefusal`) | source-verified |
| Executed | pass | per-zone scan over `targetZoneIds`; standard path wraps the single field id | source-verified |
| Effective | partial | per-zone annual rate from `zoneSpray[zone].sprayRateByProduct`; stage falls back to the field stand for every zone | source-verified |
| Observable | pass | each block carries `zoneId`, `reason`, optional `detail`; deduplicated per zone/reason | source-verified |
| Settled/durable | pass | blocks prevent order creation; no partial state | source-verified |

## Trace

- Tool: `spray_field` zone properties; `activate_work_order` for queued orders.
- Handler: `checkZoneSprayBlocks` (`work-order-label-checks.ts:325`), `checkStandardSprayBlocks` (476).
- Engine mutation: none in the checker; creation writes the order when no block.
- Scheduler/Night: activation gate (`registry-work-order-activation.ts:715`).
- Persisted state: `field.zoneSpray` per-zone rates; `field.sprayRateByProduct` field total.
- Observation: block objects.
- Symbols: `ZoneSprayLegalContext`, `LabelPolicy`.

## Notes

- Creation legal context (`sprayLegalContextWithBuffer`) derives harvest day from a pending harvest order, hours since application from `field.rei.untilTick`, plant-back from field stamps and distance from the nearest sensitive neighbour/water. Activation (`registry-work-order-activation.ts:700-720`) takes only caller-provided `harvestDay`, `hoursSinceApplication`, `plantBackElapsedDays`, `distanceToSensitiveM`; plant-back and distance are re-derived inside `checkZoneSprayBlocks` from field state, but harvest day and hours since application are not (LA-3). An order created legally can therefore be activated after a harvest order comes due inside PHI without a PHI re-check; the harvest itself is still PHI-blocked downstream (`crop-completion-harvest.ts:861-881`, `crop-zones.ts`).
- Stage is field-level for all zones (`stage = fieldStage`), acknowledged in-source as a pending D-track fold-in.
