# Stage 6 — Rate pressure (Partially functional)

Replacement-rate helpers are now observable but still advisory rather than driving a buy/cull decision.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `replacementRate:361`, `replacementTargetForHerd:611` (`engine/livestock-genetics.ts`) |
| Observable | Pass | source-verified | `registry-livestock-depth.ts:719-758`, `foundation.ts:324` (resolved prior gap) |
| Effective | Fail | source-verified | no tool/tick consumes `replacementDue` to gate or alert a buy/cull action (DC-02) |

## Trace

`replacementTargetForHerd` computes rate/target/due from species curve and head; it is surfaced in `get_genetics` and `get_herd_status`. Nothing in `buyLivestock` or the Night tick reads it as a decision driver, so the pressure remains advice. Downgraded to Low.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Helpers now have callers | source-verified | `registry-livestock-depth.ts:719`, `foundation.ts:324` |
| Advisory only | source-verified | no buy/cull caller of `replacementDue` |

Finding DC-02 (low). No runtime probe.
