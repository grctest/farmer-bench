# Gate 7 — Recoverable at real cost (`soybean`)

Gate verdict: **Partial**

| Trace | Value |
|---|---|
| Public tool/action and schema | `plant_field` with `replant`; drying/aeration; disposal |
| Registration / availability | Failed/recommended stand (`registry-work-order-planting.ts:761-771`) |
| Handler | Replant branch (`crop-completion.ts:770-773`) |
| Engine mutation | New stand; seed charge |
| Scheduler/Night caller | Crop tick |
| Persisted state / invariants | Residual compaction/seedbank |
| Observation / alert | `REPLANT_REQUIRED` with advisory economics |
| Recovery action | Replant/dry/aerate/dispose |
| Buyer / disposal gate | Refused lots to disposal |
| Ledger / NAV settlement | Seed once |
| Source symbol | `timing-curves.ts#replantEconomics` |
| Evidence class | source-verified |

## Assessment

Replant and post-harvest recovery are reachable and charged. `replantEconomics` is advisory; the
real charge is the new seed order.
