# Lay response — persisted light and molt drive the daily egg count

## Scope

Does `layerLayMultiplier` change the daily egg count from the persisted light
hours and molt state?

Source: `src/farmbench/engine/poultry.ts#layerLayMultiplier` (line 672),
`#layerProductionFactor` (line 722),
`#advanceHatcheryNight`/`#registerPoultryCycle`, and the live consumer
`src/farmbench/engine/livestock-tick-helpers.ts#productUnitsPerHead`
(line 493, layer branch line 562) called by
`src/farmbench/engine/livestock-tick.ts` (line 1592).
Docs: `lat.md/livestock.md#Poultry lifecycle and hatchery`,
`lat.md/livestock-systems.md#Nutrition and growth`.

## What works (`runtime-probed`)

Probe `probes/probe-lay-response.seed1.ts` (seed 1):

**Pure multiplier sweep** on the seeded laying flock (age factor 0.85, shell 100):

| Light hours | `layerProductionFactor(...).multiplier` |
|---|---|
| 8 | 0 |
| 10 | 0 |
| 12 | 0.425 |
| 14 | 0.85 |
| 16 | 0.85 |
| 18 | 0.85 |

- Light response is linear from 10 h to the 14 h stimulatory point and clamps at
  1: `max(0, min(1, (light - 10) / (14 - 10)))`.
- **Molt suppression**: `startForcedMolt` sets `moltDay` and
  `layerProductionFactor` returns `0.15` while the batch is molting. After the
  45-day recovery (`advanceLayerProgramNight` clears `moltDay`), the same flock
  returns to 0.878 (age factor grew during the window) with shell quality 98.
- **Age curve**: explicit age sweep gives 0 at placement day, 0.85 at day 126
  (onset of lay), 1.0 at day 276, and 0.722 at day 526 — the taper is live.
- **Settled daily accrual** (one ticked day through the real livestock system,
  fed and watered): 14 h = 38.69 product units; 8 h = 0. Difference 38.69.
  `productUnitsPerHead` multiplies by
  `min(1, layingHead / head) * layerCycle.multiplier` before dividing by 4, and
  `updateLivestock` adds `head * productUnitsPerHead * productionSufficiency`.
- `manage_poultry action=light` and `action=molt` changes are picked up on the
  next tick without any cache rebuild; `layerProductionFactor` reads the
  persisted `photoperiodHours` and `moltDay` each call.

## What is broken or missing

1. **No code defect in the response chain.** The multiplier, age factor and
   molt suppression are all live in the daily egg count; the probe confirms the
   persisted light value reaches `productUnitsPerHead`.
2. **`layerLayMultiplier`'s docstring overstates what it does.** It says
   "Light-driven lay multiplier and molt/age effects" but the molt 0.15 cap is
   only applied in `layerProductionFactor`; calling `layerLayMultiplier` alone
   during a molt returns the un-suppressed value (`0.94`, not `0.15`). This is
   exactly why the status tool (finding 2) misreports a molting flock.
3. **Dead zone 8–10 h**: lights at or below 10 h yield exactly 0. Not a bug, but
   worth knowing when reading "short-day"; there is no graded response between
   8 and 10 h.
4. **Feed sufficiency scales the accrual** (`productionSufficiency`), so the
   multiplier alone is not the whole daily egg count — a starved flock produces
   nothing even at 14 h. The observation does not show the feed-sufficiency
   factor; an agent can infer it from `feedReserveKg` / `herdSufficiency`.

## Verdict

**Working as intended.** Persisted light hours and molt state change the daily
egg count through the live tick path; 14 h is the stimulatory plateau and molt
suppresses output to 15% for 45 days.
