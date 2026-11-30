# Consequence audit — grain trucks and hauling (grain_truck_25t, grain_truck_second)

Source-only consequence audit. No runtime probe, no tests, no lint/typecheck, no lat check, no providers.

## Scope

Grain truck + trailer `grain_truck_25t` (haul/unload_grain/transport_machine; 25 short tons; 0.35 L/km; 300 L tank) and second grain truck `grain_truck_second` (same capability; independent serviceable slot; 7-day lead time). Covers payload/GVW/spring-axle limits, booking/CDL, delivery delay, contamination provenance `L-<order.id>-ELEV`, receipt idempotency, and year-boundary persistence.

## Run identity

- Seeds: 1, 2, 3 (standard ruleset; 730-day horizon for carryover rows; realism_v1 for zoned/grid-specific drift and buffers where applicable)
- Opening: standard opening scenario; observability full; livestock detail herd; perturbation baseline; difficulty standard; stance pragmatist
- Runtime probe: NOT re-probed (no authorized fixed-seed public-dispatcher probe; no call hashes to record)
- Evidence classes used: source-verified, committed-artifact, historical (no runtime-probed claims in this audit)

## Overall verdict: Partially functional

- Technical support: Partially functional — load gate, payload/axle, booking/CDL, fuel/wear, provenance receipt and repair paths are source-verified with live callers; truck/trailer fire and crash/spill-contained cleanup seams are helper-only or absent and recorded as gaps.
- Economic result: Partially functional — handling fees, fuel/repair, penalties and NAV settlement post through integer ledger paths; crash/spill liability pricing is partial.

## Gate verdicts

| Gate | Verdict | File |
|---|---|---|
| Gate 01 | triggerable-and-reachable | [Partially functional](gate-01-triggerable-and-reachable.md) |
| Gate 02 | immediate-and-stateful | [Partially functional](gate-02-immediate-and-stateful.md) |
| Gate 03 | progressive-and-bounded | [Partially functional](gate-03-progressive-and-bounded.md) |
| Gate 04 | propagating | [Partially functional](gate-04-propagating.md) |
| Gate 05 | persistent | [Partially functional](gate-05-persistent.md) |
| Gate 06 | observable-and-actionable | [Partially functional](gate-06-observable-and-actionable.md) |
| Gate 07 | recoverable-at-real-cost | [Partially functional](gate-07-recoverable-at-real-cost.md) |
| Gate 08 | valued-and-refused-correctly | [Partially functional](gate-08-valued-and-refused-correctly.md) |
| Gate 09 | settled-and-durable | [Partially functional](gate-09-settled-and-durable.md) |
| Gate 10 | repeatable-and-economical | [Partially functional](gate-10-repeatable-and-economical.md) |

## Links

- [Causal-chain matrix](causal-chain-matrix.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Caveats

- Source-only: a source-derived gap establishes a defect or impossibility but no runtime success is claimed.
- A helper, constant, warning or schema without a live caller is recorded as MISSING, never as implemented behavior.
- Dynamic purchased-unit instance ids come from persisted state; catalog ids above are the opening-asset anchors.
