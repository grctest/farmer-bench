# Stage 6 — Caller override probe

Question: pass a caller-supplied `completed` outcome to scoring; is it overridden by bankruptcy?

## What works

- `src/farmbench/engine/scoring.ts#scoreFarmRun` computes `bankrupt = bankruptcyReason(terminalState) !== null` and `resolvedOutcome = bankrupt ? 'bankrupt' : (outcome ?? 'completed')` before selecting the terminal basis (source-verified, lines 1289–1320). A caller cannot make a bankrupt terminal state score on the holding basis.
- The opening mark is always the holding basis; both bases are returned in `openingBases`/`terminalBases` for audit.
- `terminalLiquidationBeatsHolding` proves final-window liquidation cannot beat holding.

## What is broken or missing

- Nothing; the override is the first computation in the function.

## Evidence

- Source-verified: `scoring.ts` lines 1289–1345.
