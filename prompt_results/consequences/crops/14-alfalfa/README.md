# Consequence audit — alfalfa

Perennial forage `alfalfa`: Aug 10–Sep 10 seeding, 1,000 GDD/cut at 5/30 C, cuts months 5/6/8/9, `forage_cutter`, 14–16% bale band with 22% severe gate, multi-year stand decline to a 0.65 floor.

Overall verdict: **Partially functional**

Technical-support result: Functional: establishment, age decay, forage quality, rotation legacy, wet-bale refusal, mycotoxin callers and graze preconditions all verified at live callers; only the generic-combine priced-consequence seam is open (F-AL-01, Low).

Economic result: Functional: catalog 15,000¢/t spot basis is the authority; aged/rain-damaged/wet lots earn less or refuse at every outlet with no mint path.

Run identity: seeds 1/2/3, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon (730-day for rotation/year-boundary, `realism_v1` for zone/frost seams). Runtime NOT re-probed: no dispatcher probe, no tests, no lint/typecheck, no `lat check`, no full checks, no providers.

Evidence classes: **source-verified** (read in current source with live caller), **committed-artifact** (catalog/config pinned value), **runtime-probed** (none in this audit), **historical** (prior `prompt_results/`, leads only).

## Gate summary

| Gate | Verdict | Key evidence |
|---|---|---|
| Gate 01 — Triggerable and reachable | Fully functional | seed/cut/bale/sale tools live |
| Gate 02 — Immediate and stateful | Fully functional | stand/cut/moisture state mutates |
| Gate 03 — Progressive and bounded | Fully functional | age/rain/rot bounded + floored |
| Gate 04 — Propagating | Fully functional | decline/legacy/wet lots spread |
| Gate 05 — Persistent | Fully functional | age-to-floor + legacy persist |
| Gate 06 — Observable and actionable | Fully functional | stand/rain/moisture alerts with tools |
| Gate 07 — Recoverable at real cost | Fully functional | re-seed/re-cut/divert/terminate paid once |
| Gate 08 — Valued and refused correctly | Fully functional | wet bales refuse, grades identical |
| Gate 09 — Settled and durable | Fully functional | once-only postings, replay-safe |
| Gate 10 — Repeatable and economical | Partially functional | misuse priced-consequence advisory |

## Files
- `README.md` — this overview
- `gate-01-triggerable-and-reachable.md` … `gate-10-repeatable-and-economical.md` — one trace tuple per gate
- `causal-chain-matrix.md` — one row per scenario
- `findings-and-fixes.md` — severity-ranked findings, resolutions, verified-as-current
- `verification.md` — source checks, replay/year-boundary assertions, non-re-probed statement
