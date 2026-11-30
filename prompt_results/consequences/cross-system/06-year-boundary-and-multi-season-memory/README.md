# Year boundary and multi-season memory — consequence audit

Theme: consequences survive phase, crop-year, and day-365 rollover rather than disappearing when the clock wraps — carried debt, disease, weed seedbank, compaction and soil legacy, perennial block state, receivables/liabilities, and buyer standing persist with no silent reset.

## Overall verdict

**Partially functional** — clock, soil/seedbank/compaction, perennial, rotation/lot, debt, standing, settlement, snapshot, and observation seams are source-verified; herd-replacement episode linkage and advisory-vs-mutation wording are bounded gaps.

- Technical support: **Partially functional** — late-season triggers, legacy stamping, aging/compounding, cross-year propagation, persistence, new-year observation, priced recovery, refusal, settlement, and 730-day repeatability are wired for the documented surfaces; replacement carryover is bounded.
- Economic results: **Partially functional** — payables, overdraft/distress, collections, fines, and NAV post once via ledger/scoring/snapshot and survive replay and terminal payout; ledger-close, end_phase, restart, split, replacement, or relabel erasures fail closed except the bounded replacement seam.

## Run identity

- Seeds 1, 2, 3 (source-only; no runtime probe).
- Ruleset standard; observability full; perturbation baseline; difficulty standard; stance pragmatist; horizon 730 days for every carryover claim (realism_v1 where zone/grid history matters — asserted source-only).
- Runtime probe: **none** — runtime NOT re-probed. No tests, lint, typecheck, lat check, full checks, or providers run.
- Evidence classes: source-verified, committed-artifact, historical. No runtime-probed claims.

## Gate verdicts

| Gate | Verdict | File |
|---|---|---|
| 01 Triggerable and reachable | Partially functional | [gate-01](gate-01-triggerable-and-reachable.md) |
| 02 Immediate and stateful | Partially functional | [gate-02](gate-02-immediate-and-stateful.md) |
| 03 Progressive and bounded | Fully functional | [gate-03](gate-03-progressive-and-bounded.md) |
| 04 Propagating | Partially functional | [gate-04](gate-04-propagating.md) |
| 05 Persistent | Partially functional | [gate-05](gate-05-persistent.md) |
| 06 Observable and actionable | Partially functional | [gate-06](gate-06-observable-and-actionable.md) |
| 07 Recoverable at real cost | Partially functional | [gate-07](gate-07-recoverable-at-real-cost.md) |
| 08 Valued and refused correctly | Partially functional | [gate-08](gate-08-valued-and-refused-correctly.md) |
| 09 Settled and durable | Fully functional | [gate-09](gate-09-settled-and-durable.md) |
| 10 Repeatable and economical | Partially functional | [gate-10](gate-10-repeatable-and-economical.md) |

## Links

- [causal-chain-matrix.md](causal-chain-matrix.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Coverage caveats

- Source-only; dispatcher success paths are not claimed.
- projectWeedSeedbank is advisory by design and writes nothing; it is not a persisted consequence.
- Herd-replacement episode linkage is bounded (F-06-01); all other listed stamps survive tick, phase, and day-365 rollover.
