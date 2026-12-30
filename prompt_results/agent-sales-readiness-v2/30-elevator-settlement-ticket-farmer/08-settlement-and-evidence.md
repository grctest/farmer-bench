# 08 — Settlement and evidence

**Stage question:** does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Evidence class

- Source: `source-verified`
- Runtime: `runtime-probed` (`run/probe-elevator-loop.ts`,
  `run/probe-season.ts`, `probe-elevator.ts`, `--seed 1`)

## What lands when a settleable lot exists

`run/probe-elevator-loop.ts` settles a graded, hauled corn lot at seed 1 on day
1. The mechanics are real:

- **Cash** — `settle_elevator` posts 438,912 c for a 1,000 bu US No. 2 lot at
  16 % moisture (ticket net 438,912; cash delta 438,912; reconciliation true).
- **Inventory** — the lot is consumed; the next-day state has no lot left.
- **NAV** — `computeNav` moves from 22,637,700 → 22,576,612 c (−61,088): cash
  in 438,912 vs 500,000 c book value out. The settlement transfers book value
  to cash; it does not mint value.
- **Buyer standing** — `state.reputation.counterparties.elevator` moves 50 → 52
  with `lastReason: "sale settled"`. Paying receipts increments the counterparty
  score (and therefore the next quote's multiplier).
- **Persisted ticket** — `state.elevator.settlements` gains a row keyed by
  `SETTLE-<lot>-<year>-<day>-<lot>` with `netCents`, `lines`, `grossCents`,
  `deductionsCents`, `appliedGrade` and `harvestGrade`.
- **Haul → settle** — `schedule_delivery` (OK) → `haul_load` (OK; WO-001
  auto-activated) → two phases of ticks → `L-WO-001-ELEV` received at the
  elevator → `settle_elevator` (OK) posts 342,231 c, equal to its 4-line ticket.
- **Value lost to defects is real** — the inspection probe shows the same lot
  losing 17,066 c when a seeded defect is revealed, and the bin-mixing probe
  shows 69,000 c lost when a 10-point moisture spread downgrades the grade.

`probe-elevator.ts` `DAY_LOOP` also shows the effect survives the next day:
after a day-1 settle, `state.elevator.settlements.length == 1`,
`reputation.counterparties.elevator == 52`, and day-2 cash is still the
post-settlement balance.

## The 365-day season: reachability

`run/probe-season.ts` starts at day 110 (corn planting window), plants corn on
`F-001` from a seeded seed-corn lot, ticks every phase to day 365, attempts
harvest, then attempts `schedule_delivery` → `haul_load` → `settle_elevator`
once a corn lot with a harvest report appears. The result is below.

## Season output

`run/probe-season.output.txt` (seed 1, day 110 → day 365, 1,020 phase
ticks, no crash):

```json
{
  "crashed": null,
  "events": [
    "plant:OK@110",
    "growth@120:stage=emergence,gdd=118/1425",
    "growth@160:stage=vegetative,gdd=660/1425",
    "growth@200:stage=grain_fill,gdd=1117/1425",
    "harvest:QUEUED@239",
    "harvest-activate:OK@239",
    "final-obs-sales-keys:assetSales,elevator,gradeDiscountLadder,programHints,saleableLots"
  ],
  "hauls": [],
  "settlements": [],
  "finalDay": 365,
  "cashCents": 1758323,
  "navTotal": 5044951,
  "cornLotsRemaining": [],
  "elevatorSettlements": [],
  "buyerStandingAfter": {"score": 50, "defaults": 0, "violations": 0,
                         "lastReason": "no history"},
  "haulWorkOrders": [],
  "harvestWorkOrders": [{"id": "WO-002", "status": "queued", "progressPct": 0}]
}
```

**Findings from the 365-day run**

- The corn stand grows through emergence, vegetative and grain-fill and is
  harvested-eligible at day 239. `harvest_field` returns `QUEUED` and
  `activate_work_order` returns `OK` at day 239 (WO-002).
- By day 365 the harvest work order is still `queued` with `progressPct: 0`;
  no corn lot with a `harvestReport` ever exists, so `hauls` and `settlements`
  are empty and `buyerStandingAfter` stays at 50 ("no history").
- Cash is unchanged by the elevator mechanic (1,758,323 c), NAV total is
  5,044,951 c, and there are no elevator settlements.

**So the ticket-to-cash value is not reachable from a fresh seed-1 season.**
This is the same season-level blocker recorded in
`prompt_results/agent-sales-readiness-v2/29-spot-sale-anti-mint-farmer/08-settlement-and-evidence.md`
and `27-buyer-reputation-farmer/08-settlement-and-evidence.md` (harvest WO
never completes). The settlement mechanism itself is proven once a lot exists
(the section above), so the missing piece is the harvest work-order completion,
not the ticket.

## Verdict

**The settlement mechanism is real, reconciled and visible in cash, NAV and
buyer standing — not cosmetic.** The season-level reachability question is
answered in the section above: a fresh seed-1 season cannot reach a settlement
because the harvest work order does not produce a corn lot within 365 days
(F-02).

## What is broken

### F-02 — harvest never yields a lot in the season (High)

- **Where:** `harvest_field` queues a `harvest_crop` work order; the probe
  activates it at day 239 and the state never produces a corn lot with a
  `harvestReport` by day 365.
- **Evidence:** `run/probe-season.output.txt` (events, work-order status).
- **Effect:** the agent can play a full year but never has a grain lot to haul
  or settle; the elevator ticket loop is unreachable from a fresh start.
- **Fix:** fix `harvest_crop` work-order completion so the field operation
  applies harvest completion (`applyFieldOperationCompletion`) and emits the
  harvest lot, then re-run this probe; the tabulated settlement path above is
  already proven once a lot exists.

## Notes

- Receivables are not used by `settle_elevator`: payment posts directly to
  `cash` (`sellSpotLot(..., 'cash')`, `logistics.ts:2052`). Value lands in
  cash, NAV and buyer standing, not A/R.
- A fixed-seed replay is deterministic (the inspection draw is keyed on
  seed/day/lot id at `elevator.ts:775`).

