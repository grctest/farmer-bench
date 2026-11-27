# 06 — Recovery and unlock

**Result: HELD (source-verified only). Evidence label: source-verified** (no runtime probe).

## Design intent

Prompt expectation: `OWNER_IMMOBILE_DAYS` then convalescence, then owner tools unlock deterministically without an infinite block.

## Observed implementation

- `src/farmbench/engine/wellbeing-system.ts:366-377` — immobile nights 4/14/30 and total recovery nights 7/21/45 by severity.
- `src/farmbench/engine/wellbeing-system.ts:386-399` — `ownerCapacityMultiplier(seam)` returns 0 while `unavailable`, 1 when `recoveryDaysRemaining <= 0`, and otherwise ramps linearly through convalescence (`RECOVERY_DAYS - IMMOBILE_DAYS`, rounded to 2 dp). The block is therefore bounded by the published constant, not infinite.
- `src/farmbench/engine/wellbeing-system.ts:418-424` — `isOwnerUnavailable` is true only while `seam.unavailable === true` or lifecycle status is `ill`; once the seam clears, owner-only tools pass the dispatcher capability gate (`dispatcher.ts:1086-1092`).
- `src/farmbench/engine/owner-exposure.ts:79-84` — `consumeOwnerExposure` clears the daily exposure seam after the Night roll, preventing stale hazard carry-over into recovery.

## Assessment

Unlock is deterministic from `recoveryDaysRemaining` and the published tables. No infinite-block path found in source; no seeded multi-day run was executed.
