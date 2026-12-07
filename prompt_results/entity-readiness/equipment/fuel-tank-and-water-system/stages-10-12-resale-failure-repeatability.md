# Stages 10–12: resale/NAV, failure modes, profit and repeatability

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
365 days. Runtime not re-probed.

## Evidence matrix

| Field | Stage 10 resale/NAV | Stage 11 failure modes | Stage 12 repeatability |
|---|---|---|---|
| Public tool/action | `sell_structure` | all refusal codes | tick/year boundary |
| Registration & availability | `structures.ts:137` | handlers above | `runTick` |
| Handler | `sell_structure` invoke `:143` | specific codes | `assertStateInvariants` |
| Engine mutation | removes row, posts ledger | non-destructive returns | durable structures/lots |
| Scheduler/Night | NAV each tick | recovery paths | year boundary |
| Persisted state | `resaleValueCents` | unchanged on refusal | `scheduled`, lots, condition |
| Observation/alert | sale payload | codes + enabling tool | `buildObservation` |
| Ledger/NAV | cash/structures/other_income | no posting on refusal | `postLedgerEntry` once |
| Exact symbol | `structureSaleGrossCents` `structures.ts:122` | `TANK_CAPACITY`, `INSUFFICIENT_FUNDS` | `assertStateInvariants` `state/invariants.ts` |
| Evidence class | source-verified | source-verified | source-verified / arithmetic |

## Stage 10 — Resale, auction and NAV

- `sell_structure` prices from `structureResaleValueAtCondition`
  (`structures.ts:122-129`), which is `resaleValueAtCondition` on the
  persisted row (`machinery.ts:508-513`), not a caller label. Caller price and
  transport args are ignored and reported (`structures.ts:191-195`).
- Settlement applies the auction commission and flat transport
  (`structures.ts:196-200`).
- The sale removes the structure row (so it can no longer supply fuel/water)
  and posts cash/structures/other_income once (`:207-229`).
- NAV includes a `structures` bucket (`scoring.ts:798-846`), so both utilities
  are scored as assets; a damaged utility is worth less because its
  `resaleValueCents` fell with condition.
- Occupancy and lien gates refuse a sale while the structure is bound or
  encumbered (`structures.ts:164-190`).

## Stage 11 — Failure modes and recovery

| Failure | Code / evidence | Recovery |
|---|---|---|
| Yard over capacity | `TANK_CAPACITY` (`machinery-logistics.ts:1272`) | order fewer litres |
| No cash | `INSUFFICIENT_FUNDS` (`:1292`) | sell/finance |
| Delivery outside horizon | `LIMIT_REACHED` (`:1031`, `:1260`) | order earlier |
| Machine at 5 L reserve | `FUEL_RESERVE_LOW` notice (`machinery-system.ts:2292`) | refuel |
| Water system failed | supply 0 + message (`water-operations.ts:275`; `livestock-tick.ts:438`) | repair (see FTW-01) |
| Repair without construct | `PRECONDITION_FAILED` (`machinery-repair.ts:459`) | run construct first |
| Double delivery | lot-id guard (`machinery-system.ts:1103`) | none needed |
| Double sale | row removed on first sale (`structures.ts:154`) | none needed |

All refusal paths return the input state unchanged, so levels, cash and
inventory are preserved.

## Stage 12 — Profit, invariants and repeatability

Source-derived reconciliation is possible but not a profitability proof:
diesel cost = litres × (quote + 15) minus the 2%/5% tier; burn is
hours × rate; delivery is prepaid then inventory; sale is condition × basis
minus commission/transport. `assertStateInvariants` runs on post-invoke state
from the dispatcher (per the resolved COMMON note), and the scheduled delivery
survives the tick until its due morning.

What cannot be established without a run: whether a 365-day season leaves the
utilities profitable, whether freeze and storm losses dominate, and whether a
second year is repeatable. Reported as **not verifiable**, not as a pass.

## Stage verdicts

| Stage | Verdict | Reason |
|---|---|---|
| 10 Resale/NAV | Fully functional | condition truth, single settlement, NAV bucket |
| 11 Failure modes | Partially functional | codes are specific and non-destructive; the water recovery path is misdirected (FTW-01) |
| 12 Profit/repeatability | Not verifiable | source arithmetic only; no seed run |
