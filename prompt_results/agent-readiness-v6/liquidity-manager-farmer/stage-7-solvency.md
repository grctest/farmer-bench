# Stage 7: Solvency

Determine whether a 365-day year lets disciplined borrowing and repayment stay solvent and profitable without harness faults or forced terminal failure.

**Stage verdict: Not verifiable** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`computeNav`, `scoreFarmRun`, `bankruptcyReason` live in scoring.ts; `postLedgerEntry`/`assertLedgerBalanced` in ledger.ts.

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Executed | runner/dispatcher.ts#invokeTool:832 | source-verified | Not re-probed |
| Effective | ledger.ts#postLedgerEntry:141/#assertLedgerBalanced | source-verified | Pass source-side |
| Settled/durable | bankruptcyReason→scoring.ts:1422 | source-verified | Pass source-side |
| Repeatable/economical | none | runtime-probed | Not verifiable |

## Complete trace

- **Public tool/action and schema:** Terminal scoring engine-level, invoked by runner lifecycle drivers.
- **Registration and availability predicate:** Terminal scoring follows the final season tick.
- **Handler / dispatcher validation & normalization:** No tool handler in this stage.
- **Engine mutation:** NAV, liabilities and bankruptcy classification derived from persisted ledger/debt.
- **Scheduler / Night caller:** Night finance order runs before terminal scoring.
- **Persisted state and invariants:** Invariants and ledger balance asserted at close.
- **Observation / alert / recovery:** Both NAV bases reported; no persona-specific claim.
- **Ledger / NAV settlement:** No persona solvency/profitability measurement.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Findings raised here

- V34-01 — see [findings-and-fixes.md](findings-and-fixes.md).

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
