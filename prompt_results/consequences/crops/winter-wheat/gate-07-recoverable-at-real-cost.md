# Gate 7 — Recoverable at real cost (`winter_wheat`)

Gate verdict: **Partial**

| Trace | Value |
|---|---|
| Public tool/action and schema | `plant_field` with `replant`; Feekes-timed spray; drying/aeration; disposal |
| Registration / availability | Failed/recommended stand (`registry-work-order-planting.ts:761-771`) |
| Handler | Replant branch (`crop-completion.ts:770-773`) |
| Engine mutation | New stand; paid seed |
| Scheduler/Night caller | Crop tick |
| Persisted state / invariants | Residual compaction/seedbank |
| Observation / alert | `REPLANT_REQUIRED` with advisory economics |
| Recovery action | Replant/spray/dry/dispose |
| Buyer / disposal gate | Refused lots to disposal |
| Ledger / NAV settlement | Seed once |
| Source symbol | `crop-completion.ts#fungicideSprayedAtHead` (`:1283-1307`) |
| Evidence class | source-verified |

## Assessment

Replant, head-timed fungicide and drying are reachable and charged. Recovery from a **missed harvest window** is not possible except by terminating the stand; that is the key limit. [Enhanced: on the default zoned path there is no window to miss - zoned harvest is not window-checked - so this limit applies to the whole-field path.]
