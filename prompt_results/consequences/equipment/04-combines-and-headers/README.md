# Consequence audit — combines and headers (combine_class7, combine_class9, grain_header_20ft, corn_header_8row)

Source-only consequence audit. No runtime probe, no tests, no lint/typecheck, no lat check, no providers.

## Scope

Used class 7 combine `combine_class7` (harvest/unload/transport; 4 ac/h; 32 L/h; 350 bu tank), class 9 combine `combine_class9` (7 ac/h; 45 L/h; 420 bu tank; T2 qualification), grain header `grain_header_20ft` (soybean/winter_wheat/oats/barley/canola) and corn header `corn_header_8row` (corn/corn_early/sorghum/sunflower). Covers header mismatch, rotor/cracked-grain loss, rock ingestion, tank/unload capacity, wet grain, cleaning/contamination, paid repair and buyer refusal.

## Run identity

- Seeds: 1, 2, 3 (standard ruleset; 730-day horizon for carryover rows; realism_v1 for zoned/grid-specific drift and buffers where applicable)
- Opening: standard opening scenario; observability full; livestock detail herd; perturbation baseline; difficulty standard; stance pragmatist
- Runtime probe: NOT re-probed (no authorized fixed-seed public-dispatcher probe; no call hashes to record)
- Evidence classes used: source-verified, committed-artifact, historical (no runtime-probed claims in this audit)

## Overall verdict: Partially functional

- Technical support: Partially functional — header compatibility, rotor/cracked loss, rock ingestion, tank gating, moisture coupling and repair paths are source-verified with live callers; machine/grain fire and grain-path cleanout seams are helper-only or absent and recorded as gaps.
- Economic result: Partially functional — loss/dockage, repair/parts/downtime, drying/storage and sale/collateral settlement post through integer ledger paths; fire-loss pricing is not wired.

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
| Gate 09 | settled-and-durable | [Fully functional](gate-09-settled-and-durable.md) |
| Gate 10 | repeatable-and-economical | [Partially functional](gate-10-repeatable-and-economical.md) |

## Links

- [Causal-chain matrix](causal-chain-matrix.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Caveats

- Source-only: a source-derived gap establishes a defect or impossibility but no runtime success is claimed.
- A helper, constant, warning or schema without a live caller is recorded as MISSING, never as implemented behavior.
- Dynamic purchased-unit instance ids come from persisted state; catalog ids above are the opening-asset anchors.
