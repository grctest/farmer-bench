# Stage 3 — Settlement freeze

Question: in the bankrupt state, do settlement calls stop mutating cash and ledger?

## What works

- `src/farmbench/engine/facade.ts#endPhase` returns the run unticked when `isBankrupt(run.state)` (source-verified, line 336), so no Night settlement runs after bankruptcy.
- The dispatcher blocks every mutation (`isTerminatedCallBlocked`) and `availableTools` filters the list in a bankrupt run while keeping reads and `reflect` (`dispatcher.ts` lines 1286, 1719–1725).
- `src/farmbench/runner/phase-advance.ts` stops advancing once bankrupt (line 312), and the batch loop breaks when a call bankrupts the run (`dispatcher.ts` line 1492).

## What is broken or missing

- Nothing; the settlement freeze is complete on the public surface.

## Evidence

- Source-verified: `facade.ts` line 336; `dispatcher.ts` lines 1286, 1492, 1719–1725; `phase-advance.ts` line 312.
