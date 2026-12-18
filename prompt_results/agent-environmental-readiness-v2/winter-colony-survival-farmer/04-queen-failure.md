# Stage 4 - Queen failure

Checkpoint draws, queenless decline and requeening recovery.

Evidence: **source-verified** unless labelled. No runtime probe was run.

## What works

- Queen failure is drawn only for a `queenright` colony, at day 30, 120 and 240
  in the morning phase, with per-checkpoint probability
  `1 - (1 - annual)^(1/3)` from `annual_queen_failure_probability` = 0.175
  (bees.ts:1154-1176; apiary.json:24), so the annual probability is honoured
  across three checkpoints.
- A queenless colony loses population every tick at the catalog
  `queenless_population_loss_per_week` = 7.5% (bees.ts:1177-1178, 1321-1324),
  and carries `+0.15` on the winter-loss fraction (calibrated-livestock.ts:598).
- `manage_bees action=requeen` requires a queenless colony and a `requeening`
  inventory lot, sets `queenStatus: recovering`, `requeenUntilTick` and a
  population-recovery cap at the starting population, posts the cost, and
  returns the recovery days and end tick
  (registry-livestock-bees-actions.ts:842-975). Population then recovers at
  `queen_population_recovery_rate_per_day` = 2%/day while below the cap
  (bees.ts:1399-1413), and the tick flips to `queenright` at the end tick
  (bees.ts:1146-1153). The invariant requires `recovering` to pair with
  `requeenUntilTick` (lat.md/invariants.md:31).
- Requeening queens are purchasable: product `requeening` (bee_supply, unit
  `colony`, 4,500 cents) can be ordered through `order_input`
  (bee_supply.json:35-49, inputs.ts:155-187) and delivered to inventory.

## Gaps for an agent

- **The next checkpoint day is not exposed** in any readout - **M2 (prior),
  Low**.
- **Recovery silently suppresses nectar flow for 25 days**: nectar requires
  `queenright`, and `recovering` is not `queenright` (bees.ts:1294-1304). The
  requeen result does not disclose it - **N6, Medium**.
- The annual failure probability, 7.5%/week loss and 25-day recovery are
  catalog estimates with `provenance.confidence: low` (apiary.json:32); none is
  cross-checked against `CALIBRATED_APIARY` (which only carries the queen
  replacement price). Not separately filed.

## Verdict

**Reachable and functional.** Requeening really ends queenlessness, restores a
queen state and regrows population, and a queenless hive really declines and
carries extra winter risk. The missing checkpoint readout and the undisclosed
nectar blackout are the gaps.
