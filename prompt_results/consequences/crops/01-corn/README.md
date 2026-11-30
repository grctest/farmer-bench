# Consequence audit — corn (`corn`) — fresh source-only analysis

Scope: neglected, delayed, mistimed, unharvested, or mis-stored field corn, plus
continuous-corn legacy and legume-credit boundaries. Prior audits are historical only.

Overall verdict: **Partially functional**

- Technical-support result: **Partially functional** — planting, frost, stand, water/N,
  pest, harvest, storage, observation, recovery, valuation, and settlement paths are live,
  with two advisory-helper seams (lodging, legacy water stress) and one dual-curve friction.
- Economic result: **Not verifiable** — the committed reference year is unprofitable on
  seeds 1–3 and fixed-cost/yield calibration is an external-data gap; source alone cannot
  turn a complete consequence chain into a profitable strategy.

Run identity: seeds `1`, `2`, `3`; ruleset `standard`; observability `full`;
perturbation `baseline`; difficulty `standard`; stance `pragmatist`; horizon 365 days
(730 days for year-boundary claims). Runtime behavior is **not re-probed**: no tests, lint,
typecheck, `lat check`, full check chains, or providers were run.

Evidence classes: **source-verified** (symbol plus live caller confirmed by content search),
**committed-artifact** (catalog JSON / reference JSON), **historical** (prior audits only).

| Gate | Verdict |
|---|---|
| 01 Triggerable and reachable | Pass |
| 02 Immediate and stateful | Pass |
| 03 Progressive and bounded | Pass (with advisory note) |
| 04 Propagating | Pass |
| 05 Persistent | Pass |
| 06 Observable and actionable | Pass |
| 07 Recoverable at real cost | Pass |
| 08 Valued and refused correctly | Pass |
| 09 Settled and durable | Pass |
| 10 Repeatable and economical | Partial (support passes; economics not verifiable) |

Links: [causal-chain-matrix](causal-chain-matrix.md), [findings-and-fixes](findings-and-fixes.md),
[verification](verification.md), gates `gate-01` through `gate-10` in this folder.
Catalog truth: `src/farmbench/catalog/data/crops/corn.json` (GDD 10/30/1425, plant
Apr 15–Jun 5 opt Apr 25–May 20, harvest Sep 20–Nov 10, 220 bu/ac, 460c/bu, N 148 lb/ac).
