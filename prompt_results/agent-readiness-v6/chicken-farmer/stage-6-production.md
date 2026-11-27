# Stage 6 — Production (chicken)

**Stage verdict:** Partially functional.

**Scope:** Pullet-to-lay timing, photoperiod/molt multipliers, shell quality, egg-unit accrual, feed/water cover, mortality and housing pressure; live tick consumption of persisted poultry state and actionable alerts.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/poultry.ts#poultryToolEntries` | source-verified | Production setup actions. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified | Generated. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore` | source-verified | Legitimate routes. |
| Handler | `src/farmbench/tools/registry/poultry.ts:60-107` (`place`, `light`, `molt`) | source-verified | State writes. |
| Engine mutation | `src/farmbench/engine/poultry.ts#advanceLayerProgramNight`, `#layerProductionFactor`, `#layerLayMultiplier` | source-verified | Rearing→laying at 126/63 days; molt recovery 45 days. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts:557` (`advanceLayerProgramNight`) | source-verified | Live Night caller. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-livestock.ts#assertPoultryState` | source-verified | Batch fields bounded. |
| Observation | `src/farmbench/engine/poultry.ts#poultryAlerts` | source-verified | Shell/light/molt notices; some lack enabling tools. |
| Ledger / NAV / scoring | `src/farmbench/engine/livestock-tick-helpers.ts:531-539` (`productUnitsPerHead`) | source-verified | `layerCycle` multiplier reaches egg accrual. |

## Positive path

The daily tick calls `layerProductionFactor`; its `layingHead` and light/shell multiplier scale `dailyProductUnitsPerHead` (`livestock-tick-helpers.ts:531-539`), so registered laying flocks produce eggs from live persisted batch state.

## Negative / guard path

`layerProductionFactor` uses `.find` for the **first** `laying` batch (`poultry.ts:407-410`); a second placed/purchased laying batch is ignored even though it consumes feed. `layerLayMultiplier` uses a hardcoded `age = 1` (`poultry.ts:397`), so bird age does not change lay rate.

## Findings

- CHK-06 (Medium): single-batch production selection — [findings-and-fixes.md](findings-and-fixes.md).
- CHK-03 (High): partial disposal retains value, affecting NAV during production — [findings-and-fixes.md](findings-and-fixes.md).
