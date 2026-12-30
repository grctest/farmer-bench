# 07 — Profit

Stage 7: does a fixed-seed 365-day year reward guarding and hygiene and punish exposure through losses, or is it cosmetic?

## Method

Two layers:

1. **Isolated predation year (probe P2):** seed 1, register `H-001`, run 365 `advancePredationNight` calls with the clock set to each day. Two arms: `unguarded` (registered, no controls, no hygiene) and `guarded` (electric fence 35,000c + night penning 8,000c at day 1, `checkBarnHygiene` every 14 days). This isolates the predation seam from the full 1,460-tick calendar.
2. **Counterfactual lens:** `environmentalLensCounterfactual` for `seasonal-predation-farmer` in `src/farmbench/runner/lifecycle-drivers-environmental.ts`.

A full 365-day all-system run was **not** executed: one 40-tick run through `endPhase` took ~64 s, so a two-arm year would take ~40 min per arm. Evidence class `not-probed` for the all-system NAV lane.

## Result: mechanics are live, but the incentive is inverted

| Arm | Controls | Hygiene rounds | Kills | Injuries | Head lost | Final head | Final value | Cash spent | Intro multiplier |
|---|---|---|---|---|---|---|---|---|---|
| unguarded | none | 0 | 6 | 7 | 6 | 54 | 43,200c | 0c | 1.367 |
| guarded | fence + pen | 27 | 1 | 1 | 1 | 59 | 47,200c | 43,000c + 32,400c = 75,400c | 1.08 |

- Guarding saved 5 head ≈ **4,000c** of book value, while the control + hygiene menu cost **75,400c**. Even the cheapest control (`night_penning`, 8,000c, 0.45 efficacy) needs ~15 years to repay at the 60-head default scale.
- A guardian dog costs **40,000c** (`purchase_price_cents_per_head` in `src/farmbench/catalog/data/animals/animals.json`), almost the whole 48,000c flock value.
- So the mechanic is **not cosmetic** (kills, injuries, health, hygiene and introductions all move), but an agent optimizing NAV should leave the herd unguarded and unhygienic. The "guarded" arm is *worse* on cash by ~71,400c.
- `predationIntroductionMultiplier` rises from 1.04 to 1.37 on the unguarded arm, but that only multiplies a ~1.1%/yr disease hazard, so it adds almost nothing to the economic case.

## What is broken or missing

1. **Control and hygiene prices are not scaled to the herd or the annual loss.** `PREDATOR_CONTROLS` prices (fence 35,000c, penning 8,000c, lighting 18,000c, trap 10,000c) and `BARN_HYGIENE_COST_CENTS` (1,200c/round) are fixed cents, while the expected loss scales with herd value. At the default 60-head layer flock (48,000c, ~4,800c expected annual predation loss) no control pays back.
   - **Fix:** express controls as per-head or per-herd-year costs, or scale the loss/control benefit with head count; make hygiene cheaper (or fold hygiene cost into a per-head care rate). Re-derive the default flock so at least one tier of control has a positive expected return over a year.

2. **The `seasonal-predation-farmer` counterfactual is a static herd-health proxy, not a predation lane.**
   - `src/farmbench/runner/lifecycle-drivers-environmental.ts` line ~937: `herdLens('seasonal-predation-farmer', 'herd health + value', HEALTHY, WEAK, ['guarded', 'preyed'])`, with `HEALTHY = { healthPct: 100, valueCents: 600_000, feedReserveValueCents: 40_000 }` and `WEAK = { healthPct: 45, valueCents: 200_000, feedReserveValueCents: 5_000 }` (lines ~767–776).
   - It patches health/value directly and never touches the `predation` seam, controls, hygiene, range housing or a 365-day horizon. The "guarded vs preyed" arm therefore proves nothing about guarding. There is no scripted environmental driver referencing this lens.
   - **Fix:** add a predation transform that (careful arm) registers predation, installs controls, sets `predatorProofed`, keeps bedding >90 and enforces range-vs-confined; (control arm) registers with no controls and drives bedding to 40/pests to 8. Run both over a year and compare head, ledger loss and terminal NAV.

3. **No `profit` check runs on the actual predation seam.** The isolation probe needed a hand-written loop (`advancePredationNight`) because no scripted driver exercises the seam through tools over a year. An agent literally cannot learn from the benchmark that guarding is a net negative until it spends the cash.
   - **Fix:** add a small `seasonal_predation` reference lane (or test) that plays the tool surface end to end and asserts the guarded arm's terminal NAV is at least as good as the unguarded arm before publishing the persona.

## Evidence

- `runtime-probed`: P2 (unguarded vs guarded 365-night isolation), P4 (hygiene cost 1,200c, bedding/pest reset), P7 (event cap freezes year 3).
- `source-verified`: `PREDATOR_CONTROLS`, `BARN_HYGIENE_COST_CENTS`, `animals.json` guardian dog price, `lifecycle-drivers-environmental.ts` lens spec and `HEALTHY`/`WEAK` patches.
- `not-probed`: full 365-day all-system NAV comparison (tick cost).
