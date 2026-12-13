# Beekeeper-coordination-bloom-spray farmer - re-audit of current source

Fresh source-only audit for the lens: spraying blooming crops beside hives
poisons colonies and docks standing, and coordination should change the
outcome. No app run, dispatcher probe or live provider was used.

## Overall verdict

**PARTIAL** - drift poisoning, standing fallout and the coordination suppression
are live, but the spray legality gate uses a coarse "any apiary exists" proxy
and coordination does not change spray timing or legality. No blocking dead
end was found.

- Technical: `SPRAY.DRIFT.DAMAGE` works (drift rolls damage colonies,
  `beekeeperFallout` docks the beekeeper neighbour through a complaint);
  `COORDINATION.SUPPRESSION` works (an active pollinator notice skips drift
  health loss and the fee dock); `SPRAY.BLOOM.GATE` is partial (it blocks on
  crop stage plus apiary presence, not adjacency or real foraging);
  `BEE.HAZARD.YIELD` is a flat crop-only 0.88.
- Economic: **not demonstrated**. No fixed-seed 365-day run was executed
  ("runtime not re-probed").

## Findings by severity

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 3 |
| Low | 2 |

See [findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md).

## Index

- [01-orientation.md](01-orientation.md) - stage 1: spray windows, adjacency, standing reads.
- [02-application-legality.md](02-application-legality.md) - stage 2: `pollinatorAllowed`.
- [03-drift-off-target.md](03-drift-off-target.md) - stage 3: `driftOffTarget`.
- [04-colony-poisoning.md](04-colony-poisoning.md) - stage 4: spray-adjacent exposure.
- [05-coordination.md](05-coordination.md) - stage 5: `notifyPollinators`.
- [06-standing-and-yield.md](06-standing-and-yield.md) - stage 6: fallout, bee hazard, nearest neighbour.
- [07-profit.md](07-profit.md) - stage 7: does coordinating pay?
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
