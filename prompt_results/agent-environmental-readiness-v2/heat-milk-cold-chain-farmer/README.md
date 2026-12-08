# Heat-milk-cold-chain farmer — agentic readiness audit

Narrow lens: ambient heat warming bulk tanks and forcing milk dumps, cutting
saleable milk and quality over a full 365-day season.

Static audit of `src/` and `lat.md/` (no live model provider, no shell execution).

## Stages

1. [Orientation](01-orientation.md) — ambient heat, herd milk status, tank temp, cooling capacity.
2. [Tank warming](02-tank-warming.md) — `dairyTankTick`, ambient wiring, rise across the day.
3. [Dump decisions](03-dump-decisions.md) — `tankDumpNotice`, forced dumps, saleable-milk removal.
4. [Quality](04-quality.md) — grade, SCC and how dumped/warmed milk is scored.
5. [Mitigation](05-mitigation.md) — service_cooler / cool_tank and whether they mutate tank state.
6. [Settlement](06-settlement.md) — milk sales, revenue, realized cost of dumps.
7. [Profit](07-profit.md) — is the cold chain rewarded/punished over a fixed-seed year?

## Summary

- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Verdict

Partial -> Partial (unchanged). Ambient heat reaches the tank (`runWx.tMaxC`), passive conduction and the
graded dump share are real, and cooler service and emergency cool-down mutate tank
state. But the cooler-failure event cannot be ended by any agent action, partial
dumps do not remove held milk, and the tank-temperature authority is split across
the tick, the notice path and the status readout.

## Enhancement pass

Re-verified against current source: 5 confirmed, 2 corrected (F-M1 and F-M3 are
partially fixed), 1 invalidated (F-L1: `milkSpoilageShare` now has a live sale
caller), 1 new (NEW-01: per-herd dump settlement disagrees with the head-weighted
sale gate). The verdict is unchanged because the two High findings still
reproduce.
