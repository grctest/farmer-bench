# Verification ledger

Method: read the non-test `lat.md` documents, `README.md`, the prompt, and the cited source
files/symbols. Every claim in this folder is source-derived. No app, dispatcher probe, season, or
model provider was run, so runtime behavior is **not re-probed**.

## Claims checked against source

| Claim | Evidence |
|---|---|
| Deadline is day 280 and crop-year scoped | `water-rights.ts#WINTERISATION_DEADLINE_DAY`, `#winterisationStatus` |
| Burst requires overdue + freeze + unwinterised | `water-rights.ts#burstPipeOutcome` |
| Burst is checked at Night only | `agronomy-field-weather.ts` (`phase === 'night'` gate) |
| Burst bill posts once per field-year | `agronomy-charges.ts#burstIrrigationRepairOnceKey` |
| One burst notice per field-year | `NOTICE-BURST-PIPE-${field.id}-${yearIndex}` |
| Repair clears the stamp and marker | `water-rights.ts#clearBurstFromField` |
| Repair tool avoids a second charge | `infrastructure.ts` (`burstCostPosted`) |
| Irrigation is blocked while burst is live | `water-rights.ts#applyBurstFromField` |
| Winterisation fee is 6,000c and posts at creation | `registry-work-orders.ts#createWinteriseIrrigationWorkOrder` |
| Winterisation stamps the field | `water-rights.ts#applyWinteriseCompletion` |
| Direct path is labour-free | `createWinteriseIrrigationWorkOrder` (no machine branch) |
| `servicePivot` does not winterise | `water-operations.ts#servicePivot`; caller warning |
| Paired lens prices soil water/N | `lifecycle-drivers-environmental.ts` |
| Observation exposes deadline/dueCount/forecast | `observe-views.ts` winterisation block |

## Not performed (per batch rules)

- `bun test`, `bun run check`, `lat check`, or any full gate chain.
- `farmbench run`/`season`, dispatcher probes, or any live provider call.
- Any edit to source, tests, catalogs, configuration, or `lat.md/`.

## Open questions for a runtime pass

1. With seed 1, does a sub-zero night occur after day 280, and does the 65,000c bill post?
2. Can a winterise work order be cancelled after the fee posts (IW-02)?
3. Does a repaired field really avoid a second burst that year (IW-01)?
4. Does the Night posting overdraw cash (IW-08)?
