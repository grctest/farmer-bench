# Bankruptcy

The no-op farm remains solvent at day 365; the bankruptcy predicate is shared across dispatcher, snapshots and scoring.

- **S** `src/farmbench/engine/scoring.ts#bankruptcyReason` (`:1422`) is the single authority; callers include `src/farmbench/engine/facade.ts#navSnapshot`, `src/farmbench/runner/dispatcher.ts#invokeGuards`, `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears` (`:93`) and `#scoreFarmRun` (`:976`). `scoring.ts#scoreFarmRun` forces the forced-liquidation basis when bankrupt, so a caller-supplied `completed` cannot mask it.
- **S** `lat.md/scoring.md#NAV and outcomes` documents the dual basis and bankruptcy check; `lat.md/finance.md#Obligations, tax, and bankruptcy` documents the trigger set.
- **R** seed-1 1,460-tick no-op → `bankruptcyReason:null`, `outcome:'completed'`, `cashCents:9,038,311`, `finalHash:'26d5020f…'`. The same predicate stopped neither the run nor any tool; no snapshot was taken, so cross-artifact consistency was source-verified rather than probed.

Verdict: terminal-state attribution is consistent in code and the control stays solvent; no divergence observed.
