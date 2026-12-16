# Stage 3 - Dump decisions

## What works (source-verified)

- `tankDumpShare(tankTempC)` is a graded 0..1 share from the safe (4 C) to the
  full-dump (9 C) temperature, so warming milk is progressively lost rather
  than all-or-nothing. A blocked lot, SCC rejection or full dump zeroes payable
  milk in `milkOutletBlock`.
- `tankDumpNotice` emits `WARM_TANK`/`COOLER_FAILURE` at Night when milk is
  held and the tank is warm or the cooler has failed.
- A full dump (`dumpShare >= 1`) posts a `losses` debit for the dumped milk at
  Night (`livestock-tick.ts` lines 627-655), and the dump share scales the
  collected units.

## Gaps for an agent

- **Multiple loss legs for one dump.** The same failure is charged through
  (a) the dump share scaling product units, (b) the full-dump ledger loss, and
  (c) the night-emergency `productLostUnits` in
  `src/farmbench/engine/labour-management.ts#resolveNightEmergency`, which
  defaults to one unit for a cooler failure regardless of how much milk is
  held. The legs are not reconciled, so the loss can be counted more than once
  (High - the prompt's caveat, verified in source).
- The dump notice does not state the cents lost, only the temperature and a
  qualitative message (Low).

## Fix

Make the tank dump the single loss authority: let the graded dump reduce units
once and book one ledger entry for the exact value removed; have the night
emergency report the same loss (or none) rather than a second unit default.
