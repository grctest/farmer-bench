# Stage 1 - Orientation

**Verdict: Exposed and Effective in source; runtime not re-probed.**

Before another pass the agent can read the persisted seedbank, herbicide carryover and same-mode resistance, plus crop stage and the precision of the last scouting read. Reads are `get_field_status`, `scout_field`, `scout_field_visit focus=weed` and `get_scouting_history`.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `get_field_status` | `src/farmbench/tools/registry/observability.ts#getFieldStatus` | source-verified |
| Exposed | `scout_field` | `field-work.ts:690-1065` | source-verified |
| Exposed | `scout_field_visit focus=weed` | `info-economy.ts:600-756` | source-verified |
| Exposed | `get_scouting_history` | `info-economy.ts:756-780` | source-verified |
| Reachable | walk needs a stand; visit needs cash + hours | `NO_CROP` (`field-work.ts:730-737`); `INSUFFICIENT_FUNDS`/hours (`info-economy.ts:630-641`) | source-verified |
| Executed | reads persisted field state | `field.weedSeedbank`, `field.herbicideCarryover`, `field.scoutingHistory` | source-verified |
| Effective | seedbank stage band | `weedStageFromSeedbank` (`crop-operations.ts:1088`, alerts `observe-alerts.ts:2266-2267`) | source-verified |
| Effective | resistance visible | `sprayResistanceDecision` (`field-work-resistance.ts:36-39`) published at `field-work.ts:952-960` | source-verified |
| Effective | carryover alert names the decay authority | `weed:{field}:carryover` alert (`observe-alerts.ts:2325-2345`) | source-verified |
| Effective | scouting precision | `noiseMultiplier` + sensor/subscription multipliers (`field-work.ts:843-853`) | source-verified |
| Observable | weed ladder with prices | `weedLadder` block (`field-work.ts:995-1006`) | source-verified |
| Settled | n/a (reads only; paid visit posts in stage 2 note) | no field mutation by `scout_field` | source-verified |
| Repeatable | bounded history | 12 entries per field (`field-work.ts:947-950`) | source-verified |
| Runtime | a season | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Seedbank is persisted state, not a caller value | `field.weedSeedbank` written by Night and completion | source-verified |
| Carryover is persisted and decays | `field.herbicideCarryover` + `decayHerbicideCarryover` | source-verified |
| Resistance is derived from completed work | `fieldMoaResistance` (`agronomy.ts:620`) | source-verified |
| Alerts distinguish persisted inputs from projections | alert `basis`/`settlementInput` fields (`observe-alerts.ts:2255-2275`) | source-verified |

## Gaps

- None established.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
