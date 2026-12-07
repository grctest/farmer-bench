# Stage 5 — Wear (`applyMachineWear`)

Cold-season work must wear machines measurably more, not flatly.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Wear helper | `applyMachineWear(machine, {hours, wearFactor, weather})` | `src/farmbench/engine/machinery.ts:276-306` |
| Cold factor | `COLD_WEAR_MULTIPLIER = 4` versus `0.5` warm | `src/farmbench/engine/machinery.ts:181`; `src/farmbench/engine/machinery-system.ts:449-451` |
| Terrain multiplier | mud `2.5`, frozen `1.6`, forced `1.5` extra | `src/farmbench/engine/machinery.ts:172-189,193-216` |
| Per-pass cap | `5` wear points | `src/farmbench/engine/machinery.ts:287-290` |
| Persisted deltas | `mudWorkHours`, `weatherWearDeltaPct`, `appliedWearMultiplier` | `src/farmbench/engine/machinery.ts:297-304`; `src/farmbench/engine/machinery-system.ts:501,526` |
| Other live callers | dairy parlor milking, TMR mixing | `src/farmbench/tools/livestock/registry-livestock.ts:1801-1807`; `src/farmbench/tools/registry/inputs.ts:1001-1010` |
| Evidence class | source-verified | |

## Per-stage trace

- **Tool/schema:** no direct tool; the effect is observed through `condition`, `engineHours`, `mudWorkHours`,
  `weatherWearDeltaPct` in `get_machinery_status` (`src/farmbench/tools/registry/machinery.ts:688-768`).
- **Registration/availability:** machinery system always present.
- **Handler:** pure wear function; called by the Night pass and by parlor/TMR handlers.
- **Engine mutation:** reduces `condition`, increments `engineHours`, recomputes resale.
- **Scheduler/Night caller:** `src/farmbench/engine/machinery-system.ts:499,521`.
- **Persisted state/invariants:** condition stays bounded in `[0,100]`; the per-pass cap bounds the write.
- **Observation/alert:** cold fields are published only when the multiplier exceeds 1.
- **Ledger/NAV:** resale value recomputed from condition (`withRecomputedResale`), feeding NAV.
- **Source symbol file:line:** `src/farmbench/engine/machinery.ts:276-306`.
- **Evidence class:** source-verified.

## Verdict

**Functional.** Cold work is not flat: freezing work uses a 4x factor against a 0.5x warm baseline, which then
multiplies with the frozen/mud terrain factor. The effect is bounded per pass and is persisted for observation.
