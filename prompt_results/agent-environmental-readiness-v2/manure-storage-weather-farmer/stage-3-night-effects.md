# Stage 3 - Night effects

Does the Night pass charge overflow and cure compost with booked turn labour?

## Public surface

- `src/farmbench/engine/finance-system.ts` (Night) ->
  `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight`.
- Tools: `manage_manure action=pile|turn|apply` (`registry/manure-storage.ts`).

## What the design docs promise

`lat.md/environmental-systems.md#Manure storage and valorization`: `advanceManureStorageNight`
fills only available headroom from the herd-pool delta, debits overflow from the same pool, and
cures compost on `manure.compost`; `turnCompost` books turn labour and the Night cure
transition books `COMPOST_CURE_LABOUR_HOURS`; tools are `manage_manure`.

## Source trace

- Night runs only in the `night` phase (`createFinanceSystem`) and is a no-op without facilities.
- Fill: `acceptedKg = min(generation, total headroom)`, split by each facility's headroom
  share (`MANURE_PROVISIONAL_FREEBOARD_PCT` is used only by the alert layer). `clampLossKg =
  generation - acceptedKg` is removed from the herd pool.
- Overflow: when a facility reaches capacity with clamp loss, a mark is set and the kind's
  `overflowFineCents` (pit 12,000 / lagoon 18,000 / stockpile 8,000) is posted to `fines`
  against cash, with a `MANURE_OVERFLOW` notice. The mark clears once the level drops below
  90% of capacity.
- Compost: each uncured windrow draws temperature on `manure.compost`; it becomes cured when
  `turnCount >= 3` and age >= 60 days. At cure, accumulated `labourHours` (turns + 2 cure
  hours) is priced at `COMPOST_LABOUR_CENTS_PER_HOUR` and posted to the `labor` account once
  (`curedOnYearIndex` gate).
- `turnCompost` requires 7 days since the last turn, adds 1.5 labour hours, and the tool gates
  it on owner daily hours (`manureOwnerHourGate`).

## What works

- Overflow is a real cash fine (balanced ledger entry) with a notice, charged once per
  fill episode and cleared when the store empties.
- Compost cures only on the Night pass, with seeded temperature and the turn/age requirements,
  and the cure labour is posted exactly once with a guard.
- Owner hours for pile/turn are charged to wellbeing and gated.
- Fill is headroom-proportional (the earlier even-split issue is resolved).

## What is broken or missing for an AI agent

1. **Turn labour is settled late and only on cure (Medium).** `turnCompost` charges no cash -
   it records labour hours - and the full amount posts only when the windrow cures. A windrow
   that is turned but never cured (or is abandoned) never books the turn cost, and the cost
   lands as a surprise at cure.
2. **The overflow mark hides repeated overflow (Low).** After the first fine the mark persists
   until the level drops below 90%, so a facility that stays full and keeps discarding
   manure each night is fined once. That is the documented design, but the discarded mass
   (clamp loss) has no other consequence or record beyond the mass ledger.
3. **The cure labour has no notice or enabling tool (Low).** The `labor` debit at cure is
   invisible except through the ledger.

## How to fix

- Post each turn's labour cost when the turn happens (or accrue it to an obligation) so the
  cost is not contingent on curing.
- Add a notice (and status line) when clamp loss occurs, with the discarded kilograms.
- Surface cure labour in the windrow row of `status`.
