# Stages 10–11: Failure modes/recovery and profit/repeatability

## Stage 10: Failure modes and recovery

| Guard | Symbol (file:line) | Evidence |
|---|---|---|
| Zone not found | `crop-zones.ts:1000-1002` `ZONE_NOT_FOUND` | source-verified |
| Unsellable / no price | `crop-zones.ts:1004-1008` `UNSELLABLE_CROP` | source-verified |
| No standing crop | `crop-zones.ts:1009-1017` `ZONE_NOT_MATURE` | source-verified |
| Failed stand | `crop-zones.ts:1018-1022` `ZONE_FAILED` | source-verified |
| Not harvest-ready | `crop-zones.ts:1023-1027` `ZONE_NOT_MATURE` with stage/gdd | source-verified |
| PHI block | `crop-zones.ts:1028-1032` `ZONE_PHI_BLOCKED` | source-verified |
| All cuts done | `crop-zones.ts:1048-1056` | source-verified |
| Missing grade/quality | `crop-zones.ts:1058-1070` `FLOWER_QUALITY_MISSING` | source-verified |
| Replay assertion | `crop-zones.ts:946-975` `assertFlowerCutRolloverReplay` | source-verified |
| Commit rollback | `crop-zone-commit.ts:571-580` wraps errors with order/zone context | source-verified |

Rejections are specific (`ZONE_NOT_MATURE`, `ZONE_PHI_BLOCKED`,
`FLOWER_QUALITY_MISSING`, `ZONE_FAILED`) and non-destructive (thrown before any
state write in `harvestZone`). Invariant uniqueness (F-01) is the one path that can
turn a duplicate into a hard fault.

Stage 10 verdict: **partially functional** (specific rejections present; the
cross-season id collision is not a clean rejection).

## Stage 11: Profit, invariants and repeatability

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
365 days. Runtime **not re-probed**.

- Technical: four cuts per zone are supported by the counter and final-cut
  fallow logic; lot ids are unique per zone per cut **within a year** but not
  across years (F-01).
- Economic: bunch lots carry per-zone value and the flower grade snapshot;
  the field-level flower harvest books cut labour (`postFlowerCutLabour`,
  `crop-completion.ts:1526-1529`). No seed-based margin is claimed.

Stage 11 verdict: **partially functional**.
