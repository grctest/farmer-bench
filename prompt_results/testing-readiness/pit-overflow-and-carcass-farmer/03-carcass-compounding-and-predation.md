# Carcass compounding and predation coupling

## Scope

`disposalCompoundCharge` and `DISPOSAL_COMPOUND_PATHOGEN` must raise the penalty per
missed deadline, and uncollected carcasses must feed `predationIntroductionMultiplier`
instead of vanishing.

Prompt anchors: `lat.md/environmental-systems.md#Waste handling`,
`lat.md/livestock-systems.md#Predation and barn hygiene`.

Source anchors:
- `src/farmbench/engine/livestock-husbandry.ts:1568` `DISPOSAL_COMPOUND_PATHOGEN`
- `src/farmbench/engine/livestock-husbandry.ts:1673` `disposalCompoundCharge`
- `src/farmbench/engine/livestock-husbandry.ts:1700` `advanceDisposalCompounding`
- `src/farmbench/engine/finance/lifecycle-night.ts:46` Night-chain call
- `src/farmbench/engine/predation.ts:188` `uncollectedCarcassCount`
- `src/farmbench/engine/predation.ts:1069` `predationIntroductionMultiplier`
- `src/farmbench/engine/livestock-tick.ts:1160` multiplier wired into `advanceHerdDisease`

## Method

Fixed-seed runtime probe (`probes/probe-pit-overflow.seed1.ts`, seed `"1"`): a herd
with one undisposed `death` movement on day 1 and the clock on day 6 was advanced
through `advanceDisposalCompounding` for three consecutive Nights, then the same
Night was replayed. A second probe (`probe-invariants-dispatcher.seed1.ts`) swept
seeds 1–12 at the compounding cap to sample enteric outbreak seeding.

## Observed compounding schedule

`disposalCompoundCharge(daysLate)` = `min(30000, round(1500 × 1.5^daysLate))` with
outbreak probability `min(0.25, 0.03 × daysLate)`:

| daysLate | fine cents | outbreak probability |
|---|---|---|
| 1 | 2,250 | 0.03 |
| 2 | 3,375 | 0.06 |
| 3 | 5,063 | 0.09 |
| 4 | 7,594 | 0.12 |
| 5 | 11,391 | 0.15 |
| 8 | 30,000 (cap) | 0.24 |

Observed Night charges at day 6/7/8 were 3,375c, 5,063c and 7,594c on the cash
ledger (`fines` debit / `cash` credit), with one `DISPOSAL_COMPOUND` notice per
night and the deadline gate reporting `overdueHead: 1`, `deadlineHours: 53`,
`oldestAgeHours: 120`, `overdue: true`.

Replaying the same Night produced a 0c cash delta: the
`DISP-<herd>-<movement>@<clockOrdinal>` settlement key makes a Night re-run
idempotent, while the next Night charges again as `daysLate` grows.

`DISPOSAL_COMPOUND_PATHOGEN` is the literal `'enteric'`. Across seed 1–12 at
`daysLate = 8` (probability 0.24), 2 of 12 drew an outbreak; both carried
`pathogen: 'enteric'`, `severity: 0.4`, `daysRemaining: 14`, unquarantined, matching
the documented filth-route outbreak.

## Observed predation coupling

| Herd | `uncollectedCarcassCount` | `predationIntroductionMultiplier` |
|---|---|---|
| predation seam, no carcass | 0 | 1 |
| predation seam, 1 carcass | 1 | 1.02 |
| predation seam, 3 carcasses | 3 | 1.06 |

Each uncollected carcass adds `+0.02` to the disease-introduction multiplier; the
chosen disposal method multiplies the total by its `diseaseFactor` (0.75 render,
0.85 compost, 1 bury). `predationIntroductionMultiplier` is multiplied into the
`introductionMultiplier` passed to `advanceHerdDisease` each Night
(`livestock-tick.ts:1160`), capped at 2 overall. Predation kills themselves are
recorded as `death` movements, so the disposal clock and the carcass count see them
(`predation.ts` `advancePredationNight`).

Boundary note: both `predationIntroductionMultiplier` and the dead-stock gate return
early when the herd has no `predation` seam (`predation.ts:1070-1071`, and the
`continue` at `predation.ts:1029`), so carcasses on a non-seam herd do not raise the
multiplier. This is the documented opt-in seam behaviour.

## Score effect

Each missed Night posts a `fines` debit against `cash`, so NAV falls by the
compounding amount; the neighbour complaint path also moves standing, and an
outbreak (probabilistic) reduces herd health/value through the normal disease path.

## Status

- Evidence class: `runtime-probed` (seed 1, plus seed sweep 1–12) + `source-verified`
- Outcome: **works as designed**; no defects found in this path.

