# Stage 3 — Operation (`manage_water_ops` outlet/block/unblock; live soil-water)

**Stage verdict:** Mostly functional. All three actions reach engine writers, and the controlled outlet genuinely changes the per-tick soil-water flux and trafficability. Two caveats: the retention curve implements a monotone "hold" with no wet-period release despite its docstring (TD-12), and the Night `pondDepthMm` written here is overwritten later in the same Night by agronomy (TD-08).

Seed `1` / standard / tiled field installed in stage 2 / 365 days. **No runtime probe** — all claims **source-verified**.

## Public contract

| Action | Registry / schema | Engine writer | Live consumer |
| --- | --- | --- | --- |
| `outlet` (mode `free`\|`controlled`) | `water-operations.ts#waterOpsToolEntries` order 105.1, `manage_water_ops`, domain `water`, **action metadata `manage_water`**, phase `M/A/E`; hand-written `waterOpsInputSchema` with `action`/`verb` enum and `mode` from the shared vocabulary | `src/farmbench/engine/water-operations.ts#setDrainageOutlet` (727–764): writes `outletControl`, `outletSetDay = state.clock.day`; returns `NOT_FOUND` + `enablingTool: install_tile` when no drainage | `tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` (185–203) via `outletControlFactor` (8–18); `water-operations.ts#controlledDrainageRetention` (794–807) |
| `block` / `unblock` | same tool, action enum | `water-operations.ts#setDrainageBlocked` (767–790) validates/locates; the registry handler then calls `tile-drainage.ts#setOutletBlocked` (171–177) as the single writer of `outletBlocked` (`water-operations.ts#invoke:304–345`) | `effectiveDrainageCoefficientMmPerDay` (blowout 0.15 / blocked 0.25 multipliers); result echoes `enablingTool: manage_water_ops action:block/unblock` |
| `status` | same tool | read-only | `outlets[]`, frost arms, pivots (`water-operations.ts:346–405`) |

## Trace by gate

- **Exposed / Reachable — Pass.** One `manage_water_ops` entry with all nine actions in the schema enum (`water-operations.ts:34–56`), phase M/A/E, no hidden prerequisite. `mode` is admitted by the generated fallback vocabulary (`input-schema-fallbacks.ts` `COMMON_TOOL_ARG_KEYS` line 1272). The outlet handler rejects any mode other than `free`/`controlled` with `VALIDATION_ERROR` (`water-operations.ts:284–290`) — exact modes verified.
- **Executed — Pass.** `setDrainageOutlet` is a synchronous state mutation on the field seam; `setDrainageBlocked` + `setOutletBlocked` are split as documented ("the pure tile helper is the single writer", `water-operations.ts:319–320`). Dispatcher validation and phase locks apply (`dispatcher.ts:1361–1362`, `PHASE_NOT_ALLOWED` at `:1181`).
- **Effective — Pass with caveat (TD-12).**
  - `controlledDrainageRetention(drainage, day)` returns `0` for free/absent outlets, else `min(0.6, 0.35 + min(age,30)/100)` where `age = max(0, day - outletSetDay)` (`water-operations.ts:794–807`). It is consumed by `settleFieldWeatherAndSoil` (`agronomy-field-weather.ts:305–318`) as `drainageRetentionFactor` for `tileDrainageForSoilWater` and for `updateSoilWithFlux` (`soil.ts:541–549`), so setting `controlled` genuinely reduces both gravity drainage and tile drainage and changes soil water, WFPS, denitrification and leaching.
  - `effectiveDrainageCoefficientMmPerDay` folds condition, blowout, blocked outlet, control retention and persisted `assetServiceFactor` into a single coefficient (`tile-drainage.ts:185–203`); `drainedWaterloggingFactor` (`289–331`) and `drainageTrafficabilityGain` (`369–381`) are live readers.
  - Trafficability is computed in `agronomy.ts:1457–1472`: `isTrafficable(cropNutrients.soil) || tileReopensField(...)` with the persisted `field.drainage.trafficabilityGain`. `tileReopensField` (`tile-drainage.ts:388–429`) refuses frozen soil (`soilTempC < 2`), uses the Night-persisted gain when present and caps by the live effective coefficient, so a blowout/blocked outlet cannot leave a stale optimistic gain.
  - **TD-12 (Low):** the code docstring says "holds water in dry periods and releases in wet ones" (`water-operations.ts:726`), but the function reads no moisture, rain or forecast; retention is a monotone function of days since setting. There is no automatic wet-period release — the agent must switch to `free` manually. The N-retention tradeoff is real (less drainage → less leaching), but the advertised release half is dead.
