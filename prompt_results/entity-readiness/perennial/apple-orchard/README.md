# FarmBench individual-entity audit — Apple orchard block (`apple`)

## Audit frame (reused by every stage doc)

| Field | Value | Evidence class |
|---|---|---|
| Entity | `apple` / "Apple orchard" — 900 chill hours, dormancy 350–70 (wrap), thinning 100–160, bearing 4 years, 1,800,000¢/ac establishment, 20,000 lb/ac @ 45¢/lb, biennial 0.18, target load 65%, prune 24,000¢/ac, thin 32,000¢/ac | source-verified — `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` lines 26–42 |
| Seed | 3 (published profitable reference seed) | committed-artifact — `README.md:3`; not re-probed |
| Ruleset | `standard` | source-verified — `src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID` |
| Opening scenario | canonical `standard` (`buildStartingState`) | source-verified — `src/farmbench/engine/state/opening-scenarios.ts:23–32` |
| Horizon | 365 days / one crop year; 730 days only for the continuity reconciliation | source-verified — `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`; `src/farmbench/runner/dispatcher.ts#invokeToolCore` horizon gate |
| Runtime | **not re-probed** — no dispatcher probe, `bun test`, check chain or live provider | declared, not an observation |

Evidence labels: **source-verified (S)** = read from current `src/`; **committed-artifact (CA)** = dated doc/catalog evidence, not current behaviour; **runtime-probed (R)** = none here; **historical (H)** = prior audits, never current status.

## Verdicts

| Scope | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — identity, establishment, pruning, thinning, bearing gate, grading, NAV and removal are wired; the advertised fruit-sale loop is source-dead (P-01) and three other High defects remain. |
| Economic viability | **Not verifiable (source-only)** — a four-year bearing gate makes an in-year apple sale impossible by source arithmetic (`age = yearIndex − establishedYearIndex + 1 < 4`); no fixed-seed run was authorized. |

**1 Critical, 3 High, 4 Medium, 4 Low** findings. The 365-day bearing gate is honest (`get_perennial_profiles.noMonetizationPath = true`), but the documented "age-based salvage" claim is false (P-04).

## Documents

| Stage | File | Status |
|---|---|---|
| 1 Identity, catalog exclusion, discovery | `stage-01-identity-catalog-discovery.md` | Partially functional |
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
| What was checked | `verification.md` | source-only; no runtime claim |

## Reading rule

A helper, constant, state field or notice with no live caller is **not** an implemented loop. Each stage doc separates live callers from advisory seams and tags material claims with an evidence class. Runtime success is never inferred from source-only wiring.
