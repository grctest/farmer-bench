# Stage 09 — Profit, invariants and repeatability — postharvest lines

**Stage verdict:** Not verifiable economically (source-verified)

Line and graded-lot state persist across ticks and seasons, but line economics are not provable from source alone and PH-01 distorts NAV.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Line persistence | `engine/postharvest.ts:384-393` | source-verified | PASS — lines retained on extended state. |
| Night survival | `engine/labor-system.ts:692` | source-verified | PASS — night pass ages dated lots. |
| NAV distortion | `engine/scoring.ts:540-542 + postharvest.ts:462-465` | source-verified | FAIL — PH-01: premium unposted. |
| Economics | `line capital / premium band` | source-verified | NOT VERIFIABLE — no dispatcher probe. |

## Complete trace

1. Public loop: build line → process raw lot → hold/sell within 7-day life → repeat next season.
2. Ledger: capital, cost and dated write-down post once; premium lacks balancing leg (PH-01).
3. Invariants: safe-integer quantities, unique ids, cash guards hold before mutation.
4. Second season: lines/batches persist in state; no harness fault provable by source alone.
5. Economics: realised premium depends on sale timing and grade; not established by source; no reference profitability claimed.
6. Evidence: all rows source-verified; runtime not re-probed.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: PH-01. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.
