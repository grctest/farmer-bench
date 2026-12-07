# Stage 08 - Harvest timing: right, too early, too late (potato)

**Stage question:** Does the Aug 15-Oct 15 window price early (immature, thin-skinned, poor storability) and late (blight, frost, mud) lifts through moisture coupling, and does it publish a blight/frost/drydown forecast before the agent books the harvester? Is potato moisture not silently priced as grain moisture?

**Evidence class:** source-verified. Runtime: not re-probed.

## Seven gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | `get_field_status`, `harvest_field`. |
| Reachable | Pass | source-verified | Harvest needs machine + matured crop. |
| Executed | Pass | source-verified | Harvest completion settles. |
| Effective | Pass | source-verified | Early/late penalties reach grade and loss. |
| Observable & recoverable | Pass | source-verified | Cure forecast and frost gate surfaced. |
| Settled & durable | Pass | source-verified | Grade/moisture persist on lot. |
| Repeatable & economical | Partial | source-verified | No executed season. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Window Aug 15-Oct 15, offset 0 | `potato.json:42-52` | source-verified | confirmed |
| Harvest moisture estimate | `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` | source-verified | confirmed |
| Moisture-coupled loss | `harvest-moisture.ts#moistureCoupledHarvestLossPct` | source-verified | confirmed |
| Drydown | `src/farmbench/engine/harvest.ts#drydownMoisture` | source-verified | confirmed |
| Moisture discount | `harvest.ts#moistureDiscountCents` | source-verified | confirmed |
| Root lots suppress bushel test weight | `crop-completion-harvest.ts:1270-1285` (root lots have no test weight; null persisted) | source-verified | confirmed |
| Early lift penalty | `crop-quality.ts#potatoCureOutcome` `daysBeforeMaturity` early penalty + grade caps at 10/20 days (`crop-quality.ts:162-193`) | source-verified | confirmed |
| Frost gate | `src/farmbench/engine/weather.ts#frostHarvestGate`; `water-rights.ts#frostHarvestGateForField` | source-verified | confirmed |
| Pre-harvest forecast | `observe-views.ts:2103` `potatoFieldCureForecast` | source-verified | confirmed |

## End-to-end trace

1. **Tool** - `harvest_field`.
2. **Schema** - field, header/machine, settings.
3. **Handler** - `registry-work-order-harvest.ts#createHarvestWorkOrder`.
4. **Engine mutation** - `crop-completion-harvest.ts` harvest apply: moisture, delay, early-lift, blight -> grade/value.
5. **Scheduler/Night** - harvest order activation binds the `potato_harvester_2row`.
6. **Observation** - cure forecast, frost gate, moisture estimate.
7. **Ledger/NAV** - harvest costs; lot value.
8. **Invariants** - lot unit/quantity safe-integer invariants.

## Source-verified specifics

- Harvest moisture for potato/root uses the catalog root profile (75-80% typical), and `testWeight` stays `null` because the root profile publishes none, so potato is not priced through grain test-weight bands (`crop-completion-harvest.ts:1270-1285`).
- `daysBeforeMaturityForStand(stand)` is passed only for potato (`crop-completion-harvest.ts:677`), and caps grade at US No.2 after 10 early days and sample after 20 (`crop-quality.ts:178-193`).
- Blight pressure at harvest is threaded from the field's persisted `cropQuality.blightPressure` (`crop-quality.ts:914-916`).

## Gaps

- No probe confirms the frost gate blocks a potato harvest.
- The prompt asks for a drydown forecast in `get_field_status`; the cure forecast and predicted harvest moisture read exist (`registry/w3-read-tools.ts#predictedHarvestMoistureFor`), but no single field-status field named "drydown forecast" was located - recorded as uncertainty, not a defect.
