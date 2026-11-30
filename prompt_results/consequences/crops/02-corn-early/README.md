# Consequence audit — corn early hybrid (`corn_early`) — fresh source-only analysis

Scope: late planting forfeiting the frost escape, chill/frost at V6–VT, 55% disease rating,
never harvesting by Oct 15, damp-bin storage, and alias-vs-identity seams against `corn`.
Prior audits are historical only.

Overall verdict: **Partially functional**

- Technical-support result: **Partially functional** — the hybrid now settles on its own
  calibrated window (DOY 105–125) and dries through the `corn` grain-handling alias, but the
  IP approved-SKU alias leaves the off-type gate as the only identity defence (combined behavior
  not runtime-probed).
- Economic result: **Not verifiable** — frost-escape economics need external counterfactual data;
  the reference year is unprofitable and calibration is externally sourced.

Run identity: seeds `1`, `2`, `3`; ruleset `standard`; observability `full`;
perturbation `baseline`; difficulty `standard`; stance `pragmatist`; 365-day horizon
(730 days for boundary claims; `realism_v1` for frost-pocket seams). Runtime behavior is
**not re-probed**: no tests, lint, typecheck, `lat check`, full check chains, or providers.

Evidence classes: **source-verified**, **committed-artifact** (`corn_early.json`, `varieties.ts`
SKU rows), **historical** (prior audits only).

| Gate | Verdict |
|---|---|
| 01 Triggerable and reachable | Pass |
| 02 Immediate and stateful | Pass |
| 03 Progressive and bounded | Pass |
| 04 Propagating | Pass |
| 05 Persistent | Pass |
| 06 Observable and actionable | Pass |
| 07 Recoverable at real cost | Pass |
| 08 Valued and refused correctly | Partial (IP combined behavior unprobed) |
| 09 Settled and durable | Pass |
| 10 Repeatable and economical | Partial (support passes; economics not verifiable) |

Links: [causal-chain-matrix](causal-chain-matrix.md), [findings-and-fixes](findings-and-fixes.md),
[verification](verification.md), gates `gate-01` through `gate-10` in this folder.
Catalog truth: GDD 10/30/1250, plant Apr 10–May 25 (opt Apr 15–May 5), harvest Sep 5–Oct 15,
195 bu/ac, 460c/bu, SKU `corn_early_95rm` (diseaseResistance 0.55, seed 9408c/ac).
