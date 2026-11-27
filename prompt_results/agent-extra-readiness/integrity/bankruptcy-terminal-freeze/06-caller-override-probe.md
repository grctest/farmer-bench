# Stage 6 — Caller override probe

**Design claim.** A caller-supplied `completed` outcome must be overridden by bankruptcy; the prompt asks whether scoring honors this.

**Source-verified implementation.** `src/farmbench/engine/scoring.ts#scoreFarmRun` (`:968-1010`) signature includes `outcome?: FarmOutcome` (`:971`) but at `:974-977`:
```
const bankrupt = bankruptcyReason(terminalState) !== null;
const resolvedOutcome = bankrupt ? 'bankrupt' : (outcome ?? 'completed');
```
`terminal = resolvedOutcome === 'completed' ? terminalHolding : terminalForced` (`:995-996`), so bankrupt always selects forced-liquidation NAV. The returned object includes both bases (`openingBases`/`terminalBases`, `:1005-1006`) and `outcome: resolvedOutcome` (`:1004`).

`tests/unit/scoring/nav-basis.test.ts:45-55` constructs a bankrupt terminal via `defaultedLoanId` and calls `scoreFarmRun(opening, terminal, 'completed')`, asserting `score.outcome === 'bankrupt'`, `score.terminal.total === score.terminalBases.forced.total`, and profit reconciliation.

**Live callers that could pass an outcome.** `run-store.ts#scoreRunAtStop:429` passes the tool outcome; `season/attempt.ts:221,581` passes `agent_failure` / farm outcome; `runner/personas.ts:456` passes derived outcome. All are overridden when bankrupt.

**What works.** A caller cannot select the holding basis for a bankrupt state; the test source specifies this explicitly. The suspected "caller override" seam is not present in scoring.

**What is broken/missing.** The override is silent — `scoreFarmRun` does not emit a warning or a `requestedOutcome` field when it overrides, so a caller cannot tell that its outcome was replaced except by reading `score.outcome`. No runtime probe run.

**Fix.** Include `...(outcome !== undefined && outcome !== resolvedOutcome ? {overriddenOutcome: outcome} : {})` in the score breakdown for auditability.

**Evidence class:** source-verified. No runtime probe run.
