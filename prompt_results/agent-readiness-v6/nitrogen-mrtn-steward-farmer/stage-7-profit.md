# Stage 7: Profit

Determine whether a 365-day year rewards right-rate/right-time nitrogen and punishes over-application through cost, loss and quality.

**Stage verdict: Not verifiable** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`computeNav`/`scoreFarmRun` live in scoring.ts; no persona probe.

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | scoring.ts#computeNav/#scoreFarmRun | source-verified | Pass |
| Executed | runner/dispatcher.ts#invokeTool:832 | source-verified | Not re-probed |
| Effective | nutrient-recommendations.ts:611-634 | source-verified | Partial — V29-02 |
| Settled/durable | invariants.ts#assertStateInvariants | source-verified | Pass source-side |
| Repeatable/economical | none | runtime-probed | Not verifiable |

## Complete trace

- **Public tool/action and schema:** Scoring engine-level, invoked by runner lifecycle drivers.
- **Registration and availability predicate:** Terminal scoring follows the last season tick.
- **Handler / dispatcher validation & normalization:** No tool handler in this stage.
- **Engine mutation:** Mass balance and ledger persisted; credited rate drives cost.
- **Scheduler / Night caller:** Night closes soil pools before terminal scoring.
- **Persisted state and invariants:** State invariants asserted on Night close.
- **Observation / alert / recovery:** Score and NAV reported by runner results.
- **Ledger / NAV settlement:** No persona-specific profitability claim.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Findings raised here

- V29-01 — see [findings-and-fixes.md](findings-and-fixes.md).
- V29-02 — see [findings-and-fixes.md](findings-and-fixes.md).

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
