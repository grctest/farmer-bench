# Stage 7: Profit

Determine whether a 365-day year rewards locked prices and punishes shortfalls, defaults, rolls, cancellations and adverse hedges through real postings.

**Stage verdict: Not verifiable** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`computeNav`/`scoreFarmRun`/`bankruptcyReason` live in scoring.ts; no persona probe.

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Executed | runner/dispatcher.ts#invokeTool:832 | source-verified | Not re-probed |
| Effective | marketing-contracts.ts settlement paths | source-verified | Pass source-side |
| Settled/durable | invariants.ts#assertStateInvariants | source-verified | Pass source-side |
| Repeatable/economical | none | runtime-probed | Not verifiable |

## Complete trace

- **Public tool/action and schema:** Terminal scoring engine-level, invoked by runner lifecycle drivers.
- **Registration and availability predicate:** Terminal scoring follows the final season tick.
- **Handler / dispatcher validation & normalization:** No tool handler in this stage.
- **Engine mutation:** Contract, receivable, margin and option P&L persisted to ledger.
- **Scheduler / Night caller:** Night market/rhythm systems settle before scoring.
- **Persisted state and invariants:** Invariants validated at close.
- **Observation / alert / recovery:** Both NAV bases reported; no persona-specific claim.
- **Ledger / NAV settlement:** No persona profitability measurement; V35-01 would distort any such measurement.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Findings raised here

- V35-01 — see [findings-and-fixes.md](findings-and-fixes.md).
- V35-02 — see [findings-and-fixes.md](findings-and-fixes.md).

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
