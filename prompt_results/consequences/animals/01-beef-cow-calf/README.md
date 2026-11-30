# Consequence audit — beef cow and calf — consequence audit (source-only, fresh analysis)

Scope: Catalog id `beef_cow_calf` (products `beef-calf`, `cull-cow`, `manure`; gestation 283 d; 12 kg feed / 50 L water per head/day). Opening `LIVESTOCK` seeds only layer herd `H-001`, so a beef herd is bought via `buy_livestock` and its generated `herd.id` recorded from state.

Overall verdict: **Partially functional**

Technical-support result: **Partially functional** — the starvation/dystocia/colostrum/disease/cull chain is triggerable, stateful, observable, payable, and refusal-gated at every outlet; the herd-detail run lacks a dam-to-calf individual exposure edge, disposal compounding is opt-in only, and no fire/spill consequence exists for animals.

Economic result: **Partially functional** — live sale, cull quote, and processing now consume one discounted `cullQuoteForHerd` truth (flat-price outlet switch retired), so valuation cannot be laundered by outlet choice; residual gaps (opt-in disposal fine, unpriced fire/spill) understate liability, never mint value.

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
