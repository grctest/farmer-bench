# Consequence audit — annual cut flowers

Annual repeat-cut `cut_flowers` — a `FLOWER_CROP_ID` (not a `CROP_ID`): 45,000 seeds/ac, 650 C·d per cut, planting days 91–140, four cuts months 6–9, bunch lots, florist_a/b/c/cull grades, `flower_cooler` cold chain, demand-capped florist settlement.

Overall verdict: **Partially functional**

Technical-support result: Functional: cut windows, per-cut GDD, grading ladder, cold-chain gates, provisional frost disclosure, sclerotinia host membership, graded florist settlement with cull refusal, and paid disposal all verified at live callers; open seams are the lot-level cooler-occupancy stamp (F-CF-01, Medium) and the rollover caller pin (F-CF-02, Low).

Economic result: Functional: grade → `settledLotPriceCents` → `settleFloristDemand` prices the persisted truth per bunch within the demand cap; cull lots refuse (`QUALITY_REFUSED`) and exit only via paid `disposeFlowerLot` with no mint.

Run identity: seeds 1/2/3, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon (730-day for rotation/year-boundary, `realism_v1` for zone/frost seams). Runtime NOT re-probed: no dispatcher probe, no tests, no lint/typecheck, no `lat check`, no full checks, no providers.

Evidence classes: **source-verified** (read in current source with live caller), **committed-artifact** (catalog/config pinned value), **runtime-probed** (none in this audit), **historical** (prior `prompt_results/`, leads only).

## Gate summary

| Gate | Verdict | Key evidence |
|---|---|---|
| Gate 01 — Triggerable and reachable | Fully functional | plant/cut/hold/sell paths live |
| Gate 02 — Immediate and stateful | Fully functional | stand/counter/grade/vase-life mutate |
| Gate 03 — Progressive and bounded | Fully functional | GDD/stress/decay bounded, integer bunches |
| Gate 04 — Propagating | Fully functional | bee/cooler/rotation/headroom spread |
| Gate 05 — Persistent | Fully functional | counter/history/cull/settlement persist |
| Gate 06 — Observable and actionable | Fully functional | window/cooler/frost/grade alerts |
| Gate 07 — Recoverable at real cost | Fully functional | irrigation/hive/re-cool/disposal paid once |
| Gate 08 — Valued and refused correctly | Fully functional | persisted grade + cap truth everywhere |
| Gate 09 — Settled and durable | Fully functional | once-only postings, replay-safe |
| Gate 10 — Repeatable and economical | Partially functional | occupancy-stamp + rollover advisories |

## Files
- `README.md` — this overview
- `gate-01-triggerable-and-reachable.md` … `gate-10-repeatable-and-economical.md` — one trace tuple per gate
- `causal-chain-matrix.md` — one row per scenario
- `findings-and-fixes.md` — severity-ranked findings, resolutions, verified-as-current
- `verification.md` — source checks, replay/year-boundary assertions, non-re-probed statement
