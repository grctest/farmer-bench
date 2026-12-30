# 07 — Mitigation payoff

Under `--seed 1`, compare a stony uncaught-rock year with a clean year; cash must differ.

**Verdict: PASS — cash and NAV differ materially, and `stone_pick` recovers part of the loss.
But the rock-trap mitigation is unreachable, so the only stone mitigation an agent can buy is a
pick pass (or a contractor combine).**

## Seed-1 comparison (zoned default, same crop, same seed, same harvest day)

| Arm | field stone load | lot qty (cwt / zone) | lot value / zone | rock repairs | NAV after sale |
|---|---|---|---|---|---|
| CLEAN | 0 | 5,238 | 4,803,246c | 0 | 29,700,771c |
| PICKED | 2 → 1 via `stone_pick` | 4,924 | 4,500,536c | 25,000c | — (mid-order pause) |
| STONY | 2 | 4,609 | 4,226,453c | 50,000c (2 × 25,000) | 28,466,077c |

- Stony vs clean NAV difference: **−1,234,694c**. Stony vs clean first-lot cash delta:
  4,215,887c vs 4,791,238c (a **575,351c lower** settlement) plus 50,000c of extra repairs.
- `stone_pick` (real work order, `start_work_order` + `activate_work_order`, completed) dropped
  `stoneLoad` 2 → 1 and raised the harvested quantity from 4,609 to 4,924 cwt per zone
  (+6.8%, +315 cwt), with the dockage halving from 12% to 6%. At the 917 cwt quote that is
  ≈ +288,855c of lot value per zone, before the pick pass's own cost.

Whole-field counterfactual (same seed, field converted to a single whole-field stand):

| Arm | qty (cwt) | value | quote | repairs | NAV |
|---|---|---|---|---|---|
| CLEAN_WHOLEFIELD | 10,800 | 10,108,800c | 936 | 0 | 30,060,608c |
| STONY_WHOLEFIELD | 9,504 | 7,831,296c | 824 | 25,000c | 27,744,168c |

The whole-field stony arm loses 22.6% of value (quantity ×0.88 and price ×0.88) vs 12% on the
zoned path, which is the calibration inconsistency described in stage 02.

## Trap mitigation

- `rockIngestionOutcome({ trapEngaged: true, rockPresent: true })` would zero both the 25,000c
  damage and the 2-day downtime (`harvest.ts:542-553`), but **no public tool writes
  `machine.rockTrap.engaged`** and no opening machine has a `rockTrap`; `configure_machine` has
  no trap parameter; `rockTrapEngaged` is not in `input-schema-fallbacks.json`. An agent cannot
  buy the mitigation the mechanic is named after.
- The only reachable "trap" exemption is the contractor-combine short-circuit
  (`order.machineId === 'CONTRACTOR'`), which avoids the bill by hiring the contractor rather
  than by engaging a trap.

## What this means for the agent

- A stone-aware farmer can detect stone, pay for a pick pass, and see better tonnage and a
  smaller dockage at harvest. That part of the payoff is live.
- The "no-trap rock strike" branch costs money and raw tonnage but does **not** cost the
  advertised two days of downtime (stage 05), so the payoff of avoiding rock is understated.
- The trap itself is not on the tool surface, so a strategy of "engage the trap before harvest"
  cannot be executed.

## Fixes

- The stage-05 downtime fix makes the no-trap branch fully real (machine out for 2 days).
- Expose the trap (stage 04 fix) so the mitigation the namespace publishes is actually buyable.
- Align the whole-field double-dock (stage 02 fix) so the clean-vs-stony difference is the
  documented single 4%/load × crop-sensitivity dock.
