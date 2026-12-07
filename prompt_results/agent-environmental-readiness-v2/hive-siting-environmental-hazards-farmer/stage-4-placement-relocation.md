# Stage 4 — Placement and relocation

Can the agent move hives to a safer site, and at what cost?

## Verdict: Partially functional

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `manage_bees` actions `place`, `reposition`, `plan_move` |
| Reachable | Yes | Dispatch at `src/farmbench/tools/livestock/registry-livestock-bees.ts:208` |
| Executed | Yes | Handlers run |
| Effective | Partial | `reposition` writes `siteKind`; `place` does not |
| Observable | Yes | Result data echoes `siteKind`/`placementFactor` |
| Settled | Partial | Seam siteKind may stay stale after `place` |
| Repeatable | Yes | Deterministic |

## Per-stage trace

- `manage_bees place` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:92-291`):
  sets `placement`, `placementFactor`, `placementConfigured` on the ApiaryState
  (lines 205-215), but the seam is upserted only when a briefing seam or a plan
  forage target exists (lines 216-223). So `seam.siteKind` is not set from the
  `site` argument.
- `manage_bees reposition` (`registry-livestock-bees-actions.ts:1212-1377`):
  writes `siteKind: site` into the seam (line 1254), so reposition clears the
  hazard correctly.
- Daily system reads `seam.siteKind`, not `entry.placement`
  (`src/farmbench/engine/bees.ts:1100-1109`).
- Move cost: `repositionCost` booked to `professional_fees`
  (`registry-livestock-bees-actions.ts:1293-1317`).
- Move stress: `hiveMoveStress` (`src/farmbench/engine/bees.ts:572-595`) applies
  health loss for unplanned or daylight night moves.

## What works

Relocation is a real, priced, state-mutating action, and it correctly updates the
siting seam. Planning (`plan_move`) and stand-plan enforcement exist.

## What is broken/missing

`place` leaves `seam.siteKind` stale/undefined, so a colony placed directly on a
stock/water/sprayer site gets no siting hazard until it is repositioned or a
briefing seam is supplied. See finding H1.
