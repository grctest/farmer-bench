# Gate 7 — Recoverable at real cost (`corn_early`)

Gate verdict: **Partial**

| Trace | Value |
|---|---|
| Public tool/action and schema | `plant_field` with `replant`, drying/aeration, disposal |
| Registration / availability | Requires failed stand or `replantRecommended` (`registry-work-order-planting.ts:761-771`) |
| Handler | Replant branch (`crop-completion.ts:770-773`) |
| Engine mutation | New stand; paid seed |
| Scheduler/Night caller | Crop tick |
| Persisted state / invariants | Residual compaction/seedbank |
| Observation / alert | `REPLANT_REQUIRED` with advisory economics (`registry-work-order-planting.ts:779-795`) |
| Recovery action | Replant/dry/aerate/dispose |
| Buyer / disposal gate | Refused lots to disposal |
| Ledger / NAV settlement | Seed expense once |
| Source symbol | `timing-curves.ts#replantEconomics` |
| Evidence class | source-verified |

## Assessment

Voluntary replant after a failed stand is reachable and paid. Automatic thin-stand replant advice
is not reachable for the hybrid (no trigger), so recovery depends on the agent noticing population
loss from status rather than on the standard alert.

## Note on premium

The −4% seed discount is applied only when the `corn_early_95rm` variety is selected
(`catalog/varieties.ts:142-156`); a generic `corn_early` planting without that SKU pays the base
provisional seed cost.
