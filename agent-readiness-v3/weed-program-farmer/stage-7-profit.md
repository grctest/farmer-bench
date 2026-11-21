# Stage 7 — Profit

**Does a fixed-seed 365-day year reward mode rotation and mechanical control and punish treadmill chemistry through efficacy loss, or is resistance cosmetic?**

## Intended behavior

`README.md:3-7` states plainly that the shipped scripted year is **not** reliably profitable and that FarmBench is not yet a proven-playable scored benchmark. `lat.md/scoring.md#NAV and outcomes` defines dual-basis NAV, `lat.md/validity-evidence.md#Baselines` records that no profitability floor is enforced because fixed costs/yields need external calibration, and `lat.md/agent-readiness.md#Final remediation pass` lists profitability floors and fixed-cost/yield calibration as the remaining external-data item. Within that ceiling, the persona asks for a *directional* result: rotation + steel should beat treadmill chemistry because resistance should degrade efficacy.

## What works now

- A full 365-day season is playable through the public dispatcher: order inputs → plant → weed/spray → harvest → dry → `sell_spot` with `scheduleHaul` → `scoreFarmRun`. Three seed-1 seasons were driven to completion with `createRun({seed:'1'})` → `createSession` → `invokeTool` (probe `/tmp/opencode/probe-weed-profit.ts`).
- **Restraint beats the treadmill directionally, but for the wrong reason.** Seed-1 results:

| Strategy | Interventions | Harvested lot (bu) | Profit (¢) | End seedbank | Spray pass-credits |
|---|---|---|---|---|---|
| No weed control | plant + harvest + sell | 891 | −6,297,538 | 1.000 | 0 |
| Rotation + mechanical | 2 sprays (broadleaf→grass) + 6 weeder activations | 987 | −6,840,379 | 0.000 | 4 |
| Treadmill chemistry | 6 same-mode broadleaf sprays @1.0 L/ac, 30-day interval | 922 | −7,228,580 | 1.000 | 12 |

- `rotationVsTreadmill = +388,201¢`; `rotationVsNone = −542,841¢`. Rotation won because it bought less chemistry and more weeder service, not because same-mode spraying lost efficacy: the treadmill yielded *more* than no control (922 vs 891 bu), and its 12 pass-credits only reached resistance 0.60, below the 0.9 gate.

## What is broken / missing now

- **Resistance is cosmetic in profit terms.** No efficacy loss is tied to mode identity (stage 3), so treadmill chemistry is punished only by its own input cost — exactly the opposite of the persona's premise. Fixing WF-01 is prerequisite for a meaningful profit signal.
- **Mechanical control does not pay for itself.** Rotation's 96 extra bushels over no control did not cover the used weeder (472,500¢) plus two spray passes; the published 800¢/ac weeder economics are not even charged (stage 4), so the real-world tradeoff is unmodelled (WF-05).
- **Absolute profitability is broken for every mode** (−$63k to −$72k), consistent with `README.md:3-7` and `lat.md/validity-evidence.md#Baselines`. No amount of weed discipline clears the fixed-cost/yield gap; this is the STILL OPEN external-data item (WF-03).
- **Sale fragility distorted an earlier run.** A heavier 9-spray treadmill variant exhausted cash, could not dry a wet lot and hit `ELEVATOR_REJECTED`/`manage_storage:INSUFFICIENT_FUNDS`, showing that chemistry spend can crowd out the post-harvest cash needed to realize revenue. The lighter 6-spray variant used above avoided this and is the fair comparison.
- **Carryover and seedbank debits are bounded and small** (≤15% and ≤20% quality), so even a badly managed weed program cannot lose a field outright; profit differences are dominated by input spend.

## Exact fixes

1. Land WF-01 (per-mode resistance state feeding efficacy and the spray gate) and WF-05 (charge weed-ladder economics) before re-running this three-way probe; only then does "treadmill punished through efficacy loss" become testable.
2. Add a seed-1 regression asserting `profit(rotation) > profit(treadmill)` *and* a falling `fieldPestQuality` with same-mode streak, once calibration allows a profitability floor.
3. Do not invent profitability constants here: per `lat.md/agent-readiness.md#Final remediation pass`, fixed-cost/yield calibration and a profitability floor require external economic data. Re-run this probe after that calibration.

## Status

WF-03 STILL OPEN (High), WF-01 NEW (High), WF-05 NEW (Medium).
