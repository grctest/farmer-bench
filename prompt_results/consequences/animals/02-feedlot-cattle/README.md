# Consequence audit — feedlot cattle — consequence audit (source-only, fresh analysis)

Scope: Catalog id `feedlot` (audit alias `beef_feedlot`; 0-60 head; pen housing; 10 kg feed / 40 L water per head/day; 4-6 mo cycle; products `graded-carcass`, `manure`). CFO anchors `facility_beef_confinement_barn` / `facility_beef_open_lot`. Opening `LIVESTOCK` seeds only layer `H-001`; a feedlot herd is bought via `buy_livestock`.

Overall verdict: **Partially functional**

Technical-support result: **Partially functional** — ration/water/thermal/pen/manure/BRD/withdrawal/queue chain is triggerable, stateful, observable, payable, and slot-gated; pen-wide SEIR is aggregate-only under herd detail, disposal compounding is opt-in only, and no animal fire consequence exists.

Economic result: **Partially functional** — carcass grade, late-sale discount, slot-ledger refusal, and residue/safety blocks price the load correctly at processing; residual gaps (opt-in disposal, unpriced fire) understate liability, never mint value.

Run identity: seeds `1`, `2`, `3`; ruleset `standard`; observability `full`; livestock detail `herd`; perturbation `baseline`; difficulty `standard`; stance `pragmatist`; horizon 365 days (730 days for carry-over rows). Runtime NOT re-probed: no tests, lint, typecheck, `lat check`, full checks, or providers executed. Evidence is source-verified by grep/read only.

Evidence classes: **source-verified** (symbol found with a live caller via grep/read); **committed-artifact** (checked-in prior report or lat text, not live proof); **historical** (prior-wave claim, superseded unless re-verified); no **runtime-probed** claims in this audit.

## Gate verdicts

| Gate | Name | Verdict |
|---|---|---|
| 1 | Triggerable and reachable | PASS |
| 2 | Immediate and stateful | PASS |
| 3 | Progressive and bounded | PASS |
| 4 | Propagating | PARTIAL |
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
