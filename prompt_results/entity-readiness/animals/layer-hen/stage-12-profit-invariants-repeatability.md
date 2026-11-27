# Stage 12 — Profit, invariants and repeatability (layer)

Intent: reconcile a 365-day layer year through purchase, feed/water, bedding, vet, chores, egg dozens, cull hens, manure and receivables to NAV; repeat and guard.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Ledger/NAV settlement | source-verified | `engine/ledger.ts#postLedgerEntry:141`; `engine/scoring.ts#scoreFarmRun:968`; `engine/tick.ts#runTick:80`. |
| Observation/alerts | source-verified | `engine/observe.ts#buildObservation:2280`. |
| Invariants | source-verified | `state/invariants.ts#assertStateInvariants:104`. |
| Fixed-seed 365-day run | **not re-probed** | no dispatcher run executed; no profitability claim made. |

## Technical support verdict
**Partially functional** — all settlement primitives are live and state-derived; no harness fault was observed because no full run was executed.

## Economic verdict
**Not verifiable from source alone.** No fixed-seed season was run, so flock profitability is not asserted. The scripted reference (`docs/reference/scripted-year-baseline.json`) is a committed-artifact and explicitly unprofitable on seeds 1–2 per `lat.md/validity-evidence.md:11`; it is not evidence of layer-enterprise profit.

## Fixes / regressions
Add a fixed-seed `--seed 1` 365-day layer scenario that records purchase debit, feed/water cost, egg dozens sold, spent-hen receivable, manure and NAV; repeat for year 2 to prove molt/seasonality memory; guard over-cap purchase, stale bedding, HPAI and active-withdrawal sale.

**Regression:** positive reconciliation `terminalNAV = openingNAV + revenues − costs`; negative withdrawal-active egg sale → no cash movement and specific code.
