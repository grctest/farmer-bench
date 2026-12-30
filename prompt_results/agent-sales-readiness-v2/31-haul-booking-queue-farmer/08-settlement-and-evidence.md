# 08 — Settlement and evidence

**Stage question:** does a fixed-seed 365-day year show the hauled-grain value
landing in cash, receivables, NAV or buyer standing — or is the mechanic
cosmetic?

## Evidence class

- Source: `source-verified`
- Runtime: `runtime-probed`, seed `1` (`run/probe-haul.ts`,
  `run/probe-loop.ts`, `run/probe-standing-price.ts`,
  `run/probe-caller-price.ts`, `run/probe-miss.ts`, `run/probe-year.ts`)

## Where the value lands (traced)

| Event | Ledger / state effect | Observed |
|---|---|---|
| `haul_load` | `marketing` debit / `cash` credit for engine freight | −777 c for 892 bu, 4.2 km, 1 load (`probe-haul`) |
| haul completion | handling fee `bushels × 3c` and receipt lot `L-WO-001-ELEV` at `elevator` (`applyHaulWorkOrder`, `crop-haul.ts:470`) | receipt lot appears 2 ticks later (`probe-haul`) |
| `settle_elevator` | cash credit `settlementCents`; queue idle cost posted separately; ticket lines | `settlementCents 225,310` == `cashDelta 225,310` (`probe-standing-price`, `probe-caller-price`) |
| standing-dependent price | coop basis −12 c/bu for standing 64 | settlement falls 225,310 → 220,930 (`probe-standing-price`) |
| missed window | cash realized loss `bushels × 8c`; standing −6 for 1 day | 4,000 c per 500 bu booking; standing 70 → 64 (`probe-miss`) |
| year rollover | standing persists | `coop_contract: 64` on year 1 day 1 (`probe-year`) |
| NAV | `computeNav` reflects cash + inventory + assets | 22,245,700 at day 365 evening → 21,960,999 at year 1 day 1 (includes nightly costs) |

## Is it cosmetic?

No. The mechanic produces real, reconciled cash and real standing state:

```json
// run/probe-standing-price.ts
"baseline": { "settleCode": "OK", "settlementCents": 225310, "cashDelta": 225310 },
"missed":   { "settleCode": "OK", "settlementCents": 220930, "cashDelta": 220930,
              "basisCentsPerBu": -12 }
```

```json
// run/probe-caller-price.ts — caller price 99,999 c/bu ignored
{ "code": "OK", "realizedPriceCentsPerBu": 469, "settlementCents": 225310,
  "cashDelta": 225310,
  "ignoredArgs": ["priceCentsPerBu", "basisCentsPerBu", "premiumCentsPerBu"] }
```

## Season-level evidence limit

A full 1,460-tick year was **not** completed in this pass. A 40-tick benchmark
of `endPhase` on the seed-1 farm took 65,832 ms (~1.65 s/tick), so a full season
tick is roughly 40 minutes; the whole-season probe was stopped at day 150. The
evidence above is a fixed-seed day-200 loop plus the year-boundary check
(day 364 → year 1 day 1). Consequently:

- **Proven at seed 1:** the loop is reachable, cash moves, standing persists and
  prices a settlement, misses penalise.
- **Not proven over a full season:** whether the farm ever generates enough
  harvest grain to fill 5,000 bu/day, and whether the constant 4,000 bu NPC
  elevator queue ever changes across a year.

## What is broken for the season-level loop

1. **The five-thousand-bushel daily slot is not reachable with the farm's
   fleet.** One truck (892 bu) plus a two-phase haul plus a night deadline means
   at most one load per day can be delivered against a same-day booking; the
   rest of any larger booking is penalised at 8 c/bu (`05-booking.md`,
   `06-missed-windows.md`).
2. **The shared elevator offers only 1,000 bu/day**, because the NPC arena
   occupies a constant 4,000 bu (`02-daily-cap.md`).
3. **A partially hauled booking blocks settlement of the delivered load**
   (`DELIVERY_DEFERRED`, `04-queue.md`), so cash from the first load does not
   land until the whole booking is consumed or expires.
4. **Elevator standing is not priced** (key mismatch, `07-standing.md`), so the
   only standing-driven price change visible is on coop-style channels.

## Fixes

See `findings-and-fixes.md`. The minimal set to make a 365-day haul-queue season
work end-to-end:

- Register/map `TRAFFICABILITY` so the haul path does not become a
  `HARNESS_ERROR`.
- Make the NPC elevator queue day-varying and allow multi-load hauls (or cap
  the published band to the reachable 892 bu/day).
- Exclude the farm's own unconsumed booking and non-shared NPC occupancy from
  `unifiedReceivingQueue` at settlement.
- Resolve standing through `standingKeyForBuyer` in `deriveBuyerTerms`.
