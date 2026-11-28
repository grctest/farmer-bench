# Stage 08 — Setbacks and environmental gates

**Gate bottom line:** FAIL on the applicable data-producer gate

one right is priced from the catalog, persisted with an expiry, gated at booking and settlement, and refused non-destructively on every guard path.

## Trace

- **Exposed** — `fieldWaterSetbackCheck` is consumed at order time (`field-work-irrigation-gates.ts:85-141`) and at settlement (`water-rights.ts:1186-1199`).
- **Reachable** — The order-time path emits `setback_unknown:state_distances_required` when the three distances are absent.
- **Executed** — Thresholds are well <30 m & >15 mm, water <10 m & >20 mm, house <15 m & >25 mm, with efficacy 0.7 on breach (`water-rights.ts:1035-1071`).
- **Effective** — Settlement multiplies delivery by `efficacyFactor`; with every distance `undefined`, `breach` is always false and efficacy is always 1, so the compliance consequence is inert.
- **Observable** — The `setback_unknown` warning is visible; no silent false pass is claimed.
- **Settled** — The gate itself posts no cash.
- **Repeatable** — No opening-state builder, catalog or tool writes `distanceToWellM`, `distanceToWaterM` or `distanceToHouseM` — WF-02.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Threshold logic and efficacy | `water-rights.ts#fieldWaterSetbackCheck:1035-1071` | source-verified | PASS |
| Consumed at order and settlement | `field-work-irrigation-gates.ts:85-141; water-rights.ts:1186-1199` | source-verified | PASS |
| Distances have no producer | `field-state.ts:189-191 vs scenario/facade/catalog` | source-verified | FAIL — WF-02 |

## Findings raised in this stage

- **WF-02 (Medium)** — setback gate has no distance producer. See [findings-and-fixes.md](findings-and-fixes.md).
- **WF-08 (Verdict-level)** — economic viability not verifiable. See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
