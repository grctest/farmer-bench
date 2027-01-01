# Prompt: controlled drainage outlet (infrastructure asset entity) (FarmBench individual-entity audit)

Entity audit for `prompts/plan-prompt/infra-12-controlled-drainage-outlet.md`, re-derived from the current `src/` and `lat.md/` tree on 2026-12-29.

## Verdict (post-implementation, 2026-01-01)

**Fully functional** — all four findings from the source audit are implemented and verified with targeted engine regressions. The outlet tool family, the persisted field state, the Night soil-water seam, the trafficability gate and the yield/leaching paths are wired end-to-end, and the previously-dead controlled-retention age ramp and wet-release now reach `effectiveDrainageCoefficientMmPerDay`. A fixed-seed (`scenario-farm-year`) controlled-vs-free comparison now runs as an engine regression.

- Technical support: **full** — 5/5 entity stages pass after the fixes: F-O1 (effective coefficient follows the age ramp and wet release), F-O2 (blocked outlet visible in `manage_water_ops status`, water-ops alert, and `get_drainage_status` names `action:unblock`), F-O3 (`lat.md/crops.md` already documents that trafficability gates fieldwork/work windows, not GDD), F-O4 (fixed-seed comparison test).
- Economic result: **verified at the physics seam** — the fixed-seed controlled-vs-free regression shows controlled drains and leaches less and reopens later than free; a full 365-day dispatcher-run economic comparison remains a heavier run than this pass executed (not blocked).

### Original audit verdict (2026-12-29, historical)

**Partially functional** — source-only audit. The outlet tool family, the persisted field state, the Night soil-water seam, the trafficability gate and the yield/NAV paths are all wired end-to-end in the current source, but one Medium physics defect (the controlled-retention age ramp never reaches `effectiveDrainageCoefficientMmPerDay`) and three Low observation/recovery gaps remain. No fixed-seed dispatcher probe was executed, so runtime success is explicitly **not** claimed.

- Technical support: **partial** — 5/5 entity stages are implemented in source; stage 4 (Physics) has a source-established coefficient/readout disagreement (F-O1); stages 3 and 5 have Low observation gaps. Runtime not re-probed.
- Economic result: **not quantified** — no controlled-vs-free fixed-seed yield, work-window or leaching comparison was run (F-D2 remains open). Source arithmetic shows the outlet state does move NAV through `fieldTileValueCents` and yield through waterlogging and work windows.

## Fixed audit configuration

Recorded so any future probe is reproducible; no probe was run in this pass.

| Setting | Value |
|---|---|
| Seed | `scenario-farm-year` |
| Ruleset | `realism_v1` |
| Opening scenario | `farm-year-1y` (365 days, scripted farm year) |
| Horizon | 365 days / 1,460 ticks |
| Mode | source-only (no dispatcher probe authorized) |

## Evidence classes

- `source-verified` — re-derived from current `src/` (or `lat.md/`) in this pass; source arithmetic may prove impossibility but not runtime success.
- `committed-artifact` — existing committed report, test or fixture; dated evidence only.
- `runtime-probed` — none in this pass.
- `historical` — prior dated audit IDs, cross-checked against today's source and never re-reported as open unless still present.

## Stage gates

| # | Stage | Gate result | Finding |
|---|---|---|---|
| 1 | Identity and prerequisite | Pass (source-verified) | — |
| 2 | Set outlet | Pass (source-verified) | — |
| 3 | Block | Pass (source-verified); observation gap | F-O2 |
| 4 | Physics | Partial — retention ramp dead in effective coefficient | F-O1 |
| 5 | Consequence | Pass (source-verified); doc discrepancy + no comparison | F-O3, F-O4 (F-D2) |

Post-implementation (2026-01-01): all five stages pass — F-O1 fixed (physics), F-O2 fixed (block observation), F-O3 doc aligned, F-O4 closed by `tests/unit/engine/controlled-drainage-outlet-readiness.test.ts`. Stage 4 gate is now **Pass**.

## Report contents

- [01-identity-prerequisite.md](01-identity-prerequisite.md)
- [02-set-outlet.md](02-set-outlet.md)
- [03-block.md](03-block.md)
- [04-physics.md](04-physics.md)
- [05-consequence.md](05-consequence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Re-derived reality from `TOOL_REGISTRY` (`src/farmbench/tools/registry/water-operations.ts`), then handler → engine mutation → tick → observation → yield/NAV → invariants.
- Did not modify `src/`, tests, catalogs, config or `lat.md/`.
- Did not run `bun test`, the full check chain, or a live model provider.
- Every material claim is labelled `source-verified` unless stated otherwise.
