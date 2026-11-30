# Consequence audit — soybean (`soybean`) — fresh source-only analysis

Scope: out-of-window/frost-exposed planting, flowering spray near hives, unharvested stands past
Nov 15, too-fast combining, damp bins, missed food-grade gates — plus the dual harvest/rotation
role (40 lb/ac N credit, +2% rotation quality). Prior audits are historical only.

Overall verdict: **Partially functional**

- Technical-support result: **Partially functional** — window, stand, Ky water stress, nutrient,
  pest, harvest, storage, pollination, N-credit, observation, recovery, valuation, and settlement
  paths are live; the food-grade fake-label refusal is contract/document-gated but its combined
  lot-level behavior is not runtime-probed.
- Economic result: **Not verifiable** — harvest-plus-rotation profitability needs authoritative
  calibration; the reference year is unprofitable on seeds 1–3.

Run identity: seeds `1`, `2`, `3`; ruleset `standard`; observability `full`;
perturbation `baseline`; difficulty `standard`; stance `pragmatist`; 365-day horizon
(730 days for rotation/boundary claims; `realism_v1` for pollination/moisture seams).
Runtime behavior is **not re-probed**: no tests, lint, typecheck, `lat check`, or providers.

Evidence classes: **source-verified**, **committed-artifact** (`soybean.json`: GDD 10/30/1200,
plant May 10–Jun 25 opt May 20–Jun 5, harvest Sep 25–Nov 15, 70 bu/ac, 1150c/bu, N ref 30 lb/ac,
credit 40 lb/ac, `pollination_dependent`), **historical**.

| Gate | Verdict |
|---|---|
| 01 Triggerable and reachable | Pass |
| 02 Immediate and stateful | Pass |
| 03 Progressive and bounded | Pass (with advisory note) |
| 04 Propagating | Pass |
| 05 Persistent | Pass |
| 06 Observable and actionable | Pass |
| 07 Recoverable at real cost | Pass |
| 08 Valued and refused correctly | Partial (fake-label combined behavior unprobed) |
| 09 Settled and durable | Pass |
| 10 Repeatable and economical | Partial (support passes; economics not verifiable) |

Links: [causal-chain-matrix](causal-chain-matrix.md), [findings-and-fixes](findings-and-fixes.md),
[verification](verification.md), gates `gate-01` through `gate-10` in this folder.
