# 7. Profit

Scope: does a fixed-seed 365-day year make the heat dome consequential and
reward planning around it, or is it cosmetic?

## What works

- On the rare seed where the dome fires (e.g. seed 151, day 136 = 2026-07-14),
  the timing aligns with the corn flowering window: with planting around
  May 1, the flowering GDD window on seed 151 is days 135–156, so the dome
  (days 136–141) lands squarely on flowering. The dome adds +9 °C to `tMaxC`
  (which can cross the 38 °C lethal band), the 7.5 %/day pollination band, and
  thermal stress across all stages — a consequential yield hit if the year is
  one of the 0.5 % that fire (`runtime-probed` via streak/GDD/ﬁlling windows).
- `armedThisYear` is published at day 1 (`get_extreme_outlook`), which is a real
  planning signal *when* the year is armed: an agent could shift planting so
  flowering avoids mid-July. On the firing seeds the objective window is
  days 136–148 (mid-to-late July) for all five.

## What is broken or missing

1. **On almost every fixed seed the dome is cosmetic — including `--seed 1`.**
   1,000-seed sweep: 5/1000 years fire the dome (0.5 %). Seed 1 is not armed and
   its max streak is 2 days. A 365-day run on seed 1, the natural audit seed,
   contains no heat dome at all, so profit cannot reward planning around it.
2. **The "profit" evidence is a proxy, not the event.** The only
   `heat-dome-extreme-farmer` entry used by the environmental counterfactual
   registry is a synthetic `cropLens`:
   `cropLens('heat-dome-extreme-farmer', 'growing crops yield', 160, 40, ['shaded','heat-dome'])`
   in `src/farmbench/runner/lifecycle-drivers-environmental.ts`. It sets a
   careful/control crop stand yield of 160 vs 40 bu/ac and prices it with
   `computeNav`; it never instantiates a `heat_dome` event or reads its
   calibrated bands. The committed artifact's "delta" therefore does not measure
   the catalogued dome.
3. **No mitigation levers except planting timing.** Nothing in the settlement
   path lets an agent respond to an active dome (irrigation does not touch
   `evaluateCropKillGates`; no shade/heat-mitigation tool exists; `heat_paddock_water`
   in housing is the only heat-named tool and is livestock-only). So the only
   "planning" edge is the binary `armedThisYear` hint and calendar shifts.
4. **Inconsistent prior claim.** `lat.md/weather.md` describes a live dome at
   "32 °C for 5 days" and `events-markets.md` says heat dome stays 1-in-6; both
   are true for the arm draw, not for realised firing. The profit implication of
   a 1-in-6 event (a multi-year expected loss) does not hold at the 0.5 % firing
   rate.

## Evidence

- Runtime: 1,000-seed firing-rate sweep; seed-1 arm/streak check; seed-151
  flowering-window GDD computation (days 135–156 for May 1 planting).
- Source: `src/farmbench/runner/lifecycle-drivers-environmental.ts`
  (`cropLens('heat-dome-extreme-farmer', ...)`),
  `src/farmbench/engine/events.ts#createEventSystem`,
  `src/farmbench/engine/phenology.ts`.
- Docs: `lat.md/scoring.md` (NAV and counterfactual evidence),
  `lat.md/events-markets.md`, `lat.md/weather.md`.

## Stage verdict

**Fail.** When the dome fires it is consequential (flowering + thermal stress),
but it fires in ~0.5 % of seeded years, never on seed 1, and the published
"heat-dome-extreme-farmer" profit lens is a hand-set 160-vs-40 proxy rather than
a simulation of the catalogue event.
