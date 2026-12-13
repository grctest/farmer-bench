# Stage 11: Failure modes and recovery

Verdict: **Functional**. Refusals are coded, non-destructive and name recovery.

## Evidence matrix

| Failure | Code / source | Destructive? | Recovery |
|---|---|---|---|
| Underpowered tractor | `IMPLEMENT_INCOMPATIBLE` `src/farmbench/engine/machinery.ts:949-963`; `machine-capability.ts:870-880` | No | Bind a ≥75 hp tractor |
| Wet/rained-on windrow | `PREREQUISITE` at completion `src/farmbench/engine/forage.ts:930-932`; severe moisture `WET_BALING_COMBUSTION_RISK` `922-923` | Fuel already spent; no bale minted | Cure further (`manage_forage status`) |
| Untrafficable field | `FIELD_NOT_TRAFFICABLE` (field-work gate) | No order | Dry out, or `trafficOverride:true` |
| Missing operator | activation gate; `OPERATOR_EXHAUSTED` on resume (`src/farmbench/engine/scheduler/carry-over.ts`) | No | Hire/assign or wait |
| Combustion-risk bales | risk stamped `forage.ts:1025-1038`; Night burn `731-800` | Partial kg loss | Sell/feed early, dry bales |
| Grounded/broken baler | `MACHINE_OUT_OF_SERVICE` `machine-capability.ts:124-131, 186-197`; pause `machinery-system.ts:567-578` | Order paused | `repair_machine` / `schedule_maintenance` |
| Failed cold start | `COLD_START_REFUSED` `machine-capability.ts:286-300` | No | `refuel` winter diesel / thaw |
| Rejected repair | `VALIDATION_ERROR`/`NO_OPERATOR` `machinery-repair.ts:136-260` | No | Fix args or assign a hand |
| Full storage | `STORAGE_FULL` `forage.ts:997-1020` | No bale/lot minted; windrow stays | Other storage or `sell_forage` |
| Failed auction | reserve not met `machinery.ts:2091`; relist fee `machinery-auction.ts:364` | Machine retained | Relist or sell elsewhere |

## Recovery integrity

- No double-bale on retry: the windrow is marked `baled` in the same write and
  the lot id comes from a persisted sequence (`forage.ts:1040-1080`).
- Repair retries are once-keyed (`repairCompletionKey`).
- No rejected job creates bales, feed value or cash: the refusal returns the
  input state (or a notice-only state) before any lot or ledger write.
