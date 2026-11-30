# Consequence audit — grain storage and drying

Source-only consequence audit of Hopper bin `grain_bin_hopper` (1,000 bu `StructureState`), infrastructure assets `grain_bin` (due day 160) and `silo` (due day 210), plus engine drying procedure (NO machine id; `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR` 500 bu/h); heating/mycotoxin, bin fire, dust explosion, dryer derate, co-storage contagion, entry binding.

Overall verdict: **Partially functional**.

Technical result: Partially functional — wet-holding, heating, spoilage, mixing, prep/bait, failed-bin step, explosion/combustion, entry binding, dryer derate, co-storage contagion, inspection/repair and buyer gates are source-verified with live callers; pest-population depth remains bounded-multiplier only (Medium).

Economic result: Partially functional — shrink/spoilage/dockage/fees/fuel/repair/disposal post once through persisted truth with no free restoration; commercial-dry alternative prices the same truth.

## Run identity

seeds 1/2/3, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365 days (730-day carryover view where noted), realism spot-checks; runtime NOT re-probed (source-only).

Evidence classes: **source-verified** (traced to live source symbols/callers), **committed-artifact** (repo baseline/config), **historical** (prior audits, not current proof). Runtime: **not re-probed** — no dispatcher probe, no tests, lint, typecheck, `lat check`, full checks, or providers.

## Gate summary

| Gate | Verdict |
|---|---|
| 01 Triggerable and reachable | PASS |
| 02 Immediate and stateful | PASS |
| 03 Progressive and bounded | PASS |
| 04 Propagating | PASS |
| 05 Persistent | PASS |
| 06 Observable and actionable | PASS |
| 07 Recoverable at real cost | PASS |
| 08 Valued and refused correctly | PASS |
| 09 Settled and durable | PASS |
| 10 Repeatable and economical | PASS |

## Map

- [Gate 1 — Triggerable and reachable](./gate-01-triggerable-and-reachable.md)
- [Gate 2 — Immediate and stateful](./gate-02-immediate-and-stateful.md)
- [Gate 3 — Progressive and bounded](./gate-03-progressive-and-bounded.md)
- [Gate 4 — Propagating](./gate-04-propagating.md)
- [Gate 5 — Persistent](./gate-05-persistent.md)
- [Gate 6 — Observable and actionable](./gate-06-observable-and-actionable.md)
- [Gate 7 — Recoverable at real cost](./gate-07-recoverable-at-real-cost.md)
- [Gate 8 — Valued and refused correctly](./gate-08-valued-and-refused-correctly.md)
- [Gate 9 — Settled and durable](./gate-09-settled-and-durable.md)
- [Gate 10 — Repeatable and economical](./gate-10-repeatable-and-economical.md)
- [Causal-chain matrix](./causal-chain-matrix.md)
- [Findings and fixes](./findings-and-fixes.md)
- [Verification](./verification.md)

Caveats: source-only; no runtime behavior is claimed. Helper/constant/notice without a live caller is not counted as implemented. Prior `prompt_results/` treated as historical.
