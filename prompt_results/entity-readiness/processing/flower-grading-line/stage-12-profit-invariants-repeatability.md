# Stage 12 — Profit, invariants and repeatability — flower grading line

**Stage verdict:** NOT VERIFIABLE (source-verified)

Source supports repeated seasons and persists batch/grade state, but no fixed-seed probe establishes line profitability.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| State persistence | `engine/postharvest.ts / value-added-processing.ts` | source-verified | PASS — lines/batches retained. |
| Night survival | `engine/labor-system.ts:691-692 / agronomy.ts:1581` | source-verified | PASS — night passes live. |
| Grade distribution persistence | `engine/flower-quality.ts` | source-verified | PASS — stored on lots. |
| Economics | `350,000¢ line / grade prices` | source-verified | NOT VERIFIABLE — no dispatcher probe. |

## Complete trace

1. Public loop: build grading line → cut/grade → cool/hold → assemble bouquet → sell by grade.
2. Ledger: capital, labour, energy and decay write-downs post once; premium balancing seam noted in PH-01 (postharvest pack).
3. Invariants: safe-integer quantities and unique ids hold before mutation.
4. Second season: lines and persisted grade state carry forward; no harness fault provable by source.
5. Economics: realised grade mix and cull rate require runtime; no reference profitability claimed.
6. Evidence: all rows source-verified; runtime not re-probed.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: none. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.
