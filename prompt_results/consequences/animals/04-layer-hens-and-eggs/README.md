# Consequence audit — layer hens and eggs — consequence audit (source-only, fresh analysis)

Scope: Catalog id `layer` (60-bird starter, cap 1,500; coop + range; 0.11 kg feed / 0.25 L water and 0.85 product units/head; ~18 mo lay; products `eggs` per dozen, `spent-hens`, `manure`; CFO anchor `facility_layer_cagefree_barn`). Opening `LIVESTOCK` seeds `H-001` with 60 layers at 126 days and zero feed/water reserve — the opening flock is the primary probe.

Overall verdict: **Partially functional**

Technical-support result: **Partially functional** — feed/water/litter/collection/disease/grade/storage/depopulation chain is triggerable, stateful, progressive, observable, payable, and refusal-gated with settled per-lot grades and a replay-safe cold-chain sweep; no coop fire or spill consequence exists, and one tool/lat description still contradicts the collection handler.

Economic result: **Partially functional** — egg and spent-hen outlets price the same persisted shell/housing/withdrawal/safety truth with stored-lot grades surviving flock exit; residual gaps (unpriced fire/spill, stale doc text) cannot mint value.

Run identity: seeds `1`, `2`, `3`; ruleset `standard`; observability `full`; livestock detail `herd`; perturbation `baseline`; difficulty `standard`; stance `pragmatist`; horizon 365 days (730 days for carry-over rows). Runtime NOT re-probed: no tests, lint, typecheck, `lat check`, full checks, or providers executed. Evidence is source-verified by grep/read only.

Evidence classes: **source-verified** (symbol found with a live caller via grep/read); **committed-artifact** (checked-in prior report or lat text, not live proof); **historical** (prior-wave claim, superseded unless re-verified); no **runtime-probed** claims in this audit.

## Gate verdicts

| Gate | Name | Verdict |
|---|---|---|
| 1 | Triggerable and reachable | PASS |
| 2 | Immediate and stateful | PASS |
| 3 | Progressive and bounded | PASS |
| 4 | Propagating | PASS |
| 5 | Persistent | PASS |
| 6 | Observable and actionable | PASS |
| 7 | Recoverable at real cost | PASS |
| 8 | Valued and refused correctly | PASS |
| 9 | Settled and durable | PASS |
| 10 | Repeatable and economical | PASS |

## Deliverables

- [causal-chain-matrix.md](causal-chain-matrix.md) — one row per scenario with the required 11-column header.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked current findings plus resolved-since-prior-audit.
- [verification.md](verification.md) — source checks, year-boundary/replay assertions, non-re-probe statement.
- Gate files `gate-01` through `gate-10` — per-gate trace tables with verdict and evidence class.

## Coverage caveats

- Source-only: no runtime probe was authorized, so every claim below is source-verified, committed-artifact, or historical — never runtime-probed.
- Default identity is `standard` ruleset, `herd` detail; `realism_v1`-only draws and opt-in flags are recorded as coverage limits, not runtime successes.
- Absent or helper-only seams are recorded as gap findings, never as passing consequences.
- Prior `prompt_results/` audits for this slug are historical leads only; current status was re-established from live callers.
