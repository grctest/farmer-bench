# Stage 2 — Live arena (`npc-hansen`)

**Frame:** seed `farmbench`, ruleset `standard`, 365-day horizon. Source-only; no runtime probe.

## Evidence matrix

| Claim | Source symbol / location | Class | Result |
|---|---|---|---|
| `createCompetitorArenaState` installs the shared arena | `competitor-arena.ts#createCompetitorArenaState:140-156`; `engine/facade.ts:164-168` | source-verified | Present |
| `advanceCompetitorArenaState` moves on the canonical tick, not a read | `competitor-arena.ts#advanceCompetitorArenaState:287-295`; `createCompetitorSystem:158-230`; `engine/systems.ts:211-212`; `facade.ts:286-291`; `runner/dispatcher.ts:412` | source-verified | Production path is the `TickSystem`; the named helper is a validity/public wrapper |
| Tick de-duplicates by completed clock | `createCompetitorSystem` `169-174` | source-verified | Present |

## Complete trace

- **Exposed / reachable:** `createCompetitorSystem` is registered as an optional `TickSystem` named `'competitors'` (`engine/systems.ts:159,211-212`) only when the catalog has competitors (`facade.ts:286-291`). The runner preview also installs it (`dispatcher.ts:412`), so preview and engine share the same step.
- **Executed:** `run` returns unchanged state if `arena.lastUpdateYearIndex/Day` equals `context.completedClock` (`competitor-arena.ts:169-174`). Otherwise it recomputes per-NPC `returnBps = daily + customWorkBps + capacityBps + phaseNoise` (`175-197`), updates NAV/cash and timestamps, and refreshes `elevatorSlots` from the catalog and prior slots (`213-227`). For `npc-hansen`, `daily = 2` (`conservative`) and `customWorkBps = round(0.35 * 20) = 7`.
- **Effective:** NAV grows by `returnBps/10_000` and cash by `/20_000` (`198-208`); `lastActionYearIndex/Day` and arena timestamps are persisted. Slot IDs are stable `SLOT-<year>-<day>` with modulo-365 day (`104-137`), so a farm reservation is not silently dropped at the refresh.
- **Read path:** `get_competitors` (`tools/registry/advanced-systems.ts:1847-1914`) is `readOnly:true` and returns `{...state}` unchanged; `publicCompetitorRows` (`competitor-arena.ts:232-237`) is a spread copy. Neither advances the arena.
- **Helper drift (Low):** `advanceCompetitorArenaState` is not the production tick caller; it builds a system and runs it with `completedClock: state.clock`, and is exported via `public/engine-misc.ts:52` for validity checks. The prompt names it as the canonical mover; source shows the canonical mover is `createCompetitorSystem`.
- **Settled/durable:** arena state lives on `FarmState.competitors` (`engine/state/types.ts:494-495`) and is validated by `state/invariants-advanced-systems.ts:217,599-634`. Not runtime-probed.

## Verdict

**Fully functional** for live arena installation and canonical advancement. One low-severity naming drift (NH-03).
