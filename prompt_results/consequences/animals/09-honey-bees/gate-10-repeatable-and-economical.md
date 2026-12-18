# Gate 10 - Repeatable and economical

Prompt `09-honey-bees` | Evidence: **source-verified** | Runtime: **not probed**

A second season/colony cycle must reach a terminal state without harness faults; guard paths
must fail safely; support cost must be separate from economic viability.

## Trace tuple

- **Tool/action and schema**: the full `manage_bees` surface plus `sell_product`,
  `clear_honey_residue`, `get_apiary_quality`.
- **Registration and availability predicate**: as in Gate 1; after all colonies are gone
  `apiary`/`bees` domains deactivate, but `manage_bees` stays admitted so a colony can be
  re-established.
- **Handler**: the apiary handlers.
- **Engine mutation**: the `apiary` tick.
- **Scheduler/Night caller**: apiary slot; winter loss at day 365 night.
- **Persisted state**: all of Gate 1; high-water across cycles.
- **Observation/alert**: Gate 6.
- **Recovery action**: Gate 7.
- **Buyer/disposal gate**: Gate 8.
- **Ledger/NAV settlement**: Gate 9.
- **Exact source symbols**: `apiary-gates.ts#allocateColonyId`;
  `bees.ts#createApiarySystem`; `calibrated-livestock.ts#CALIBRATED_APIARY`,
  `#winterLossFraction`, `#calibratedWinterRationKg`; `apiary-quality.ts#harvestCapacity`.
- **Evidence class**: source-verified; no season was executed.

## Second-cycle behaviour

- After winter loss the surviving colonies keep their ids, state and the high-water mark;
  `allocateColonyId` returns the next id, so a lost `B-<n>` is never reused. A second season
  can re-establish up to the 30-colony cap and the `winterLossAppliedYearIndex` marker is
  per-year, so the next winter settles again.
- `max_colonies` is enforced only at establish/split; the invariant does not cap the array,
  but no writer can exceed it.
- No path was found that makes the apiary itself terminal (bankruptcy is farm-wide through
  cash/NAV). A second cycle reaches the same terminal-state machinery as any enterprise.
- **Harness-fault risk**: `clean_storage` followed by any tick produces a state canonical
  hashing rejects, which classifies as `HARNESS_ERROR` at the dispatcher
  (`tool-codes.ts#classifyToolError`). That is a repeatability failure (BE-11).

## Guard paths (fail safely)

| Call | Guard | Result |
|---|---|---|
| `manage_bees` with unknown `colonyId` | findIndex miss in each handler | `UNKNOWN_ID`, state unchanged |
| `feed`/`treat`/`requeen`/`split` with a missing or wrong lot | lot/product/unit checks | `INSUFFICIENT_INVENTORY`, state unchanged |
| `treat` with honey on the hive and no `force` | `LABEL_VIOLATION` | state unchanged |
| `treat` during treatment/withdrawal | validation | `VALIDATION_ERROR` |
| `requeen` on a queenright colony | queen-status check | `VALIDATION_ERROR` |
| `split` below the gate | `splitGate` blockers | `VALIDATION_ERROR` with blockers |
| `split`/`sell_hive`/`dispose_colony` while reserved | `isColonyReservedForPollination` | `CONTRACT_REVIEW_REQUIRED`/validation, state unchanged |
| `sell_hive` dead/withdrawal/distressed | `NO_LIVE_COLONY`/`HONEY_WITHDRAWAL_ACTIVE`/`COLONY_DISTRESSED` | state unchanged |
| `establish` at the cap / short cash | `CAPACITY_EXCEEDED` / `INSUFFICIENT_FUNDS` | state unchanged |
| `harvest` outside Evening / already used today / in withdrawal | phase/once/day/label guards | rejected, state unchanged |
| `accept_contract` started window / duplicate year / no hives / short cash | `POLLINATION_WINDOW_ELAPSED` / `DUPLICATE_YEAR` / `NO_LIVING_COLONIES` / `INSUFFICIENT_FUNDS` | state unchanged |
| `clear_honey_residue` without evidence | disposal or persisted passing sample | `VALIDATION_ERROR`, state unchanged |
| Chore with an unavailable worker | `beeChoreWorkerAvailable` | `WORKER_UNAVAILABLE` with `rest_worker` hint |
| Dry run | `DRY_RUN_DOMAINS` includes `apiary`; `withDryRun` clones state | preview only |

## Support cost versus economic viability

Published support costs per colony: establish 25,000; syrup 120/kg (a 27.2 kg winter ration is
3,264 if fully fed); mite treatment 800/dose; requeening 4,500; split 6,000; water 2/L;
stand upkeep 2,500+; clean storage 1,200; harvest labour from state wages; modest chore
overtime 900 beyond eight chores/phase.

Published revenue capacity: honey at 500 c/lb with grade haircuts and a 100-lb-per-sale cap
at the opening watch band; pollination contract offers at the calibrated midpoint
7,750 c/hive; hive resale up to `valueCents` times the buyer multiplier.

The engine's calibrated apiary supports 55-75 lb surplus honey per hive per year at
500 c/lb local, a 60 lb winter reserve and a 25-35% winter loss
(`calibrated-livestock.ts#CALIBRATED_APIARY`). Support cost is therefore small relative to
calibrated honey/pollination revenue **if the honey can be sold** - which today it cannot
(BE-12) - and the pollination income has no modelled counterparty (BE-15). Economic
viability is therefore not established by this audit, and the 365-day runtime result is not
verified.

Result: **PARTIAL - not verified at runtime.** Guard paths fail safely and a second cycle is
structurally supported, but the `clean_storage` harness fault and the blocked honey outlet
keep repeatability and economic viability from passing.
