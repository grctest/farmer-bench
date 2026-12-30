# Gate 5 — Persistent

**Evidence class: source-verified.**

## Boundary durability

| State | Persisted where | Survives phase? | Survives year rollover? |
|---|---|---|---|
| Spray residue on machine | `extendedSystems.sprayerHygiene.machines[]` | Yes (not tick-scoped) | Yes; cleared only by `cleanSprayer`, legal `disposeRinsate`, `drainSprayerForLayUp`/`lay_up_machine`, or asset sale (`releaseSprayerRegistration`) |
| Field/per-machine contamination | `sprayerHygiene.contaminationByField`, `contaminationByMachine` | Yes | Yes (not year-scoped) |
| Pesticide storage shelf life | `sprayerHygiene.storage[]` with absolute `expiryYearIndex/expiryDay` | Yes | Yes (absolute ordinal math) |
| Pollinator notice | `sprayerHygiene.notices[]`, 30-day absolute window | Yes | Yes (crosses year boundary by absolute ordinal) |
| Rinsate record | `sprayerHygiene.rinsate[]`, per year/day; FIFO cap 24 | Yes | Ledger retains history |
| Field REI | `field.rei{untilTick, untilDay, untilYearIndex}` | Yes | Yes |
| Field plant-back | `field.plantBackUntilDay/Year`, `plantBackRequiredDays` | Yes | Yes |
| Herbicide carryover | `field.herbicideCarryover` | Yes | Yes (not reset) |
| Weed resistance stamp | `field.weedResistance{factor, mode, sameModeStreak, orderId, machineId, yearIndex, day}` | Yes | Yes; `sameMode` deliberately year-scoped for streak, factor persists |
| Machine wear / condition / hours | `machinery.machines[].condition`, `engineHours`, `resaleValueCents` | Yes | Yes |
| Fire / spill history | `machine.lastFireEventId` / `machine.spill{onsetTick, contained, cleaned}` | Yes | Yes |
| Debt / liability | `ledger` (once-keyed postings) | Yes | Yes |
| Compliance violations | `extendedSystems.compliance.violations[]` | Yes | Yes (yearIndex stamped) |
| Calendar debt/payables | `state.liabilities`/`ledger` | Yes | Yes |

## Year-boundary checks from source

- `sprayer-hygiene.ts#notifyPollinators` and `#pollinatorNoticeActive` use absolute ordinals (`yearIndex*365 + day`) so notices survive a rollover until their 30-day window expires — intentional.
- `inventoryPesticide` computes `expiryOrdinal = yearIndex*365 + day + shelfDays` and splits it into `expiryYearIndex`/`expiryDay` — no truncation at 365 (documented fix).
- `sprayer-hygiene.ts#sprayEfficacyMultiplier` reads `storageEfficacyFactor` at absolute `yearIndex*365 + day` — expired stock keeps a persistent efficacy penalty across years.
- `field.sprayRateYearIndex` resets the annual-rate counter when it differs from the current year; `annualAppliedForField` in `work-order-label-checks.ts` reads 0 for a stale stamp — intentional (annual ceiling resets).
- `weedResistance.sameModeStreak` resets if `prior.yearIndex !== completedClock.yearIndex`, but `prior.factor` still carries into the new year — bounded.
- `layUpYearIndex` and `layUpThroughYearIndex` carry the winter protection to the next spring; `machineLaidUpForYear` matches only the stamp year.

## Persistence caveats

- **Sale clears residue**: `equipment-acquisition.ts#sellMachine` calls `releaseSprayerRegistration` which drops `machines[]` and `contaminationByMachine` for the sold id. The field-level `contaminationByField` remains. So residue is persistent until the unit is sold (F-02).
- **Boom spill**: persisted if recorded, but no live producer → no actual persistence in a normal run (F-03).
- Year rollover of `field.rei`/`plantBack`: `field.rei.untilYearIndex` is set; consumers compare `field.rei.untilTick` (useful within a run). `sprayLegalContextWithBuffer` derives remaining REI ticks from `field.rei.untilTick` and `state.clock.ticks` — tick-based, so a per-run value; component is still stable across ticks.

## Outcome

**Met** — persisted state survives ticks, phases and the year boundary; the one loss path (sale) is recorded as F-02.
