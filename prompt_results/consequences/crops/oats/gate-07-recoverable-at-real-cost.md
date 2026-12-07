# Gate 7 — Recoverable at real cost (`oats`)

Gate verdict: **Partial**

| Trace | Value |
|---|---|
| Public tool/action and schema | `plant_field` with `replant`; drying/aeration; disposal |
| Registration / availability | Failed/recommended stand (`registry-work-order-planting.ts:761-771`) |
| Handler | Replant branch (`crop-completion.ts:770-773`) |
| Engine mutation | New stand; seed charged in bushels |
| Scheduler/Night caller | Crop tick |
| Persisted state / invariants | Residual compaction/seedbank |
| Observation / alert | `REPLANT_REQUIRED` with advisory economics |
| Recovery action | Replant/dry/aerate/dispose |
| Buyer / disposal gate | Refused lots to disposal |
| Ledger / NAV settlement | Seed expense once |
| Source symbol | `timing-curves.ts#replantEconomics`; `REPLANT_TRIGGERS.oats` (`:533-539`) |
| Evidence class | source-verified |

## Assessment

Replant advice exists for oats (unlike `corn_early`) and replant is paid once. `replantEconomics` is advisory; the real charge is the new seed order. The odd-acre whole-bushel constraint (O-02) also applies to replant.
