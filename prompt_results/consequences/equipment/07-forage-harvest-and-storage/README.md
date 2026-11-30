# Consequence audit — forage harvest and storage

Source-only consequence audit of Baler `baler_hay_equipment` (bale straw/forage), cutter `forage_cutter` (harvest/mow/rake/terminate, alfalfa + cover_mix), `roller` (roll), `mulcher` (mulch); rain damage, high-moisture heating/combustion, bale rot, feed refusal, cover-termination failure, shared-capacity loss, custom-hire window.

Overall verdict: **Partially functional**.

Technical result: Partially functional — cut windows, rain grade, heating/combustion, rot, feed blocks, storage caps, wear/repair, fouling refusal, combustion spread, co-storage contagion and hire-window gates are source-verified; hydraulic-spill spread depth is thinner than grain paths (Low).

Economic result: Partially functional — testing fees, fuel/labor/repair, supplement feed, hire fees and distressed forage value settle once through persisted truth.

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
