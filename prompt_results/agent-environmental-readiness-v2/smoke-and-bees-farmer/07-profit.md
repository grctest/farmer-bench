# Stage 7 - Profit

## Assessment

- Smoke is economically real for the apiary: forage reduction lowers nectar,
  taint forces worse grades (processing is a 0.4 price multiplier), and smoke
  also closes outdoor field work. Honey's catalog base is 500 cents/lb
  (`src/farmbench/catalog/data/products/livestock.json` lines 21-34), so a
  processing lot is worth 40% of an A lot.
- The committed `smoke-and-bees-farmer` lens prices exactly that grade gap: a
  synthetic honey lot at 100,000 cents (A) versus 28,000 cents (processing)
  (`src/farmbench/runner/lifecycle-drivers-environmental.ts` lines 951-958,
  built by `lotTransform` lines 372-391). It is a fixture over an injected
  inventory lot, not a simulated smoke season, so it proves the price ladder,
  not that a year rewards avoiding smoke.
- The response levers are thin. The agent cannot curtail foraging; the colony
  forages automatically. `clean_storage` is the only way to reduce taint
  (1,200 cents, effectively up to 50 points), harvest is capped at one
  successful lot per apiary day, and storage cooling is automatic. There is no
  smoke forecast, so the only in-season signal is today's cached index.
- Because taint is monotonic and saturates (see `04-honey-taint.md`), the
  economics are dominated by whether the agent discovers the mitigation action,
  not by a smoke-aware plan. Without it, honey settles at processing grade
  within weeks; with it, 1,200 cents buys about a month of clean grade.
- No fixed-seed 365-day run was executed (operator compute limit). The
  committed reference baseline is unprofitable for seeds 1-3
  (`docs/reference/scripted-year-baseline.json`, **committed-artifact**) and has
  no apiary breakdown, so it cannot settle this lens either way.
- There is no apiary-focused seasonal driver: `apiary_season_loop` only calls
  `manage_bees action=inspect` (`src/farmbench/runner/lifecycle-drivers.ts`
  lines 919-927), and the `apiary-fortnight` scenario runs 14 days
  (`src/farmbench/runner/scenario-library.ts` lines 118-125). Nothing in the
  repo exercises harvest, taint and mitigation across a year.

## Assessment of the edge

Smoke is not inert for bees, but the loop does not yet reward a smoke-aware
farmer. The agent's edge is to discover `clean_storage`, keep taint low and
harvest into it; the simulation punishes ignoring smoke mainly by saturating
taint, and it does not publish the index, the taint trend or a valid response
action where the apiary decision is made. A fixed-seed year would be needed to
confirm profitability; the static evidence says the response decision is
under-signposted, not that the apiary cannot profit.
