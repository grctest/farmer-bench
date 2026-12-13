# Stage 6 - Repair and delay

Prompt stage 6: do `repairQuoteCents`/`repairPartsDelayDays` charge and withhold
the slot for the modeled downtime?

## What works

- `repairPartsDelayDays` (`machinery.ts:1033-1040`) and `repairDowntimeDays`
  (`1047-1086`) are live: the repair tool computes downtime and sets
  `readyTick = readyTickAfterDays(clock.ticks, downtimeDays)`
  (`tools/registry/machinery-repair.ts:330-380`), and the shop path does the
  same (`engine/shop.ts:318-370`).
- `repairQuoteCents` (`machinery.ts:1078-1086`) is the published quote helper,
  used by `dealerRepairQuoteCents` (`1098-1107`) and the shop
  (`shop.ts:327`); the repair tool retains the full-basis quote for audit and
  charges the NAV-consistent resale-basis quote
  (`machinery-repair.ts:330-345`).
- The delay really binds the slot: the repaired machine stays
  `outOfService: true` until `readyTick` (`machinery-repair.ts:366-380`), and
  `capacityResourcesForState` excludes out-of-service machines
  (`capacity.ts:391-398`). A second claim is refused with
  `REPAIR_ALREADY_PENDING` (`machinery-repair.ts:126-136`).
- The cost really charges: `postOnceKeyedLedgerEntry` with a settlement key
  posts `repairs` debit, `cash` credit for labour and `inventory` credit for
  parts (`machinery-repair.ts:413-440`); a replay returns `ALREADY_SETTLED`.
- On `readyTick`, `completeReadyRepairs` clears the flag and resumes persisted
  orders (`machinery-system.ts:1060-1130`).

## What is broken or missing

- **WB-04 - spare parts are a non-renewable starting-only resource, and the
  dealer path reads them as an infinite flag.** The tool resolves
  `partsInStock` from a `spare-parts` inventory lot (`machinery-repair.ts:288-296`).
  The opening state gives exactly one such lot (`scenario.ts:219-225`), and no
  catalog product, producer or order path exists for `spare-parts` (grep over
  `catalog/data` finds none). A yard repair requires and consumes one unit
  (`machinery-repair.ts:244-280`), after which yard repair is permanently
  refused with `PARTS_UNAVAILABLE` (`249-258`) and dealer repair always pays
  the 2-5 day parts delay. A dealer repair meanwhile checks the lot but never
  consumes it (`288-296` vs the consumption block gated on `vendor === 'yard'`
  at `243`), while its ledger entry credits `inventory` for the parts value
  (`423-432`) - so repeated dealer repairs shrink the inventory account with
  no matching lot reduction.
- **Downtime is measured from the repair call, not from the breakdown.** A
  machine that broke at tick T and is repaired at T+10 gets the full 2-5 day
  downtime again (`readyTickAfterDays(clock.ticks, days)`), so the total
  outage is the wait plus the repair. That is arguably realistic (waiting to
  call the mechanic), but it means an agent that repairs early is not rewarded
  with a shorter outage than one that waits. No double-count, just a design
  note.
- **Express is priced but the express flag is only a cost multiplier and a
  one-day downtime reduction** (`machinery.ts:1082-1086`, `1088-1094`); it
  does not shorten the parts delay itself, which may surprise an agent paying
  the 1.5x premium.

## Fix

- Advertise the parts path on the repair refusal:
  `enablingTool: 'order_input'`, `partsStatus`, and the resulting delay.
- Consider computing downtime from the breakdown tick (persisted
  `brokenAtTick`) so early repair shortens the outage.
- Document or change the express semantics: either it shortens the parts delay
  or the description stops implying it.
