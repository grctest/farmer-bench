# Stage 6 — Condition

The prompt expects managed and unmanaged herds to diverge in body condition under fly/lameness pressure. `bodyConditionScore` and `conditionDrift` are both live, but the per-tick health recovery in `updateLivestock` is larger than any possible husbandry health deduction, so a fed herd's health stays pinned at 100 and condition never sees the pressure.

## What works

- `bodyConditionScore(kgLive, kgTarget)` (`src/farmbench/engine/livestock-depth.ts:9-16`) maps the live/target weight ratio to a 1–5 score; `bcsTrend` (`:35` onward) computes a least-squares slope, surfaced by `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:249`). [[lat.md/nutrient-herd-detail#Body condition and hazards]]
- `advanceHerdForTick` computes `conditionScore` from `bodyConditionScore` for growth species and from `conditionScoreFromHealth` otherwise (`src/farmbench/engine/livestock-tick.ts:714-720`), uses it for `conditionMortality` (`:721-722`) and writes it to herd state plus a bounded `conditionScoreHistory` (`:794`, `:983-990`). [[lat.md/livestock-systems#Nutrition and growth]]
- `conditionDrift` (`src/farmbench/engine/livestock-reserves.ts:130-182`) is applied in `updateLivestock` (`src/farmbench/engine/livestock.ts:252-260`) with feed/water sufficiency, thermal load and `healthPct`, so genuine feed or water shortfalls do move condition.
- Husbandry health penalties are computed and applied: `dHealth = night ? discipline.healthPenalty : 0` (`livestock-tick.ts:364`) is folded into `adjustedHealthPct` (`:241-260`, called at `:905`), and fly/lameness also add `dMortality` (`:365`).

## What is broken or missing for an AI agent

- **Health recovery dominates the penalty.** `updateLivestock` adds `+0.25` health every tick when the herd is not starved (`src/farmbench/engine/livestock.ts:247-249`) — four times a day, +1.0/day. The largest possible nightly husbandry deduction is `0.15` (FEC) `+ 0.4` (unshorn sheep strike) `+ 0.25` (wet footbath) `+ 0.1` (housing) = `0.9` (`livestock-husbandry.ts:473,481,497,508`), applied at night only (`livestock-tick.ts:364`). Net per day ≥ `+0.1`, so `healthPct` is clamped at 100 for any adequately fed herd. Managed and unmanaged herds cannot diverge in health.
- **`conditionDrift` only reacts below health 50.** Its health term is `if (health < 0.5) delta -= 0.1` (`livestock-reserves.ts:168-173`); with health pinned at 100 the term is instead `+0.02`, so fly/lameness never enter the condition drift at all.
- **Weight-based condition cannot see health at all.** For growth species, `avgWeightKg` is driven by feed gain × `discipline.gainMultiplier` (`livestock-tick.ts:880-899`); the only husbandry terms in `gainMultiplier` are heat-intake/shear recovery and ration completeness (`livestock-husbandry.ts:142-189,327-348`). Fly strike and footbath lameness never touch weight, so `bodyConditionScore` is structurally insensitive to them.
- **Condition is computed before the nightly health adjustment.** `conditionScore` at `livestock-tick.ts:714` uses the pre-adjustment `herd.healthPct`, while `adjustedHealthPct` runs at `:905`, so even in a starved herd the condition response lags by a tick.
- **Mortality is floored away for ordinary herds** (stage 2), removing the last channel through which strike/lameness could affect head count and therefore output.

## How to fix

- Make recovery conditional rather than unconditional: apply `+0.25` only when `healthPct < 100 - husbandryDebt`, or track a `healthDebt` seam that recovery cannot erase while an unmanaged penalty is active. At minimum reduce recovery to a daily (not per-tick) amount so a 0.4–0.9/day penalty can actually lower health.
- Feed the fly/lameness health signal into condition explicitly: pass `dHealth` into `conditionDrift` as an additional stress term (`livestock-reserves.ts:130-182`), or make the growth-species `conditionScore` blend weight ratio and `healthPct` instead of using only weight (`livestock-tick.ts:714-720`).
- Accumulate fractional mortality and release it with a seeded draw (stage 2 fix) so head loss can occur for small herds.
- Add a counterfactual test: seed 1 with a herd that receives `fly_control`, timely footbath and shearing must end with materially higher `healthPct`, `conditionScore` and NAV than an otherwise identical unmanaged herd.

## Evidence

Source-verified: `livestock-depth.ts:9-16,35`; `livestock-tick.ts:241-260,364-365,714-722,794,880-899,905,983-990`; `livestock.ts:247-260`; `livestock-reserves.ts:118-123,130-182`; `livestock-husbandry.ts:142-189,327-348,473,481,497,508`; `foundation.ts:249`. Runtime probe unavailable (no `bun` / injected EIO), see folder README.
