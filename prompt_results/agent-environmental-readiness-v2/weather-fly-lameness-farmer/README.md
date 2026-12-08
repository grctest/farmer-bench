# Weather-fly-lameness farmer — agentic readiness audit

Narrow lens: hot months driving fly-strike and wet months driving footbath and
lameness pressure, with shearing giving heat and fly relief, over a full 365-day
season.

Static audit of `src/` and `lat.md/` (no live model provider, no shell execution).

## Stages

1. [Orientation](01-orientation.md) — hot/wet forecast, health, fly/lameness pressure, footbath/shear status.
2. [Fly pressure](02-fly-pressure.md) — `programmePenalties`, hot months, fly-strike.
3. [Lameness pressure](03-lameness-pressure.md) — wet months, footbath upkeep, `checkBarnHygiene`.
4. [Shearing](04-shearing.md) — `shearReliefActive`, `SHEAR_HEAT_RECOVERY_SHARE`, actual relief.
5. [Hygiene](05-hygiene.md) — barn hygiene, penalty settlement, state mutation.
6. [Condition](06-condition.md) — body-condition drift from fly/lameness.
7. [Profit](07-profit.md) — is husbandry rewarded/punished over a fixed-seed year?

## Summary

- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Verdict

Partial. (original verdict -> enhanced verdict: Partial -> Partial)

Hot and wet weather signals do reach the husbandry logic through the
regime-aware weather resolver, shearing stamps a real care record, and lameness
scores are bounded. But the footbath action silently opts a herd into the full
parasite programme, `SHEAR_HEAT_RECOVERY_SHARE` is dead (while the live species
table carries the same 0.5 for sheep), and barn hygiene does not feed the
lameness or fly penalties it is advertised to control.

## Enhancement pass

Re-verified against current source (no runtime probe). 7 original findings -> 5 confirmed, 2 corrected, 0 invalidated, 1 new (NEW-01: unmanaged fly-season fallback fabricates programme notices). See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
