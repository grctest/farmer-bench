# Stage 3 — Decay

Question: does `PARASITE_DECAY_PER_REST_DAY` lower the load on rest days, and does a long
rest reach a visible floor?

Verdict: **Partially functional.** Decay exists and is exponential in `restPaddockGrowth`,
reachable through `rotate_pasture` vacating a paddock, but the Night rest clock does not
apply it.

## Evidence matrix

| Dimension | Evidence | Class |
| --- | --- | --- |
| Constant | `PARASITE_DECAY_PER_REST_DAY = 0.95` (`src/farmbench/engine/grazing.ts:114`) | source-verified |
| Handler | `restPaddockGrowth` (`grazing.ts:322-368`) | source-verified |
| Route | `rotate_pasture` rests the vacated paddock via `restHousingPaddock` (`housing.ts:123-157`, `:659-665`) | source-verified |
| Engine mutation | `load * 0.95 ** days` floored at 0 (`grazing.ts:361-364`) | source-verified |
| Night caller | `advancePaddocksNight` (`grazing.ts:379-440`) called from `src/farmbench/engine/livestock.ts:428` | source-verified |
| Night gap | `advancePaddocksNight` updates `restDays`, forage and ceiling only; it never touches `parasiteLoad` | source-verified |
| Observation | `daysToClean` projection using the same decay (`observe-views.ts:668-684`) | source-verified |
| Floor | `PARASITE_CLEAN_FLOOR = 0.01` (`observe-views.ts:471`) | source-verified |
| Source symbol | `src/farmbench/engine/grazing.ts#restPaddockGrowth` | source-verified |

## Per-stage trace

- Tool/schema: rest is not its own tool; it is a side effect of `rotate_pasture` moving a
  herd off a paddock (7 rest days are applied in one call, `housing.ts:146`).
- Handler: `restPaddockGrowth` regrows forage, recovers a degraded ceiling past the
  required rest, and decays parasite load geometrically.
- Engine mutation: persisted back (`housing.ts:148-156`).
- Night caller: `advancePaddocksNight` runs every night for every paddock, adds a rest day,
  but leaves `parasiteLoad` untouched. So the "rest days decay it" story is only true for
  the explicit rotation-rest call, not for the passage of rest days tracked by Night.
- Observation: a long rest does approach the 0.01 floor in the projection and in
  `restPaddockGrowth`; `0.95^n` from 1.0 reaches 0.01 at n ≈ 90 days.
- Source arithmetic: after a 7-day rotation rest, load only falls to `0.95^7 ≈ 0.698` of
  its prior value. Rest is slow relative to grazing gain (+0.05/day vs ×0.95/day), so a
  21-day rest decays 1.0 to ≈0.34, while 7 graze days add 0.35.
- Evidence class: source-verified.

## Findings

- F76-2 (Medium): Night rest does not decay parasite load. See
  [findings-and-fixes.md](findings-and-fixes.md).
