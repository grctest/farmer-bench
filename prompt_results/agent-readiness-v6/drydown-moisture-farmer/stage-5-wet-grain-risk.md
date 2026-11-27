# Stage 5: Wet-grain risk

Follow wet-holding clocks, mycotoxin and silo-heating risk, bin prep/mixing and Night shrink; verify warnings precede loss and shrink posts once.

**Stage verdict: Fully functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`advanceWetHoldingClocks` (storage-logistics.ts:405 → market-system.ts:302), `siloHeatingRisk` (:603 → market-system.ts:411), `grainNightShrinkLoss` (drying.ts:374 → market-system.ts:419).

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Executed | market-system.ts:302/411/419 | source-verified | Pass — live Night callers |
| Effective | drying.ts#mycotoxinRiskIndex:751 → bin-entry.ts:149 / observe-views.ts | source-verified | Pass |
| Observable | observe-views.ts grain risk readouts | source-verified | Pass |
| Effective | staged vs binned handling market-system.ts:406-425 | source-verified | Pass |
| Settled/durable | shrink ledger posting | source-verified | Pass source-side |
| Repeatable | pure risk helpers | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** Engine-only stage reached by storing wet lots.
- **Registration and availability predicate:** Requires wet lot and storage capacity.
- **Handler / dispatcher validation & normalization:** No handler in scope.
- **Engine mutation:** Night shrink reduces quantity/value; heating is a real bushel loss, not only a notice (market-system.ts:426-434).
- **Scheduler / Night caller:** `createMarketSystem` Night order advances clocks then shrink.
- **Persisted state and invariants:** Wet clocks and lot quantities validated.
- **Observation / alert / recovery:** Risk readouts carry `enablingTool` for drying.
- **Ledger / NAV settlement:** Shrink flows through graded lot value.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