- **Scheduler / Night — Pass with caveat (TD-08).** `runNightAutomations` (`automation.ts:547–557`, called by `scheduler/index.ts#runScheduler:2309`) calls `advanceDrainageNight` first, which applies `drainageNightEffects` (`tile-drainage.ts#drainageNightEffects:750–790`) and persists `decayed` (condition decay + trafficability gain), `pondDepthMm`, and a day-1 `utilities` maintenance posting (`automation.ts:357–424`). The quarter-day soil flux in `settleFieldWeatherAndSoil` is the sole writer of drainage depth to soil water; `drainageNightEffects.drainedMm` is advisory only (`tile-drainage.ts:727–741`). **TD-08 (Low):** agronomy runs after the scheduler (`tick.ts#CANONICAL_SYSTEM_ORDER:26–43`) and persists its own `drainage.pondDepthMm` (`agronomy.ts:374–390, 1554–1556`), overwriting the automation value in the same Night with a different formula (design coefficient + daily rain vs infiltration capacity + quarter-day runoff). Only the last writer is observable.
- **Settled / durable — Pass.** `setDrainageOutlet`/`setOutletBlocked` persist only bounded fields on `FieldDrainage`; `assertDrainageState` bounds `outletControl`-related fields only indirectly (it bounds conditions/gain/fractions, `state/invariants-extra.ts:2250–2308`) but the outlet enum is written by the handler's closed `free|controlled` check. Day-1 maintenance posts a balanced `utilities`/`cash` entry; cash is recomputed from the ledger (`automation.ts:384–424`).
- **Observable / recoverable — Pass.** `manage_water_ops action=status` publishes `outlets[]` with mode/setDay (`water-operations.ts:394–402`); `get_drainage_status` publishes `retentionPct` and `outletSetDay` (`infrastructure.ts:1004–1007`); `observe-views.ts#drainageRetentionReadout` names `manage_water_ops` as enabling tool (`761–775`); block/unblock results name the inverse action.
- **Repeatable — Pass.** Setting the same mode twice is idempotent in value (it refreshes `outletSetDay`, which resets the retention age — expected behavior); block/unblock are exact inverses.

## Evidence matrix

| Gate | Status | Source symbol(s) | Evidence class |
| --- | --- | --- | --- |
| Exposed | Pass | `water-operations.ts#WATER_OPS_ACTIONS/#waterOpsInputSchema/#waterOpsToolEntries` | source-verified |
| Reachable | Pass | `registry.ts#availableToolsForState`, `dispatcher.ts#invokeToolCore` | source-verified |
| Executed | Pass | `water-operations.ts#setDrainageOutlet/#setDrainageBlocked`, `tile-drainage.ts#setOutletBlocked` | source-verified |
| Effective | Pass with TD-12 | `water-operations.ts#controlledDrainageRetention`, `tile-drainage.ts#effectiveDrainageCoefficientMmPerDay/#tileDrainageForSoilWater/#tileReopensField`, `agronomy-field-weather.ts:305–326`, `agronomy.ts:1457–1472` | source-verified |
| Observable/recoverable | Pass | `water-operations.ts:358–405`, `infrastructure.ts:1004–1007`, `observe-views.ts#drainageRetentionReadout` | source-verified |
| Settled/durable | Pass | `automation.ts#advanceDrainageNight:357–424`, `state/invariants-extra.ts#assertDrainageState` | source-verified |
| Repeatable/economical | Pass | inverse block/unblock, idempotent mode set | source-verified |

**Runtime behavior not re-probed.**
