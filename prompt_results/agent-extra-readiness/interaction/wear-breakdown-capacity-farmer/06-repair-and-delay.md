# 06 — Repair and delay

## Scope

Do `repairQuoteCents` / `repairPartsDelayDays` charge and withhold the slot for
the modelled downtime?

## Contract (docs)

- `lat.md/machinery-labor.md#Machinery wear`: `repairQuoteCents`,
  `repairPartsDelayDays` and `repairDowntimeDays` fold into one
  `machineRepairQuote` record; `partsCents + labourCents` is exactly the
  repairs-account debit `repair_machine` posts.
- `lat.md/machinery-labor.md#Shop, parts and preventive maintenance`:
  `openRepairJob` gates on parts/bay hours, and `completeRepairJob` calls the
  same `repairMachine` routine.

## Source trace

- `src/farmbench/engine/machinery.ts#repairQuoteCents` (L1090),
  `#repairPartsDelayDays` (L1045), `#repairDowntimeDays` (L1059),
  `#machineRepairQuote` (L1191), `#repairMachine` (L453).
- Live callers: `src/farmbench/tools/registry/machinery-repair.ts`
  `repair_machine` (order 46, L52) calls `machineRepairQuote` and
  `postOnceKeyedLedgerEntry`; `src/farmbench/engine/shop.ts#openRepairJob`
  (L308) calls `repairQuoteCents`/`repairDowntimeDays`;
  `src/farmbench/engine/shop.ts#completeRepairJob` calls `repairMachine`.
- `repair_machine` sets `outOfService: true`, `readyTick:
  readyTickAfterDays(clock.ticks, downtimeDays)`, and stores
  `repairResumeWorkOrderIds`. `capacityResourcesForState` excludes
  `outOfService`, so downtime binds the slot.

## Runtime evidence (seed 1)

`probes/probe-04-repair-delay.seed1.ts` (inject `condition=35` so a repair is
needed without simulating days; all readings through tools):

Pure authorities:

| Input | Result |
|---|---|
| `repairPartsDelayDays(true, false)` | 0 |
| `repairPartsDelayDays(false, false)` | 2 |
| `repairPartsDelayDays(false, true)` | 5 |
| `repairDowntimeDays(gain20, inStock, offPeak, dealer)` | 2 |
| `repairDowntimeDays(gain20, notInStock, offPeak, dealer)` | 4 |
| `repairDowntimeDays(gain20, notInStock, offPeak, yard)` | 3 |
| `repairDowntimeDays(gain20, notInStock, peak, dealer)` | 7 |
| `repairQuoteCents(500000, 20, standard / express)` | 100000 / 150000 |

Live repair (`repair_machine`, dealer, gain 20):

- quote: `days: 2`, `conditionGainApplied: 20`, `totalCents: 54409`
  (`labourCents: 54409`, `partsCents: 0`), `conditionAfter: 55`
- ledger posting: `Equipment repair row_crop_tractor_150 (dealer)` —
  debit `repairs` 54,409 / credit `cash` 54,409
- cash delta −54,409; `outOfService: true`, `readyTick: 8` (2 days),
  `repairTimeDays: 2`, `partsStatus: 'in_stock'`
- capacity: `machines` 9 while down → **10** after `readyTick` elapsed, with
  notice `REPAIR_COMPLETED`
- repeated `repair_machine` while pending → `REPAIR_ALREADY_PENDING`
  (no second charge: cash unchanged at 9,945,591)

## What works

- The quote charged equals the ledger debit (`parts + labour`), cash actually
  moves, and the machine is marked out of service with a `readyTick` tied to the
  modelled downtime.
- Parts delay is real: 0 / 2 / 5 days depending on stock and peak season.
- The slot is withheld while `outOfService` and returns on the `readyTick`.
- Re-clicking repair cannot double-charge (`REPAIR_ALREADY_PENDING`).
- Yard repair needs stocked `spare-parts` and a qualified hand (`INSUFFICIENT_SKILL`
  / `OPERATOR_EXHAUSTED` gates in the handler).

## Gaps

- `repair_machine` returns two very different price numbers in the same payload:
  `publishedQuoteCents: 1381818` (full-condition basis) and
  `chargedQuoteCents: 54409` (resale basis) — a ~25× gap. The tool does explain
  the basis in `quoteNote`, but an agent that reads the wrong field will
  misplan cash. (F7.)
- Breakdown repairs (04) are **not** charged at all; the delay binds but the
  finance does not. That is the inverse of the manual repair path. (F2.)
- `manage_shop` `open` charges a quote on open (`shop.ts#pay`) and
  `complete` applies `repairMachine` with no further charge; it does not share
  the `repair_machine` once-key, so the two repair entry points use different
  idempotency. Not probed for double-charge; flagged as a consistency note only.

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1)
- Outcome: repair pricing, delay and slot withholding all work
