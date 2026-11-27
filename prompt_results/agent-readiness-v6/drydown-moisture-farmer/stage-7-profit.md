# Stage 7: Profit

Determine whether a 365-day year rewards dry grain and punishes wet handling through fuel, shrink, dockage and spoilage.

**Stage verdict: Not verifiable** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`computeNav`/`scoreFarmRun` live in scoring.ts; no persona probe.

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Executed | runner/dispatcher.ts#invokeTool:832 | source-verified | Not re-probed |
| Effective | storage.ts:623-629/955-974 | source-verified | Pass source-side |
| Settled/durable | invariants.ts#assertStateInvariants | source-verified | Pass source-side |
| Repeatable/economical | none | runtime-probed | Not verifiable |

## Complete trace

- **Public tool/action and schema:** Scoring engine-level, invoked by terminal lifecycle.
- **Registration and availability predicate:** Terminal scoring follows the final season tick.
- **Handler / dispatcher validation & normalization:** No tool handler in this stage.
- **Engine mutation:** Lot quality and quantity persisted.
- **Scheduler / Night caller:** Night shrink applied before scoring.
- **Persisted state and invariants:** Invariants validated at close.
- **Observation / alert / recovery:** NAV and lot readouts available.
- **Ledger / NAV settlement:** No persona-specific profitability claim.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Findings raised here

- V31-01 — see [findings-and-fixes.md](findings-and-fixes.md).
- V31-02 — see [findings-and-fixes.md](findings-and-fixes.md).

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
