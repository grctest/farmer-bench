# Gate 5 - Persistent

Prompt `06-sheep` | Seed `1` | Ruleset `standard` (prompt default; source `realism_v1`) |
Observability `full` | Detail `herd` (prompt default; source `individual`) |
Perturbation `baseline` | Difficulty `standard` | Stance `pragmatist` | Horizon 365/730 (year-boundary).

Evidence: **source-verified**; **runtime-probed: none**; prior reports **historical**.

## Trace tuple

- **Public tool/action and schema**: end the year with an unshorn, parasitized,
  copper-dosed or diseased flock, then read status and sell in the next year.
- **Registration and availability predicate**: as Gate 1.
- **Handler**: as Gate 1.
- **Engine mutation / survival across the boundary**:
  - `HerdState` is one persisted object; `healthPct`, `conditionScore`, `treatments`,
    `copperDoseStamps`, `copperAttributionCapped`, `woolLastShearYearIndex`,
    `speciesDetail.last*Check*`, `mortalityDebt`, `disease`, `quarantineUntilDay`,
    `predation.events/controls/guardianHerdIds`, `paddockId` and individual
    `withdrawalUntilYearIndex/Day` are not cleared by the day-365 rollover. The rollover
    only advances `clock.yearIndex`/`day` (`src/farmbench/engine/clock.ts#advancePhase`).
  - `PaddockState.parasiteLoad`, `restDays`, `forageCeilingKgHa` persist.
  - Wool lots are year-scoped ids, so a new year's clip cannot overwrite an old one
    (`WOOL-<year>-<herdId>`, `applyWoolClip`).
  - Withdrawal treatment records are absolute ticks (`startedTick + withdrawalTicks`),
    so they survive the boundary; quarantineUntilDay is an absolute ordinal.
  - `migrateHerdHealthStamps` carries disease, `quarantineUntilDay`, outstanding
    treatments, evasion marker and material-vector ids to a replacement herd
    (`src/farmbench/engine/livestock-movements.ts#migrateHerdHealthStamps`).
- **Scheduler/Night caller**: clock rollover in `runTick`; no livestock reset pass exists.
- **Persisted state**: as above.
- **Observation/alert**: next-year `get_herd_status` shows the same care ages, withdrawal,
  wool grade inputs and quarantine; the sale gate re-publishes the same codes.
- **Recovery action**: paid treatment, sheep-mineral, rest, shear, cull.
- **Buyer/disposal gate**: `livestockSaleGate` reads absolute-day quarantine and
  tick-based withdrawal after rollover.
- **Ledger/NAV settlement**: NAV sums the same herd and lot values; no year-close write-up.
- **Exact source symbol and evidence class**: symbols above are **source-verified**;
  the "no silent reset" design claim is **committed-artifact** (`lat.md/livestock-systems.md`)
  and **source-verified** by the absence of any clearing path.

## Caveat

`migrateHerdHealthStamps` does not carry `copperDoseStamps`, `copperAttributionCapped`, or
individual copper `diseaseId`/`withdrawalUntil*` stamps. A `buy_livestock` replacement
(`replacesHerdId`) therefore starts clean of copper history while the retired row keeps it
(F11). The retired row is not removed, so the record is not destroyed, but the active
enterprise is laundered.

## Verdict

**PASS with caveat.** No silent year-boundary reset of health, care ages, copper stamps,
withdrawal, quarantine, parasite load, shear year, wool lot grade, mortality debt or
predation history was found. The replacement-herd copper gap is recorded as F11.
