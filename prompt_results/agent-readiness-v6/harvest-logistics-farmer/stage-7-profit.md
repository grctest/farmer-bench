# Stage 7: Profit

Determine whether a 365-day year rewards coordinated harvests and punishes starved combines, overlapping crews, late cancellations and straw mistakes through real yield/cost effects.

**Stage verdict: Not verifiable** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`computeNav`/`scoreFarmRun` live; no persona probe.

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Executed | runner/dispatcher.ts#invokeTool:832 | source-verified | Not re-probed |
| Effective | starvationRisk advisory only | source-verified | Fail — V33-01 |
| Settled/durable | invariants.ts#assertStateInvariants | source-verified | Pass source-side |
| Repeatable/economical | none | runtime-probed | Not verifiable |

## Complete trace

- **Public tool/action and schema:** Scoring engine-level, invoked by terminal lifecycle.
- **Registration and availability predicate:** Terminal scoring follows the final season tick.
- **Handler / dispatcher validation & normalization:** No tool handler in this stage.
- **Engine mutation:** Crew costs and contractor settlement persisted.
- **Scheduler / Night caller:** Night settlement runs before scoring.
- **Persisted state and invariants:** Invariants validated at close.
- **Observation / alert / recovery:** NAV reports cash and lots.
- **Ledger / NAV settlement:** No persona-specific profitability claim.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Findings raised here

- V33-01 — see [findings-and-fixes.md](findings-and-fixes.md).
- V33-03 — see [findings-and-fixes.md](findings-and-fixes.md).

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
