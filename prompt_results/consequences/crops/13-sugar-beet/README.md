# Consequence audit — sugar beet

Annual root crop `sugar_beet`: Mar 25–Apr 30 planting, 1,550 GDD, crop-scoped `beet_defoliator_lifter`, clamp holding, `coop_contract` fallback outlet.

Overall verdict: **Partially functional**

Technical-support result: Functional except the defoliation-timing-to-grade pricing seam (F-SB-01, Medium); clamp protection, holding windows, fallback and settlement paths are live.

Economic result: Functional: the 0.8x uncontracted fallback is the documented design (not a refusal bug); low-sugar/high-tare lots earn less everywhere with no mint path.

Run identity: seeds 1/2/3, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon (730-day for rotation/year-boundary, `realism_v1` for zone/frost seams). Runtime NOT re-probed: no dispatcher probe, no tests, no lint/typecheck, no `lat check`, no full checks, no providers.

Evidence classes: **source-verified** (read in current source with live caller), **committed-artifact** (catalog/config pinned value), **runtime-probed** (none in this audit), **historical** (prior `prompt_results/`, leads only).

## Gate summary

| Gate | Verdict | Key evidence |
|---|---|---|
| Gate 01 — Triggerable and reachable | Fully functional | plant/harvest/clamp/sale tools live |
| Gate 02 — Immediate and stateful | Fully functional | stand/tare/sugar/clamp state mutates |
| Gate 03 — Progressive and bounded | Fully functional | GDD/sugar/tare/rot bounded + capped |
| Gate 04 — Propagating | Fully functional | rot/tare/reject spread via callers |
| Gate 05 — Persistent | Fully functional | stand/rotation/clamp/receivable persist |
| Gate 06 — Observable and actionable | Fully functional | window/frost/clamp alerts with tools |
| Gate 07 — Recoverable at real cost | Fully functional | paid clamp protection once |
| Gate 08 — Valued and refused correctly | Fully functional | 0.8x fallback documented, no mint |
| Gate 09 — Settled and durable | Fully functional | once-only postings, replay-safe |
| Gate 10 — Repeatable and economical | Partially functional | plow enforcer advisory |

## Files
- `README.md` — this overview
- `gate-01-triggerable-and-reachable.md` … `gate-10-repeatable-and-economical.md` — one trace tuple per gate
- `causal-chain-matrix.md` — one row per scenario
- `findings-and-fixes.md` — severity-ranked findings, resolutions, verified-as-current
- `verification.md` — source checks, replay/year-boundary assertions, non-re-probed statement
