# 07 — Profit

> Stage 7: does a fixed-seed 365-day year reward shearing and hygiene and punish fly/lameness through health and condition loss, or is it cosmetic?

## Design intent (docs)

- A run is scored on net asset value at year end: `README.md` (root); `lat.md/scoring.md`.
- Condition affects cull value (`cullValueCents` factor `0.6 + (conditionScore-1)/4*0.4`): `lat.md/livestock-systems.md` §Genetics and breeding.
- Welfare affects buyer standards and a premium up to 8%: `lat.md/livestock-systems.md` §Welfare and husbandry.
- Wool economics: `WOOL_CENTS_PER_LB` (113c) with grade multipliers: `lat.md/livestock-systems.md` §Routine procedures.

## What the code does (source-verified)

- Fly/lameness penalties reduce `healthPct` via `adjustedHealthPct` (`livestock-tick.ts`) and add a small nightly mortality (`programmePenalties.mortalityRate`).
- `healthPct` feeds `healthMortality` (up to 0.015) and `welfareIndex` (health is 20% of the welfare score) and `conditionScoreFromHealth`.
- Shearing yields a saleable wool lot: 40 head × 8 lb = 320 lb; at grade A 113c/lb → 36,160c (~$361.60); at grade B 101.7c/lb → 32,544c.
- Costs: `dip_footbath` 1,000c; `fly_control` `max(500, head*50)` (2,000c for 40 sheep); `checkBarnHygiene` 1,200c; `husbandry_task shear` 2,000c; `shear_wool` 0c.
- A sheep fly-season with no programme pays health 0.65/night + mortality 0.001; shorn pays 0.15 health + 0 mortality; controlled pays 0.25/night (FEC + housing).
- `conditionDrift` + the 3-tick health recovery determine whether any of that reaches NAV.

## Runtime probe (seed 1, current tree)

- Fly season 112 days; wet days 20.
- Controlled discipline model (see [06-condition.md](06-condition.md)): unmanaged unshorn vs fully managed ends at health 100 / condition 5 / head 39 vs 100 / 5 / 40, i.e. **one head of 40** lost from the `mortalityRate` channel.
- Wool clip: `shear_wool` returned 320 lb; `clipValueCents: 36,160` grade A; the clip is the only clear revenue difference.
- The live 120/220-day probes were confounded by a seeded enteric disease event, so they did not isolate the husbandry-only NAV delta.

## What works

- Shearing is a genuine revenue action (wool lot at grade-adjusted price) and also reduces the fly penalty; it is the strongest economic lever in this lens.
- Footbath, fly control and hygiene are paid actions, so the agent can see the cost; the wool clip more than covers a season's footbath (1,000c) and fly control (2,000c).
- If a herd is neglected/crowded/overstocked, the health and welfare channels do have teeth.

## What is broken or missing for an agent

- **The fly/lameness punishment is close to cosmetic for a well-cared herd (F2).** Health is held at 100 by 3-tick recovery, so condition stays 5, welfare stays high, mortality is ~1 head per 40 per year, and there is no meaningful NAV penalty. The year-end difference between a fully managed and an unmanaged sheep flock (excluding the wool clip and costs) is ~1 head (~2.5% of flock) — far below the 4,000–5,000c annual intervention cost unless the wool clip is counted.
- **Hygiene has no NAV consequence unless it is a feedlot or an ammonia/ disease event fires (F4).** For sheep, bedding 95 vs 90 changes nothing in the husbandry penalty unless it crosses the 25 ppm ammonia threshold; the wet-footbath/lameness penalty is unaffected.
- **Shearing economics only work because the wool clip itself is a product.** The "shearing before heat" advisory (`heatRelief`) is wrong (F7) and the heat relief is small relative to heat intake (0.5 share), so the winter/shear timing edge is mostly the wool clip.
- **No counterfactual readout in the observation** telling the agent the projected cost of unchecked fly/lameness pressure; the agent must infer it.

## Fixes

- **F2 (High):** the highest-leverage fix for this stage — make the nightly penalty persist into the day (see [findings-and-fixes.md](findings-and-fixes.md) F2). Even a simple cap (`recovery ≤ 0.25 * penalty` or apply `dHealth` on all ticks) would let the 112-day fly season move health by ~45–70 points and condition by ~1–2 points, restoring a real NAV gradient.
- Consider adding a fever/lameness yield or weight-gain debit (not just health) so the fly/lameness loop shows up in production and cull value, not only mortality.
- Add `navImpactEstimateCents` (or a `husbandryPressureCostCents`) to the observation so the agent sees the downside of inaction.

