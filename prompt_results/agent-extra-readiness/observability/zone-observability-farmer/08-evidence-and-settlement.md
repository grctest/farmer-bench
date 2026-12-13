# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence of correct zone
reads, or is the mechanic cosmetic?

No 365-day run was performed: the batch rules forbid dispatcher probes and
source-only audits must not run the app. This stage therefore states what the
source does and does not support; all runtime claims are marked *not re-probed*
(see [verification.md](verification.md)).

## What the source supports (would produce real evidence)

- **Work-order zone progress** is advanced from real coverage math and persisted
  per zone (`src/farmbench/engine/scheduler/work-orders.ts:1192-1218`), and the
  per-zone commit bit is idempotent
  (`src/farmbench/engine/scheduler/zone-commit.ts:69-95`). `ZONE_COMPLETE`
  alerts derive from that truth, so they are backed by a real mutation (though
  they never clear - ZO-03).
- **Zoned harvest lots** are real inventory with ids, grades and values
  (`src/farmbench/engine/crop-zones.ts:1400-1445`), so `FLOWER_CUT_STATUS` and
  the NAV lot lines read settled state.
- **Zone NAV lines** reconcile to `computeNav`
  (`src/farmbench/engine/scoring.ts:1955-1957`; asserted by
  `tests/unit/runner/agent-i-observability.test.ts:241-260`).
- **Determinism**: `zone-observability.ts` is a pure reader - no RNG, no state
  mutation (module header `:1-7`) - and the one zone-pressure writer uses
  `deterministicDraw01`, not an RNG stream
  (`src/farmbench/engine/crop-zone-commit.ts:136-171,1674-1716`).

## What is cosmetic (no evidence can accumulate)

- `ZONE_STRESS_ALERT`: zone pest/disease pressure is never seeded or reduced, so
  a season cannot produce a real stress alert or a real clearing (ZO-20).
- `zone.progress`: never written, so `get_zone_detail.progress` is always `{}`
  (ZO-04).
- `zone.lastScouted*`: never written, so the cause-chain scout branch and
  `get_zone_detail.lastScouted` are always empty (ZO-05).
- `WITHDRAWAL_ACTIVE`: never expires, so the "settled" state (no withdrawal) is
  not distinguishable from the active one (ZO-02).
- `get_zone_detail.cells`: synthetic indices, not cell truth (ZO-01).

## Verdict

**Partly cosmetic.** Zone coverage, harvest lots and NAV are settled truth;
zone stress, zone progress, zone scouting and withdrawal expiry are not. A
fixed-seed season would exercise the former and could not falsify the latter.
