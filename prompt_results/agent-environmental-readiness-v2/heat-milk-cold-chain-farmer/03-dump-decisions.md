# Stage 3 - Dump decisions

Lens: when milk must be dumped, does the decision actually remove saleable
milk, and is the loss booked once?

## What works (source-verified)

- `src/farmbench/engine/dairy-operations.ts#tankDumpShare` is a graded 0..1
  share from the 4 C safe maximum to the 9 C full dump (lines 635-648).
- `#tankDumpNotice` (lines 693-712) is now live in both places: the Night herd
  tick emits `WARM_TANK`/`COOLER_FAILURE` notices
  (`livestock-tick.ts` lines 608-625) and the observation alert layer
  re-derives them from the same event authority
  (`observe-alerts.ts` lines 1854-1880). The former dead WARM_TANK branch is
  resolved.
- New production is scaled by the graded share
  (`src/farmbench/engine/livestock-tick-helpers.ts#productUnitsPerHead`,
  lines 534, 550).
- A full dump (`dumpShare >= 1`) at Night zeroes the herd's milk and posts a
  `Dumped bulk milk loss` entry (`livestock-tick.ts` lines 627-654, 1811).

## Gaps for an agent

- **Below 9 C nothing is dumped, despite the notice.** At a 0.4 share the
  notice says "milk partly dumped" (`dairy-operations.ts` lines 708-710) but
  held `productUnits` are untouched and no loss is posted; only new
  production is cut. Held milk can be cooled and sold in full later. The only
  real dump is the 9 C step.
- **The night-emergency tool is a second, fabricated loss authority.** See
  finding H1: `resolve_night_emergency kind=cooler_failure` books a flat one
  unit per dairy herd regardless of held milk, zeroes every dairy herd's milk,
  ignores `herdId`, has no once-key and can duplicate its notice id.
- **Warm milk attempted through `collect` is destroyed without a loss
  posting or notice.** `src/farmbench/tools/livestock/registry-livestock.ts`
  lines 1690-1737 decrement the bucket and return `COOLER_FAILURE`, while the
  Night path books a loss for the same event.
- **Sale is all-or-nothing, not graded.** See stage 4: any tank above 4 C is
  refused by `milkAndBlock` before the graded sale multiplier can apply.
- The dump notice carries no cents lost (`dairy-operations.ts` lines 693-712)
  even though `#dumpedMilkLossCents` computes the value (lines 1356-1383).

## Fix

Make the graded dump the single loss authority: reduce held units by the
graded share, book exactly that value once, and have the notice report the
same cents. Delete the flat one-unit default in `resolveNightEmergency` and
scope any emergency effect to the named herd behind an once-key.

## Verdict

**Partially functional**: the 9 C full dump works; the graded share is a
production haircut, not a dump, and the emergency tool double-books.
