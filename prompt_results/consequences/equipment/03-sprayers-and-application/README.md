# Consequence audit — sprayers and application (sprayer_self_propelled, sprayer_pull_60ft)

Source-only consequence audit. No runtime probe, no tests, no lint/typecheck, no lat check, no providers.

## Scope

Self-propelled sprayer `sprayer_self_propelled` (spray, transport_machine; 36.6 m; 14 ac/h; 12 L/h; 400 L tank) and pull-type sprayer `sprayer_pull_60ft` (spray; tractor mount; 75 hp; 18.3 m; 7 ac/h). Covers sprayer calibration/overapply, label legality and REI/PHI, drift to neighbors/pollinators/water, hygiene register and residue per machine/field, rinsate disposal, and freeze/winterization.

## Run identity

- Seeds: 1, 2, 3 (standard ruleset; 730-day horizon for carryover rows; realism_v1 for zoned/grid-specific drift and buffers where applicable)
- Opening: standard opening scenario; observability full; livestock detail herd; perturbation baseline; difficulty standard; stance pragmatist
- Runtime probe: NOT re-probed (no authorized fixed-seed public-dispatcher probe; no call hashes to record)
- Evidence classes used: source-verified, committed-artifact, historical (no runtime-probed claims in this audit)

## Overall verdict: Partially functional

- Technical support: Partially functional — label, hygiene, calibration, drift/REI, repair and ledger paths are source-verified with live callers; machine/chemical fire and boom-spill containment seams are helper-only or absent and recorded as gaps.
- Economic result: Partially functional — overapply/fuel, cleanup/disposal fees, repair/downtime, fines and NAV settlement post through integer ledger paths; fire-loss and off-field spill-liability pricing are not fully wired.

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
