# Stage 7 - Profit

Does a fixed-seed 365-day year reward heater and reserve planning and punish
frozen water, or is it cosmetic?

Evidence is source-only: no season was run for this audit (RULES.md forbids
running the app), so this is a mechanics argument, not a measured P&L.

## What reaches the P&L

- Freeze cuts `waterAvailability` in `waterAvailabilityForHerd`
  (`livestock-tick-helpers.ts:206-216`), which feeds sufficiency, condition
  drift (up to -0.35 for water shortfall, `livestock-reserves.ts:164-167`),
  production and `dailyMortality` (`livestock-reserves.ts:196+`).
- A heater is a one-time 3,500-cent debit (`water-operations.ts:514-547`)
  and suppresses freeze in the tick only when it is the herd's own flag or in
  `heatedTroughs` (`livestock-tick.ts:816`) - which the heater purchase does
  set.

## What is cosmetic

1. **The 600-cent ice-breaking round.** It posts a ledger debit and a notice
   (`water-operations.ts:571-601`) but is not consumed by the tick, so it buys
   no water, no production and no survival. It is a pure cost unless the day is
   already clear.
2. **Paddock heaters.** 2,500 cents (`housing.ts:993-1015`) satisfies the
   rotation gate but not the tick, so the herd still freezes at night.
3. **Permanent heat.** `heated` never expires (`livestock-tick.ts:320-323`,
   `registry-livestock.ts:2321-2332`), so after one thaw the herd is
   freeze-immune for the rest of the run with no operating cost - the planning
   problem collapses after the first cheap purchase.
4. **Reserve planning is under-informed.** The observation's reserve projection
   is pinned at 10 C (`observe-alerts.ts:2642-2646`), so an agent planning
   reserves from it cannot see the freeze that actually kills.

## Verdict

Freeze is consequential (it does move mortality and production through the
tick), but the actions sold to counter it are only partly consequential:
heating works permanently and cheaply, while the ice-breaking round and
paddock heat do not reach settlement. The loop is therefore live but
uncalibrated rather than a working optimization: an agent is rewarded for one
early heater purchase and not for ongoing freeze management.

## Fixes

- Route the round and paddock heat through the tick (stages 4-5).
- Add a recurring heater operating cost and expire `heated`, so heater payback
  depends on weather and herd value (stage 4).
- Show the real freeze fraction in the observation's reserve report (stage 1).
- If ice-breaking is kept, make it a day-scoped thaw with a visible effect.
