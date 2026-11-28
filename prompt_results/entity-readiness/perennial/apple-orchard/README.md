# Audit index — Apple orchard block (`apple`)

Overall verdict: **Partially functional**. Technical support is partial; economic viability is **not established** and an in-year apple sale is impossible inside 365 days.

This is a full rewrite against current source (HEAD `b22a8a34`, perennial source mtimes 2026-11-27/28), replacing the stale 2026-11-27 18:45 artifacts in this folder. Every claimed gap was re-derived from `src/`; the item fixed in a recent commit is marked **NOW FIXED** rather than counted as open.

## Entity scope

`PERENNIAL_PROFILES.apple`: 900 chill hours, dormant 350–70 (wrap), thinning 100–160, bearing at 4 years, 1,800,000c/acre establishment, 20,000 lb/acre at 45c/lb. Orchard ids are absent from `CROP_IDS`, so no `plant_crop` path accepts one.

Persona and evidence posture: fixed seed `audit-batch-044`, ruleset `standard`, opening state `standard` (empty field selected for a priced perennial block, optional `wellbeing` seam absent unless stated), horizon one 365-day crop year with a second-year replay for state persistence. All findings below are **source-verified** against the current working tree (HEAD `b22a8a34`, perennial source mtimes 2026-11-27/28). Dispatcher paths were **not re-probed**: no fixed-seed public-dispatcher probe was authorized. Prior reports in this folder are dated **committed-artifact** evidence (2026-11-27 18:45) used only to preserve finding IDs, not to establish current status. Success at runtime is never claimed from source alone.

## Stage verdicts

| Stage | Document | Verdict | Open findings |
|---|---|---|---|
| 1 | `stage-01-identity-catalog-discovery.md` | Fully functional (source-verified) | P-07 |
| 2 | `stage-02-establishment-block-creation.md` | Partially functional | P-03, P-04 |
| 3 | `stage-03-training-system-crop-load.md` | Partially functional | P-03, P-04 |
| 4 | `stage-04-dormant-pruning-annual-work.md` | Partially functional | P-04 |
| 5 | `stage-05-multi-year-maturation-bearing-gate.md` | Fully functional (source-verified) | P-07 |
| 6 | `stage-06-yield-factor-mechanics.md` | Partially functional | P-02 |
| 7 | `stage-07-harvest-and-grade.md` | Partially functional | P-02, P-07 |
| 8 | `stage-08-sale-and-outlet-gates.md` | Fully functional (source-verified) | — |
| 9 | `stage-09-nav-value-and-removal.md` | Partially functional | P-06, P-04, P-08 |
| 10 | `stage-10-alerts-and-observation.md` | Fully functional (source-verified) | — |
| 11 | `stage-11-failure-modes-and-recovery.md` | Partially functional | P-02 |
| 12 | `stage-12-profit-invariants-repeatability.md` | Partially functional | P-02, P-07 |

| Supporting document | Purpose |
|---|---|
| `findings-and-fixes.md` | Ranked open findings, now-fixed item, fixes and regression scenarios |
| `verification.md` | Evidence classes, verification method and what was *not* probed |

## Finding count

**7 open (1 High, 2 Medium, 3 Low, 1 economic/disclosure), 1 now fixed.**

## Now-fixed item

- **P-01 — `record_block_yield` could persist a score >1 and crash the next tick (Critical):** No code fix needed: current `tools/registry/perennial-blocks.ts:387-398` rejects any `yieldScore` that is non-finite, < 0 or > 1 with `PRECONDITION_FAILED` before calling `recordBlockYield`, and returns `advisory: true` with the reason.
