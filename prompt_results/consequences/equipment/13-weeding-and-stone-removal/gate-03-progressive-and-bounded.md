# Gate 3 - Progressive and bounded

Seedbank/escape, stone bruise risk, compaction, wear and debt worsen under
explicit clamps and integer settlement.

## Bounded curves (source-verified)

- `stoneLoad` is clamped 0..3; `stoneBruiseDockagePct` = 0.04/load; damage
  probability 0.1/load capped 0.3; root sensitivity 1.5x.
- `weedSeedbank` is bounded in field invariants to 0..1; `mechanicalSeedbankAfter`
  reduces it per pass; `advanceWeedSeedbank` returns seeds with a crop-dependent
  base; resistance factor clamped 0..1 with efficacy share.
- Timing injury capped so `sprayDamage` <= 0.5.
- Compaction bounded 0..1, `compactionUplift` capped 0.25, yield factor floored
  0.75.
- Machine wear <= 5 points/pass; breakdown hazard capped.
- Treatment costs are bounded per species.

## Verdict

Progressive and bounded.
