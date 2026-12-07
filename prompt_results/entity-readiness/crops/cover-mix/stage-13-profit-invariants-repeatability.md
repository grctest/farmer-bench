# Stage 13 — Profit, invariants and repeatability

**Stage question:** Can a fixed-seed 365-day cover-mix year be reconciled through seed and operations to the 5,000¢/ac service credit + 38 lb/ac N + 2% quality + −0.05 weed carried into the following crop, repeated over a second season, with guard paths failing safely?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Not verifiable | — |
| Effective | Not verifiable | — |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass (machinery exists) | source-verified |
| Repeatable & economical | Not verifiable | — |

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|-------------------------|----------------|---------|
| Tick pipeline | `src/farmbench/engine/tick.ts#runTick` | source-verified | confirmed |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | confirmed |
| Ledger | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | confirmed |
| Scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | confirmed |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | confirmed |
| Service credit once | `crop-operations.ts:1461-1507` | source-verified | logic confirmed, not run |
| Rotation carry durable | `crop-quality.ts:666`, `:1730` | source-verified | logic confirmed, not run |

## Full trace

`runTick` → planting/termination work orders → soil/residue/credit mutations → ledger → scoring/NAV → invariants, then the following crop consumes the carry through `refinedRotationQualityFactor`/`rotationWeedPressure`.

## Source-verified specifics

- The pieces needed to reconcile a season exist: one service-credit posting, one N flux, one rotation-memory read.

## Gaps

- **No fixed-seed run was performed**, so repeatability and economic viability are **not verifiable**. The net effect on the following crop (does +2% quality + N + weed offset pay for the seed and operations?) is unproven.
- The hay-sale bypass and the flat-N intercrop path make any reconciliation ambiguous until fixed.
