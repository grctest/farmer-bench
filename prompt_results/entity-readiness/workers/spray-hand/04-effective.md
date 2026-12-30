# Gate: Effective

**Status: Partial (source-verified).**

Settlement mutates persisted field state (REI, plant-back, spray-rate counters, carryover, seedbank,
sprayDamage) and posts chemical cost through `postLedgerEntry`. Drift reaches neighbour standing
through `recordDriftComplaint` → `adjustNeighbourStanding`. Efficacy factors are consumed rather
than labels.

- Open: spray efficacy is skill-blind (SPRAY-06); wind-direction geometry is inconsistent (SPRAY-02);
  REI settlement is hardcoded (SPRAY-07).
- See [stage-09-label-gates.md](stage-09-label-gates.md), [stage-10-drift.md](stage-10-drift.md),
  [stage-08-performance.md](stage-08-performance.md).
