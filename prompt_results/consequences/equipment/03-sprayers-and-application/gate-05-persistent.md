# Gate 5 - Persistent

Evidence class: **source-verified**. Runtime not probed; 730-day assertions are
source-derived only.

## Trace

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `spray_field` (15), `manage_sprayer` (93.1), `lay_up_machine` (72.8), `sell_machine` (45) |
| Registration/availability predicate | `availableToolsForState` |
| Handler | `registry-work-orders.ts#createSprayWorkOrder`; `registry/sprayer-hygiene.ts`; `machinery-logistics.ts#layUpToolEntry` |
| Engine mutation | `crop-operations.ts#applySprayWorkOrder`; `sprayer-hygiene.ts#recordSprayResidue`, `#drainSprayerForLayUp`; `agronomy.ts#decayHerbicideCarryover` |
| Scheduler/Night caller | `createSchedulerSystem`; `createMachinerySystem` |
| Persisted state | `extendedSystems.sprayerHygiene`; field `rei`/`plantBack*`/`herbicideCarryover`/`weedResistance`/`sprayDamage`/`sprayRateByProduct`; machine condition/lay-up; compliance violations; unpaid fines |
| Observation/alert | `manage_sprayer status`; `get_field_status`; `get_notices`; `get_machinery_status` |
| Recovery action | Cleanout, rinsate, calibration, repair, lay-up, sale |
| Buyer/disposal gate | Grade at harvest; residue outlet absent |
| Ledger/NAV settlement | Ledger carries every cost; `computeNav` reads persisted machine resale and lot value |
| Exact source symbol | `src/farmbench/engine/sprayer-hygiene.ts#recordSprayResidue`; `src/farmbench/engine/clock.ts#advancePhase` |
| Evidence class | source-verified |

## What survives a year boundary

`advancePhase` (`clock.ts`) only rolls `yearIndex/day/phase/ticks`; it performs
no farm-state reset. Domain stamps are absolute or carry their own year index.

| State | Persists? | Evidence |
|---|---|---|
| Tank residue and contamination maps | Yes | Stored in `extendedSystems.sprayerHygiene`, never year-scoped; only `cleanSprayer`, legal rinsate or lay-up drain rewrite residue |
| Boom-spill records | Yes in principle, but `registerSprayer` can drop them | `sprayer-hygiene.ts` lines 215-225 |
| REI window | Yes | `field.rei.untilTick` is absolute and `untilYearIndex` is stamped (`crop-operations.ts` lines 1138-1145); `reiEntryBlocked` compares ticks |
| PHI / plant-back | Yes | `field.plantBackUntilYear/Day`, zone `pesticidePhiUntilDay` |
| Herbicide carryover | Yes, decaying | `agronomy.ts#decayHerbicideCarryover` |
| Weed resistance | Yes; the same-mode streak is year-scoped by design | `crop-operations.ts#weedResistanceForOrder` checks `prior.yearIndex === completedClock.yearIndex` |
| Machine wear / cold exposure | Yes | `machine.condition`, `coldExposureCount` keyed by year index |
| Unpaid fines / liabilities | Yes | `payOrAccrue` leaves a payable; NAV reads obligations |
| Damaged output | Yes | Lot grade/value stamped at harvest; no regrade restores it |
| Pollinator notice validity | No - requires `notice.yearIndex === clock.yearIndex` | `sprayer-hygiene.ts#pollinatorNoticeActive` |
| Pesticide storage expiry | No rollover: `expiryYearIndex` stays the storage year | `sprayer-hygiene.ts#inventoryPesticide` lines 838-842 |
| "Annual" applied rate | Does not reset - it is lifetime | `crop-operations.ts` lines 990, 1121-1125; no reset writer anywhere |

## Required proof

Residue, contamination, resistance, carryover, REI/PHI/withdrawal, wear, debt
and damaged lots survive their documented boundaries: **verified for REI,
PHI/plant-back, carryover (decaying), resistance, wear, debt and lot damage;
refuted for booms spills and per-machine contamination when another sprayer is
registered, and the storage-expiry stamp is truncated at day 365.** The
"annual" rate cap persists too, which is persistence in the wrong direction.

**Verdict: Partially functional.**
