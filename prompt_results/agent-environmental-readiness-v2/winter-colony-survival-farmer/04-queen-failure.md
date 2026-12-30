# Stage 4 — Queen failure

## Scope

Queenless population loss and requeening recovery; does `manage_bees requeen` actually recover a failed queen?

## Design intent

- `lat.md/livestock.md#Apiary` — `annual_queen_failure_probability`, `queenless_population_loss_per_week` and `requeening_recovery_days` live in the apiary catalog and are supposed to drive both loss and recovery.
- `lat.md/community-welfare.md` — husbandry and standing effects; queen failure is a husbandry loss in the apiary system.

## Source trace (source-verified)

- `src/farmbench/catalog/data/apiary/apiary.json#colony`:
  `annual_queen_failure_probability: 0.175`, `queenless_population_loss_per_week: 0.075`, `requeening_recovery_days: 25`, `queen_population_recovery_rate_per_day: 0.02`.
- `src/farmbench/engine/bees.ts#createApiarySystem`:
  - checkpoint days `[30, 120, 240]` in the morning;
  - per-checkpoint failure probability `1 - (1 - 0.175) ** (1/3) ≈ 0.0626`;
  - a `queenright` colony that rolls below it becomes `queenless`;
  - a `queenless` colony takes `1 - (1 - 0.075) ** (1/28)` population mortality per tick;
  - a `recovering` colony returns to `queenright` once `completedClock.ticks >= requeenUntilTick`;
  - `queenPopulationRecoveryCap` pulls population back toward `starting_population` at `2%/day` while queenright or recovering.
- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesRequeue`:
  - requires an active `queenless` colony (rejects otherwise with `VALIDATION_ERROR`);
  - consumes one `requeening` product lot (catalog unit `colony`, 4500c base);
  - sets `queenStatus: 'recovering'`, `requeenUntilTick = now + 25 * 4`, `queenPopulationRecoveryCap = starting_population`, and posts a veterinary/inventory ledger entry.
- `src/farmbench/engine/bees.ts#apiaryAlerts` emits `queenless: requeen (manage_bees action:requeen)`.

## Runtime probe (fixed seed `1`)

Thirty colonies ticked through day 250 on the real apiary system:

```text
queenless at checkpoints:
  day  30: []
  day 120: ["B-005", "B-006"]
  day 240: ["B-005", "B-006", "B-013", "B-022", "B-026"]

requeen on first queenless colony:
  code OK, status "recovering", recoveryDays 25,
  population before 2801

after 26 days:
  queenStatus "queenright", population 4418
```

The failure checkpoints fire, queenless mortality drains population, and `manage_bees requeen` genuinely returns the colony to production.

## What works

- All three catalog fields are live and calibrated.
- Failure is deterministic per seeded colony/checkpoint.
- Requeening consumes inventory, is priced through the ledger, enters a real recovery state, and pops back to `queenright` at the documented 25 days.
- The recovery cap restores population after the queen is re-established.

## What is broken or missing

1. **Next queen checkpoint is not exposed in orientation (Medium).**
   `queenCheckpointDays` is a private literal inside `createApiarySystem`. Neither `get_apiary_quality` nor `ApiaryObservation` tells the agent which day the next roll occurs or the per-checkpoint probability, so an agent cannot pre-buy a `requeening` lot or time an inspection before the day 240 (late-summer) roll.
   *Fix:* export a shared `APIARY_QUEEN_CHECKPOINT_DAYS` constant and add `nextQueenCheckDay` + `queenFailureProbability` to `ApiaryObservation` and the `get_apiary_quality` projection (feeding the same constant into `createApiarySystem`).

2. **No requeening stock lead-time hint (Low).**
   The queenless alert points at `manage_bees action:requeen`, which requires a `requeening` inventory lot. `order_input` has a next-morning delivery lead time. The alert does not mention the required inventory or that one must be ordered in advance. A colony that goes queenless at day 240 can be requeened next morning, so this is a heads-up issue rather than a dead end.
   *Fix:* add `requires: 'requeening lot (order_input product=requeening)'` to the queenless alert in `apiaryAlerts`.

3. **Split daughters start queenless and also need a purchased queen (Low).**
   `manageBeesSplit` pushes the daughter with `queenStatus: 'queenless'`. The daughter will immediately suffer queenless mortality until the agent buys a queen. `splitBlockers` does not warn that a daughter queen is not included. This is a model choice, but it is a hidden cost for spring build.
   *Fix:* either give the daughter a queen cell/recovering state, or include `requeening lot required after split` in the split result/hint.

## Stage verdict

**Live and working.** Queen failure occurs on seeded checkpoints, queenless loss is applied, and `manage_bees requeen` recovers a failed queen in 25 days. The main gap is observability of the checkpoint schedule.

## Evidence

- `source-verified`: `apiary.json#colony`; `bees.ts#createApiarySystem` queen checkpoint/recovery block; `registry-livestock-bees-actions.ts#manageBeesRequeue`; `apiaryAlerts`.
- `runtime-probed`: seed `1`; 30-colony checkpoint probe and 25-day requeening recovery probe.
- `unit-test`: `tests/unit/engine/bees.test.ts` covers queen recovery paths (see `tests/unit/engine/apiary-hive-management.test.ts` for requeening coverage).
