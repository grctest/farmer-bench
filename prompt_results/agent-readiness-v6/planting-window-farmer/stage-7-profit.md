# Stage 7: Profit

Determine whether a 365-day year rewards on-time planting and punishes late planting through yield, replant cost and coverage rather than caller labels.

**Stage verdict: Not verifiable** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`computeNav`, `scoreFarmRun`, `bankruptcyReason` live in scoring.ts; no persona run was executed.

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | scoring.ts#computeNav/#scoreFarmRun | source-verified | Pass |
| Executed | runner/dispatcher.ts#invokeTool:832 | source-verified | Not re-probed |
| Effective | crop-completion.ts:758-775 | source-verified | Partial — V28-01 |
| Settled/durable | invariants.ts#assertStateInvariants | source-verified | Pass source-side |
| Repeatable/economical | none | runtime-probed | Not verifiable |

## Complete trace

- **Public tool/action and schema:** Scoring is engine-level, invoked by runner lifecycle drivers.
- **Registration and availability predicate:** Terminal scoring follows the last season tick.
- **Handler / dispatcher validation & normalization:** No tool handler in this stage.
- **Engine mutation:** NAV and score consume persisted yield, coverage and ledger.
- **Scheduler / Night caller:** Night close validates invariants before terminal scoring.
- **Persisted state and invariants:** State invariants asserted; both NAV bases computed by the engine.
- **Observation / alert / recovery:** Score and NAV reported by runner results.
- **Ledger / NAV settlement:** Reference doc reports seeds 1–3 unprofitable (committed-artifact); not attributable to this persona.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Findings raised here

- V28-01 — see [findings-and-fixes.md](findings-and-fixes.md).

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
