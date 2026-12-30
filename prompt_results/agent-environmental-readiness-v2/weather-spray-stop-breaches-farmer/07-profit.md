# 07 — Profit / full-season consequence

**Question:** over a fixed-seed 365-day season, does obeying spray stops pay and breaching
punish, or are stops advisory only?

## What the fixed-seed 1 evidence shows

Seed-1 per-event outcome (`probes/probe-profit.seed1.out`), identical field F-001 state on
day 111, herbicide-broadleaf 1 L/ac (pass chemical bill 4,000 c):

| Case | Stop notices | Violations after Night sweep | Direct cash | Full inspection exposure | Neighbour standing |
|---|---|---|---|---|---|
| Breach cutoff (`windKphMax:10`) | 1 `SPRAY_STOP_BREACH` | `spray_drift`, `spray_stop_breach` | −3,000 c | +13,500 c (7,500 drift + 6,000 stop breach) | −5 |
| Compliant (`windKphMax:100`) | 0 | none | 0 c | 0 c | −5 (drift complaint only) |

- `spray_stop_breach` is a priced compliance kind: `INSPECTION_FINE_CENTS['spray_stop_breach'] = 6000`
  (`src/farmbench/engine/compliance.ts:870,892`), inspected at the default 10 % nightly draw
  and escalating 25 % per prior same-kind violation
  (`src/farmbench/engine/finance/compliance-night.ts:14-70`).
- A breach at settlement is also a `spray_drift` violation (fine 7,500 c), so the total
  inspection exposure of a single worked-through cutoff is 13,500 c — more than three times
  the spray chemistry bill — before reputation effects.
- Obeying the cutoff is not free either: the same cutoff (`windKphMax:10`) on seed 1 leaves
  days 111–115 breached (wind 11.9/15.8/15.1/11.5/12.6 kph) and the first safe day is 116,
  a **5-day delay**. On a crop whose stage/PHI window is closing that delay can cost yield;
  the model makes the trade-off real rather than one-sided.

## What is broken or missing for an AI agent

- The stop rule is only **mid-job enforced** under strict ticket policy. On the default
  (advisory) path, the agent sees no pause and only learns of the penalty after completion
  (stage 2/3), so "obeying stops" is not enforced by the environment — it is a voluntary
  choice that costs 3,000 c + violation exposure. For a profit-maximizing agent that
  discounts future inspection odds heavily, breaching is weakly dominated at best.
- There is no season-level readout tying `SPRAY_STOP_BREACH`/inspection fines to the stop
  event. The agent must correlate `get_notices`, `get_nmp_status` and `get_finance`.
- Because the stop breach fine is flat (3,000 c) and the inspection probability is only
  10 %/night with an unbounded horizon, the expected cost of a single breach is roughly
  3,000 c + ~0.1 × 13,500 c (~4,350 c) if the season ends soon; a repeat offender scales to
  0.25×/0.5× escalation. That may still be cheaper than losing a spray window on a
  high-value crop, so the design intentionally leaves a real trade-off.

## Why no full 365-day dispatcher year was reported

A `runScriptedFarmYears('1', 1)` dispatcher year was attempted but exceeded the probe time
budget (the scripted path is ~minutes per year even in `direct` mode). The conclusion above
is derived from the deterministic per-event settlement, which is the only path a stop
breach takes; the season-level result follows from the same event repeated and the
published fine table.

## Fix

- Make the stop-rule pause unconditional so the environment enforces the stop rather than
  leaving it advisory (see stage 2).
- Publish a per-year "stop compliance" summary (breaches, fines, standing deltas, revenue
  from rescued passes) in `get_nmp_status`/observation so the trade-off is readable.
- Consider making the rebook penalty acre-scaled (stage 3) so it tracks the value of the
  pass it protects.

## Evidence

- `probes/probe-profit.seed1.out`, `probes/probe-breach-pricing.seed1.out`,
  `probes/probe-stop-rules.seed1.out` (`runtime-probed`).
- `source-verified`: `compliance.ts:870-895`, `finance/compliance-night.ts:14-70`,
  `crop-operations.ts:1289-1335`.
