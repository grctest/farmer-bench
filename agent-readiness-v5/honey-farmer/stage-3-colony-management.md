# Stage 3 — Colony management

## Intent

Every advertised care action must be reachable through the single `manage_bees` tool, mutate real colony state, and feed daily Varroa/queen/winter settlement. Design references: [[livestock#Livestock and apiary#Apiary]], [[scheduler#Work scheduling#Work orders]], [[machinery-labor#Machinery, labor, and stores#Labor]], and [[environmental-systems#Environmental systems#Environmental readiness integration]].

## Readiness matrix

| Dimension | Status | Evidence |
|---|---|---|
| Exposed | Works | Exactly one `manage_bees` registration; all care/upkeep routes are present. Runtime-probed registry count = 1. |
| Reachable | Works | `inspect`, `establish`, `place`, `feed`, `water`, `treat`, `requeen`, `split`, `reposition`, `plan_move`, and `stand_upkeep` all returned domain results in seed-1 probes. |
| Functional mutation | Mostly works | Care actions copy state and update colonies/inventory/ledger. Water now affects health/nectar. Extraction is handled in Stage 5. |
| Discovery | Partial | Action enum and description omissions remain HF-1/HF-19. |
| Prerequisites | Mostly works | Inventory lots, cash, colony state, treatment/withdrawal, population, and max colonies are checked. Split stores and water quantity validation are incomplete. |
| Capacity | Partial | Actions consume dispatcher rounds, but bee care does not consume scheduler crew-hours or create work orders. Move/upkeep/extraction costs are direct. |
| State mutation | Works, with crash edges | Negative water can reduce reserves; same-day moves and post-loss IDs can corrupt invariant-checked state. |
| Night settlement | Works | Water, mites, queen recovery, feed, starvation, storage, contracts, and winter loss run in the apiary system. |
| Economics | Partial | Feed/treatment/requeen/split/move/upkeep costs are real; treatment efficacy reporting and split readiness are inconsistent. |
| 365-day feasibility | Partial | Six managed colonies reached tick 1,460 with one winter loss and no harness faults, but quality and sale defects made the year unprofitable. |

## Action trace

| Action | State effect | Prerequisite / cost | Runtime result |
|---|---|---|---|
| `inspect` | None; returns colony/condition data | Optional `colonyId` | OK |
| `establish` | Appends colony; cash→apiary 25,000¢ | Cash; max 30 | OK |
| `place` | Placement/factor/seam; possible move stress/cost | Site; stand plan if reserved | OK, factor 1.15, stress 3 without briefing |
| `feed` | Syrup lot→colony reserve; inventory→apiary valuation | Positive integer kg from `sugar-syrup` lot | OK, 30 kg transferred |
| `water` | Increases colony `waterL` | Live colony | OK; negative quantity also accepted (HF-31) |
| `treat` | Consumes dose; starts treatment; 56-day withdrawal | Dose lot; no active treatment/withdrawal; harvest/force if honey present | OK, 799¢, 56 days |
| `requeen` | Queenless→recovering; consumes queen; 25-day recovery | Queenless colony + `requeening` lot | OK on split daughter |
| `split` | Halves population/stores/value; creates queenless daughter | Strong parent + `colony-split` lot; max 30 | OK with zero syrup (HF-32) |
| `reposition` | New site/factor; move cost/stress | Live colony; cash; stand plan if reserved | OK; stale plan accepted (HF-30) |
| `plan_move` | Adds plan and seam plan id | Live colony; optional field/contract validation | OK |
| `stand_upkeep` | Charges fee; raises capacities/water check; +1 health | Live colony; cash | OK, 3,700¢ for +30/+30 kg |

Source routing is `src/farmbench/tools/livestock/registry-livestock-bees.ts:28`; action implementations begin at `registry-livestock-bees-actions.ts:50`.

## Feed and water

`manageBeesFeed` (`registry-livestock-bees-actions.ts:235`) consumes an actual `sugar-syrup` inventory lot, transfers its value into `syrupReserveValueCents`, and posts inventory→apiary. It does not debit cash again. The apiary tick later consumes honey first, then syrup, and posts the consumed syrup value as `Bee winter feed` (`bees.ts:1075`).

Prior HF-7 is FIXED. `consumeColonyWater` at `bees.ts:87` draws 1 L per tick, applies a 0.5 health debit and 0.5 nectar factor when empty, and `colonyWaterObservation` publishes stress. Runtime full-year management refilled 300 L reserves; the daily system consumed them.

### HF-31 — negative water is accepted

`manageBeesWater` computes `Math.min(300, current + quantityL)` at `registry-livestock-bees-actions.ts:392` without validating `quantityL`. Runtime `water quantityL:-5` returned OK and reduced the reserve. **Exact fix:** require a finite positive quantity, cap at 300 L, and reject non-finite/negative input with `VALIDATION_ERROR`.

## Varroa treatment

`manageBeesTreat` (`registry-livestock-bees-actions.ts:405`):

- blocks active treatment/withdrawal and inactive colonies;
- blocks honey-bearing colonies unless `force:true`;
- consumes one `mite-treatment` dose;
- starts a treatment record and a `42 + 14 = 56` day withdrawal;
- posts chemical/inventory cost;
- on forced treatment, condemns standing honey, sets residue violation, and docks buyer standing.

The calibrated cost is 800¢/hive and the reported midpoint efficacy is 88% (`calibrated-livestock.ts:283`). Runtime cost was 799¢ because the handler caps cost at the lot's per-dose value.

### HF-33 — reported efficacy is not the applied curve

The handler reports `calibratedEfficacyPct:88`, but `createApiarySystem` applies catalog `mite_immediate_efficacy:0.83` and `mite_cumulative_efficacy:0.92` at `bees.ts:1050` and `:1057`. The calibrated 80–95% band midpoint is 87.5%, rounded to 88 for display. **Exact fix:** either use the calibrated midpoint in the actual immediate/cumulative settlement or report the two catalog efficacies separately; add a timeline test from treatment start through day 56.

## Requeen and split

`manageBeesRequeue` (`registry-livestock-bees-actions.ts:672`) requires a queenless colony and consumes a `requeening` lot. Recovery lasts 25 catalog days; population grows toward `starting_population` at 2%/day after recovery (`bees.ts:1025`).

`manageBeesSplit` (`registry-livestock-bees-actions.ts:805`) halves population, honey, syrup, deficit, and value, marks the daughter queenless, and consumes a `colony-split` lot. Runtime split with zero syrup returned OK and created B-002 at 10,000 population.

### HF-32 — split ignores the published stores gate

`deriveSplitReady` requires at least 5 kg syrup (`bees.ts:211`), and observations use it to advertise split readiness. The mutation handler checks only queen status, population, treatment/withdrawal, inventory, and max colonies. It never calls `deriveSplitReady` or checks `SPLIT_MIN_SYRUP_KG`. **Exact fix:** enforce the same readiness predicate in `manageBeesSplit`, or change the observation to reflect the handler's actual weaker rule.

## Moves and upkeep

`hiveMoveStress` (`bees.ts:411`) charges 3 health for an unplanned move and 1 for a planned night move executed in daylight. `plan_move` defaults to night timing, but the mutating `place`/`reposition` must be called in an interactive phase; Night mutations are rejected. The tool description does not explain that a zero-stress night move must be executed in Evening.

`stand_upkeep` (`registry-apiary-upkeep.ts:312`) charges 2,500¢ plus 20¢ per extra extraction/storage kg, writes capacities, sets `waterCheckPassed:true`, and adds 1 health. It is reachable through `manage_bees`.

The same-day notice crash is HF-25 in Stage 2. The stale stand-plan authorization is HF-30 in Stage 2.

## Queen, mortality, and winter settlement

`updateColony` (`bees.ts:277`) applies mortality, nectar, mite growth, and health feedback each tick. Queen failure is rolled on days 1, 120, and 240; queenless colonies lose population weekly. Winter consumes the calibrated 60 lb/hive reserve, accumulates deficit, applies starvation health/population loss, and settles the calibrated 25–35% loss band at day-365 Night (`bees.ts:1199`; `calibrated-livestock.ts:361`).

Runtime full-year: six established colonies, five survivors, no harness faults. This confirms the winter path is live, but not that its economics are favorable.

## Capacity and labor

Bee care actions do not create work orders or consume crew-hour capacity; they are direct state mutations bounded by phase round limits. This is consistent with the existing livestock-chore model noted in [[scheduler#Work scheduling#Work orders]], but it means hiring workers does not increase bee-care throughput. Extraction labor, move labor, and upkeep are direct cash costs; see Stages 5 and 6.

## Verdict

Colony management is **reachable and materially functional**. Water, Varroa, queen recovery, feeding, and winter loss now settle. Remaining defects are input validation, split-readiness mismatch, treatment-efficacy reporting, and the move/ID crash edges.
