# Bloom-calendar farmer - re-audit of current source

Fresh source-only audit of FarmBench for the narrow lens: wildflower nectar
windows and crop bloom state drive honey flow, and mowing a bloom crop blacks
out nectar. No app run, dispatcher probe or live provider was used; every claim
below is source-verified and marked "not re-probed" where runtime behavior
would be needed.

## Overall verdict

**PARTIAL** - bloom state does reach honey flow, and a mowing blackout exists,
but the calendar is converted on the wrong basis, two nectar-season authorities
disagree, and the blackout is only stamped by forage/pasture cuts. No blocking
dead end was found.

- Technical: the bloom calendar is loaded and consulted
  (`BEES.BLOOM.CALENDAR`), `bloomBonusForField` reaches the daily honey-gain
  path (`BEES.HONEY.BLOOM_MULTIPLIER`), `FORAGE_CUT_NECTAR_WINDOW_DAYS` blacks
  out a cut field (`BEES.BLACKOUT.WINDOW`), and harvest capacity/grade settle
  through the ledger (`BEES.HARVEST.CAPACITY`).
- Economic: **not demonstrated**. No fixed-seed 365-day run was executed
  ("runtime not re-probed"), so no profit claim is made.

## Findings by severity

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 1 |
| Medium | 4 |
| Low | 2 |

See [findings-and-fixes.md](findings-and-fixes.md) for evidence and exact
fixes, and [verification.md](verification.md) for the symbol-by-symbol check.

## Index

- [01-orientation.md](01-orientation.md) - stage 1: seeing bloom, nectar window and alerts.
- [02-placement.md](02-placement.md) - stage 2: hives, `bloomBonusForField`, near-bloom factor.
- [03-calendar-windows.md](03-calendar-windows.md) - stage 3: nectar season and cut window.
- [04-mowing-blackout.md](04-mowing-blackout.md) - stage 4: mowing a bloom crop.
- [05-honey-flow.md](05-honey-flow.md) - stage 5: bloom bonus to daily honey gain.
- [06-harvest-and-grade.md](06-harvest-and-grade.md) - stage 6: harvest, grade, capacity.
- [07-profit.md](07-profit.md) - stage 7: economics of a bloom-aligned year.
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## What was re-read

Shared design context: `README.md` plus the non-test `lat.md` docs, with
`crops.md`, `catalog-domains.md`, `land-water.md`, `livestock.md`,
`weather.md` and `environmental-systems.md` as the load-bearing ones for this
lens. Source: `src/farmbench/engine/bees.ts`,
`src/farmbench/engine/apiary-quality.ts`,
`src/farmbench/engine/bees-winter-storage.ts`,
`src/farmbench/engine/calibrated-livestock.ts`,
`src/farmbench/engine/apiary-gates.ts`,
`src/farmbench/engine/apiary-booking-fee.ts`,
`src/farmbench/core/calendar.ts`,
`src/farmbench/tools/livestock/registry-apiary-*.ts`,
`src/farmbench/tools/livestock/registry-livestock-bees*.ts`,
`src/farmbench/engine/observe-views.ts`,
`src/farmbench/tools/registry/foundation.ts`,
`src/farmbench/engine/forage.ts`,
`src/farmbench/tools/registry/field-work.ts` and
`src/farmbench/catalog/data/apiary/apiary.json`.

## Resolved items not re-reported

The prompt notes say bloom-derived floral purity and the blackout consequence
and counterfactual were resolved. Source confirms the machinery exists: the cut
window returns the dearth floor (`apiary-quality.ts` 860-871), the daily tick
applies the multiplier (`bees.ts` 1282-1284), and floral purity has a bloom
input (`bees-winter-storage.ts` 121-122). The remaining defects are about
basis, coverage and one-shot derivation, not absence.
