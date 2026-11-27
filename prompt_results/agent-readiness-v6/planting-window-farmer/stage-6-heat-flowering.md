# Stage 6: Heat at flowering

Trace predicted and actual flowering through GDD, vernalization and photoperiod into stage-specific heat loss and final grade/yield; confirm persisted quality reaches each sale outlet.

**Stage verdict: Fully functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`floweringHeatYieldFactor` (timing-curves.ts:656 → agronomy.ts:1319), `dailyQualityProduct` (phenology.ts:673 → :634/:900, yield.ts:32).

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | n/a engine-only | source-verified | Pass |
| Executed | agronomy.ts:1319; phenology.ts:634/900 | source-verified | Pass — live callers |
| Effective | yield.ts#dailyQualityProduct:32 | source-verified | Pass — multiplies potential |
| Settled/durable | graded lot quality | source-verified | Pass |
| Observable | get_crop_guide / get_field_status | source-verified | Pass |
| Repeatable | pure helpers | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** No dedicated tool; quality is an emergent engine value.
- **Registration and availability predicate:** Available through crop-guide/field-status reads and harvest completion.
- **Handler / dispatcher validation & normalization:** No handler in scope.
- **Engine mutation:** `floweringHeatYieldFactor` debits yield at the flowering stage (agronomy.ts:1319).
- **Scheduler / Night caller:** Agronomy daily tick consumes persisted phenology.
- **Persisted state and invariants:** Stand stage/GDD persisted and validated.
- **Observation / alert / recovery:** Predicted flowering visible in crop guide.
- **Ledger / NAV settlement:** Quality reaches graded lot value and therefore sale cash in every outlet.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
