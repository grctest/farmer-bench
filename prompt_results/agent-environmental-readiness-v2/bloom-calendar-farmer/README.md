# Bloom-calendar farmer readiness audit

Agentic-readiness audit of FarmBench under the bloom-calendar lens: wildflower nectar windows and crop bloom state driving honey flow, with mowing a bloom crop blacking out nectar.

Overall verdict: **Partially functional.** (original verdict -> enhanced verdict: Partially
functional -> Partially functional; one Low finding added.)

The bloom calendar, bloom bonus and nectar blackout are real, live and observable through the public tool surface: `APIARY_BLOOM_CALENDAR` is consulted every night, `bloomBonusForField` multiplies colony nectar flow, and a forage cut inside `FORAGE_CUT_NECTAR_WINDOW_DAYS` forces dearth rations. The loop is not fully clean: the calendar is converted with flat 30-day months against a real 365-day clock, the mowing blackout is only stamped by forage/pasture cuts (not mowing a blooming cash crop), and the `near_bloom` placement bonus keys on crop identity rather than live bloom stage.

Technical result: the honey-flow loop is wired end-to-end (orientation, placement, calendar, blackout, honey flow, harvest/grade). Economic result: bloom alignment raises the nectar multiplier from 1.0 to 1.25 (and placement adds 1.15), while the out-of-calendar gap factor is 0.55, so source arithmetic shows the calendar is consequential; a fixed-seed 365-day profitability run was **not re-probed** (no dispatcher probe authorized).

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime: **not re-probed**.

## Stage index

| Stage | Document | Gate summary |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Exposed/Reachable/Observable |
| 2 Placement | [stage-2-placement.md](stage-2-placement.md) | Exposed/Reachable, coarse |
| 3 Calendar windows | [stage-3-calendar-windows.md](stage-3-calendar-windows.md) | Partially functional |
| 4 Mowing blackout | [stage-4-mowing-blackout.md](stage-4-mowing-blackout.md) | Partially functional |
| 5 Honey flow | [stage-5-honey-flow.md](stage-5-honey-flow.md) | Functional (source) |
| 6 Harvest and grade | [stage-6-harvest-grade.md](stage-6-harvest-grade.md) | Functional (source) |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable without probe |

## Findings summary

See [findings-and-fixes.md](findings-and-fixes.md). Counts: Critical 0, High 0, Medium 2, Low 4.

## Enhancement pass

Re-verified all five original findings against current source (5 confirmed, 0 corrected, 0
invalidated) and added 1 new finding (NEW-01 Low: a standing non-bloom field returns full nectar
although the note and dearth logic say dearth rations). Runtime not re-probed; all evidence is
source-verified.

## Design docs consulted

- `lat.md/crops.md` (crop development, flowering stages)
- `lat.md/catalog-domains.md` (catalog domains)
- `lat.md/land-water.md` (crop history, mowing)
- `lat.md/flowers.md`, `lat.md/environmental-systems.md`, `lat.md/livestock.md`
- `README.md`

## Verification

See [verification.md](verification.md).
