# Gate 9 — Settled and durable

## Scope

Feed/milk removal, repair, dump, receivables, liabilities and NAV must post once
and survive snapshots, replay and year rollover.

## Ledger postings and once-keys

Evidence class: **source-verified**.

| Event | Posting | Accounts | Once-key / guard | NAV effect |
|---|---|---|---|---|
| Buy machine | cash − cost | `equipment` debit / `cash` credit (see `buy_machine` posting) | order prefix + issued-machine marker; replay returns idempotent result | NAV unchanged (cash → equipment) |
| Mix TMR | fuel cost + wear cost | `fuel`/`repairs` debit, `cash` credit | each mix is a separate action; no duplicate guard by design | cash −, machine resale − |
| Feed (handoff) | feed reserve consumed at Night | `feed` debit / `inventory` credit | Night transaction; not once-keyed (one per tick per herd) | inventory −, feed expense − |
| Collect milk | inventory recognized at catalog value | `inventory` debit / `livestock_sales` credit | collect is a distinct action (sale later settles) | NAV-neutral at collect; later sale realizes margin |
| Sell milk | revenue = base × stage × ceiling × (1−dump) × (1−spoil) | `cash`/`receivables` debit; `inventory` credit; gain/loss to `livestock_sales`/`losses` | sale action; `remaining` consumption guard | realized margin vs book |
| Full tank dump (Night) | `dumpedMilkLossCents` | `losses` debit / `livestock_sales` credit | one per Night evaluation | loss ≤ market value |
| Refused milk at sale | `MILK_OUTLET_DISPOSAL_COST_CENTS = 2,500c` (disposal) or zero payout | `losses` debit / cash credit if disposal | `milkOutletBlock` returns `disposalCostCents` | cash −2,500c, no revenue |
| Routine service | `machineMaintenanceCostCents` | `repairs` debit / `cash` credit | scheduled flag cleared once by `runScheduledMaintenance` | NAV uplift from lift-capped resale |
| Repair machine | quote | `repairs` debit / `cash` credit | `REPAIR_ALREADY_PENDING`; repair keys | net NAV = uplift − cost |
| Shop job open | quote | `repairs` debit / `cash` credit (via `pay`) | one open job; part decremented | parts inventory − |
| CIP clean | 600×points | `repairs` debit / `cash` credit | `dairy-cip:herd:kind:year:day:phase` + care task claim | cash −, health continues |
| Product spill clean | 600×points | `losses` debit / `cash` credit | `dairy-product-spill-cleanup:${sourceId}` | cash −; lot quarantine released |
| Machine spill contain/clean | 2,800c + 3,600c + 15c/L | `losses` debit / `cash` credit | `spill-contain:…`, `spill-cleanup:…` | cash − |
| Fire loss | condition write-down converted to loss | `losses` debit / `cash` credit | `machine-fire-loss:${fireEventId}` | NAV − |
| Fire cleanup | 4,500c | `losses` debit / `cash` credit | `machine-fire-cleanup:${fireEventId}` | cash − |
| Mastitis treatment | vet fee | `veterinary` debit / `cash` credit | once per `year:day:phase` | cash − |
| Sell machine | proceeds net of 3% + 15,000c | `cash` debit; `equipment` credit; `other_income`/`losses` | `sell_machine` removes the machine in the same state write; replay returns `UNKNOWN_MACHINE` | proceeds − book value |
| Auction sale | same via `auctionSettlement` | same | list/settle/relist; failed-sale fee posted once | same |

All postings go through `ledger.ts#postLedgerEntry` (balanced double-entry), and
`finance.cashCents` is refreshed from `accountBalanceCents(ledger,'cash')`.

## Duplicate-completion / replay

- `runScheduledMaintenance` runs at Night; `maintenanceScheduled` is cleared in
  the same state write, so a replay from persisted state does not re-charge.
- `settleMachineSpills` checks the contain/cleanup once-keys and converges the
  stamp without re-posting; `cleanMachineSpill` is a stamp, not a charge.
- `settleMachineFireCleanupsAtNight` skips when the once-key exists.
- `collect` and `sell_product` are explicit actions, not scheduler hooks; a
  reflection retry is a new action with its own state, not a duplicate hook.
- `treat_mastitis` checks `ledger === state.ledger` after `postLedgerEntry`
  (once-key) and returns `PRECONDITION_FAILED`.
- `dumpedMilkLossCents` posts once per Night tick because the post sits in the
  Night branch of `advanceHerdForTick` (the ledger is threaded, not replayed).

## Durable-state assertions (source-derived)

- `ledger.postings` is append-only; NAV recomputed each scoring tick from
  `resaleValueCents` + inventory + cash/receivables.
- Total `finance.cashCents` equals ledger cash balance.
- Invariants assert cash/ledger consistency after every tick (`tick.ts`
  `assertSummaryInvariants`, `assertStateInvariants`).
- Year rollover leaves ledger, postings, machine state, herd state, inventory
  and incidents untouched.

## Gaps

1. **Cooler service / cool-down double-charge on retry** — no once-key
   (F-05).
2. **Free fuel on first mix** — `mix_tmr` persists `fuelTankL` from a 100 L
   virtual default without a corresponding inventory/cash debit (F-06); this
   mints up to 100 L of diesel value.
3. `manage_dairy clean_spill` charges and reduces incident severity, while the
   product-spill quarantine is cleared by a separate once-keyed posting at
   machine-spill cleanup; both postings are real, but the agent-facing notice
   implies `clean_spill` alone clears the lot (F-14).

## Status

- Evidence class: **source-verified**; no runtime probe.
- Outcome: **Partially functional** — almost all settlement is balanced and
  once-keyed; two cooling actions are non-idempotent and first-mix fuel mints
  value.
