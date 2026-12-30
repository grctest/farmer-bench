# 2. Cold-wet assessment

Scope: `assessColdWetNewborn`, risk flags and whether wet-cold conditions are
actually detected.

## What works

`src/farmbench/engine/livestock-ration.ts#assessColdWetNewborn` (line 1285)
takes `shelterKind`, `beddingDry`, `tMinC`, `precipMm` and `newborn`, and
returns `code` (`SHELTER_OK` | `COLD_WET_RISK`), `healthPenalty`,
`newbornLossShare`, `outputMultiplier` and a human-readable `note`.

The exposure function is real and monotone in each leg:

| Leg | Values |
|---|---|
| shelter | barn `0`, shelter `0.25`, windbreak `0.55`, open `1` |
| bedding | dry `0.4`, wet `1` |
| cold (`tMinC`) | ≥10 C `0`, 0–10 C `0.4`, −10–0 C `0.7`, <−10 C `1` |
| rain (`precipMm`) | 0 mm `0.3`, <5 mm `0.6`, ≥5 mm `1` |

`exposure < 0.1` returns `SHELTER_OK`; otherwise
`healthPenalty = exposure * 2`, `newbornLossShare = min(0.3, exposure * 0.3)`
when `newborn` is true (0 otherwise), and `outputMultiplier = 1 - min(0.3,
exposure * 0.25)`.

It is wired into the live Night path inside
`src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` (lines 559–584):
when `herd.shelterKind !== undefined || newborn`, it computes the assessment
from `weather.tMinC`, `weather.precipMm`, `beddingDryFor(herd, clockOrdinal)`
and the `newborn` flag, then adds the health penalty, applies the output
multiplier to gain and yield, and (for `newborn` only) subtracts
`ceil(cohort * newbornLossShare)` head from the herd.

Runtime behavior (`--seed 1`, day 1 weather `tMinC -1.8`, `precipMm 2.2`):

- Open shelter, wet bedding, −2 C, 8 mm rain, newborn: `COLD_WET_RISK`,
  `healthPenalty 1.4`, `newbornLossShare 0.21`, `outputMultiplier 0.825`.
- Barn, dry bedding, same weather: `SHELTER_OK`, all penalties zero.
- `herdDiscipline` for a 40-head open sheep herd (2-day-old newborn cohort with
  no tracked `newbornHead`): `headLost 1`, `healthPenalty 0.42`,
  `gainMultiplier/yieldMultiplier 0.948` and a `HUSBANDRY_DISCIPLINE` notice.
- The existing `tests/unit/engine/w6-livestock-environment.test.ts` test
  "newborn cold-wet loss is default-on without a shelter seam" passes.

The path is default-on: an unmanaged newborn cohort still suffers cold-wet loss
without needing a shelter or care ledger, as `lat.md/livestock.md` and
`lat.md/nutrient-herd-detail.md` require.

## What is broken or missing for an AI agent

- **Wind is not an input.** The doc comment says "exposure is wind x wet x
  cold", and `livestock-depth.ts` has a windchill model
  (`coldStressIndex` / `COLD_DANGER_WINDCHILL_C = -12`), but
  `assessColdWetNewborn` only receives `tMinC`. A windy, just-above-freezing
  night with dry bedding can read `SHELTER_OK` although the windchill index is
  dangerous. `herd.shelterKind` is used as a crude wind proxy only.
- **`herdDiscipline` computes `coldWetRisk` and then throws it away.** The tick
  never reads `discipline.coldWetRisk`; it is not stored and not used for a
  notice, so the only published risk is a separate observation recomputation
  (with a different bedding window — see [03-bedding-dry-zones.md](03-bedding-dry-zones.md)).
- **`coldWetRisk` observation is not scoped to newborns.** A mature herd with no
  newborns still reads `coldWetRisk: true` when the exposure band is crossed
  (`get_herd_status` probe: 126-day layer, `newborn.head 0`, `coldWetRisk true`).
  That masks "exposure exists" as "newborns at risk".
- **Cold-wet loss ignores tracked newborn records.** The head loss is
  `ceil(cohort * share)` where cohort comes from `newbornHeadFor(herd, 1)` — a
  fallback of 1 head when untracked, and never attributed to the individual
  newborns in the detail seam (`advanceHerdDetail` selects deaths by generic
  vulnerability). A protected consumer cannot tell which lambs survived; see
  [06-mortality-settlement.md](06-mortality-settlement.md).
- **Only the coldest-3-days window is covered.** The tick sets `newborn` from
  `calved || herd.daysSinceBirth <= 7`, and `disciplineHerd` only overrides
  `daysSinceBirth` for a tracked `newbornHead` up to day 7. The
  `newbornHead` flag also expires after 3 days (`livestock-tick.ts`), so the
  cohort's cold-wet exposure ends earlier than the published 7-day newborn
  window once the stamp is gone.

## How to fix it

- Add `windMs` (and/or feed the existing `coldStressIndex(tMinC, windMs)`) to
  `assessColdWetNewborn` in `src/farmbench/engine/livestock-ration.ts`, and pass
  `weather.windMs` from `herdDiscipline`. Keep the existing 4-leg product as the
  base when wind is omitted so existing tests stay bit-identical.
- Consume `discipline.coldWetRisk` in `advanceHerdForTick`: publish it on the
  herd or emit a bounded notice (and remove the separate observation
  recomputation so there is one authority).
- Use the persisted calving stamp (`lastFarrowing*`, `colostrum.lastBirth*`) to
  derive `newbornAgeDays` for both the cold-wet window (≤7) and the creep window
  (≤21), and use that age in `newbornHeadFor` instead of the expiry-based
  `newbornHead`.
- Gate the observation flag by newborn presence (or rename it) — see
  [01-orientation.md](01-orientation.md).

## Evidence

- Source: `src/farmbench/engine/livestock-ration.ts#assessColdWetNewborn`,
  `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`
  (`BEDDING_DRY_DAYS`, `beddingDryFor`, `newbornHeadFor`),
  `src/farmbench/engine/livestock-tick.ts` (`disciplineHerd`, `newbornHead`
  set/expire), `src/farmbench/engine/livestock-depth.ts#coldStressIndex`,
  `lat.md/livestock.md`, `lat.md/nutrient-herd-detail.md`,
  `lat.md/environmental-systems.md`, `lat.md/weather.md`.
- Runtime: direct `assessColdWetNewborn` probes at open/wet and barn/dry;
  `herdDiscipline` probe; `w6-livestock-environment.test.ts` (11/11 pass).

## Stage verdict

**Pass.** Wet-cold conditions are genuinely detected and the assessment drives
real health, condition and newborn head loss. Wind and tracked-cohort
attribution are the remaining fidelity gaps.
