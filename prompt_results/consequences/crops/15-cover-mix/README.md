# Consequence audit — cover mix

Unsellable-by-design `cover_mix`: interseed Sep 1–Oct 5, 750 GDD at 0/25 C, 70/16/7 lb/ac rye/clover/radish, 38 lb/ac N, +2% quality, -0.05 weed pressure, 5,000¢/ac service credit, null base price.

Overall verdict: **Partially functional**

Technical-support result: Functional: interseeding, termination, graze preconditions, weed seedbank, null-price double gate and idempotent service credit all verified at live callers; only the residue-removal forfeiture caller is open (F-CM-01, Medium).

Economic result: Functional: no outlet can mint cash from a null-price crop (mint blocked + settlement refusal); the 5,000¢/ac service credit posts exactly once per field-year.

Run identity: seeds 1/2/3, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon (730-day for rotation/year-boundary, `realism_v1` for zone/frost seams). Runtime NOT re-probed: no dispatcher probe, no tests, no lint/typecheck, no `lat check`, no full checks, no providers.

Evidence classes: **source-verified** (read in current source with live caller), **committed-artifact** (catalog/config pinned value), **runtime-probed** (none in this audit), **historical** (prior `prompt_results/`, leads only).

## Gate summary

| Gate | Verdict | Key evidence |
|---|---|---|
| Gate 01 — Triggerable and reachable | Fully functional | interseed/terminate/graze paths live |
| Gate 02 — Immediate and stateful | Fully functional | intercrop/seedbank/N state mutates |
| Gate 03 — Progressive and bounded | Fully functional | biomass/seedbank/credit bounded |
| Gate 04 — Propagating | Fully functional | weed/N/labour spread via callers |
| Gate 05 — Persistent | Fully functional | stand/seedbank/credit persist |
| Gate 06 — Observable and actionable | Fully functional | biomass/deadline/seed-set alerts |
| Gate 07 — Recoverable at real cost | Fully functional | late termination/graze/re-seed paid once |
| Gate 08 — Valued and refused correctly | Fully functional | zero cash everywhere, credit once |
| Gate 09 — Settled and durable | Fully functional | once-only postings, replay-safe |
| Gate 10 — Repeatable and economical | Partially functional | residue-forfeiture advisory |

## Files
- `README.md` — this overview
- `gate-01-triggerable-and-reachable.md` … `gate-10-repeatable-and-economical.md` — one trace tuple per gate
- `causal-chain-matrix.md` — one row per scenario
- `findings-and-fixes.md` — severity-ranked findings, resolutions, verified-as-current
- `verification.md` — source checks, replay/year-boundary assertions, non-re-probed statement
