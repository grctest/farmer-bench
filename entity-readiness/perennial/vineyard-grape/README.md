# FarmBench individual-entity audit — Grape vineyard block (`grape`)

## Audit frame (reused by every stage doc)

| Field | Value | Evidence class |
|---|---|---|
| Entity | `grape` / "Vineyard" — 700 chill hours, dormancy 345–60, thinning 110–170, bearing 3 years, 2,200,000¢/ac establishment, 8,000 lb/ac @ 80¢/lb, biennial 0.07, target load 70%, prune 28,000¢/ac, thin 26,000¢/ac | source-verified — `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES:43–58` |
| Seed | 3 (published profitable reference seed) | committed-artifact — `README.md:3`; not re-probed |
| Ruleset / opening | `standard`, canonical `buildStartingState` | source-verified — `src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID:23` |
| Horizon | 365 days; 730 days only for continuity reconciliation | source-verified — `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR` |
| Runtime | **not re-probed** — no dispatcher probe, `bun test`, check chain or live provider | declared, not an observation |

Evidence labels: **source-verified (S)** current `src/`; **committed-artifact (CA)** dated docs, not current behaviour; **runtime-probed (R)** none; **historical (H)** prior audits, never current status.

## Verdicts

| Scope | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — identity, establishment, care, bearing gate, grading, NAV and removal wired; the advertised fruit sale is source-dead (P-01). |
| Economic viability | **Not verifiable (source-only)** — a three-year bearing gate makes an in-year grape sale impossible by source arithmetic; no fixed-seed run authorized. |

**1 Critical, 3 High, 4 Medium, 4 Low.** The bearing gate is honest; the documented "age-based salvage" claim is false (P-04).

## Documents

| Stage | File | Status |
|---|---|---|
| 1 Identity, catalog exclusion and discovery | `stage-01-identity-catalog-discovery.md` | Partially functional |
| 2 Establishment and block creation | `stage-02-establishment-block-creation.md` | Partially functional |
| 3 Training system and crop load | `stage-03-training-system-crop-load.md` | Partially functional |
| 4 Dormant pruning and annual work | `stage-04-dormant-pruning-annual-work.md` | Partially functional |
| 5 Multi-year maturation and bearing gate | `stage-05-multi-year-maturation-bearing-gate.md` | Partially functional |
| 6 Yield factor mechanics | `stage-06-yield-factor-mechanics.md` | Partially functional |
| 7 Harvest and grade | `stage-07-harvest-and-grade.md` | Partially functional |
| 8 Sale and outlet gates | `stage-08-sale-and-outlet-gates.md` | Not functional |
| 9 NAV, value and removal | `stage-09-nav-value-and-removal.md` | Partially functional |
| 10 Alerts and observation | `stage-10-alerts-and-observation.md` | Partially functional |
| 11 Failure modes and recovery | `stage-11-failure-modes-and-recovery.md` | Partially functional |
| 12 Profit, invariants, repeatability | `stage-12-profit-invariants-repeatability.md` | Partially functional |
| Ranked findings | `findings-and-fixes.md` | 1 Critical / 3 High / 4 Medium / 4 Low |
| Verification | `verification.md` | source-only; no runtime claim |

A helper, constant, state field or notice with no live caller is **not** an implemented loop; runtime success is never inferred from source-only wiring.
