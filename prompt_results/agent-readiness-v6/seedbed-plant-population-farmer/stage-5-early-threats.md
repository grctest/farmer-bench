# Stage 5 - Early threats (crusting, frost, replant)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_replant_advice`, `get_field_status`, `plant_field replant:true`, `terminate_crop` registered. |
| Reachable | pass | Replant requires a failed/thin stand and remaining GDD. |
| Executed | pass | `src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction` (live callers pass actual texture; `crustingStandFactor` is deprecated), `#frostKillFactor`, `#replantTriggered` run inside `src/farmbench/engine/agronomy.ts#createAgronomySystem`. |
| Effective | pass | Emergence loss reduces stand population; frost kills a tender stand; replant advice reflects remaining-GDD feasibility. |
| Observable / recoverable | pass | Advice names the field state and the recovery tools (`terminate_crop` then `plant_field replant:true`). |
| Settled / durable | pass | Stand population persists.
| Repeatable / economical | pass | One replant path per stand.

## Trace

- Engine: `crustingEmergenceLossFraction`, `frostKillFactor`, `replantTriggered`, `createAgronomySystem`.
- Persisted state: stand population/stage.
- Observation/alert: replant advice.
- Ledger/NAV: stand value.
- Exact symbols as above.

## Notes

No defect found; replanting is not automatic.
