# FarmBench individual-entity audit — Peach orchard block (`peach`)

## Audit frame

| Field | Value | Evidence class |
|---|---|---|
| Entity | `peach` / "Peach orchard" — 800 chill hours, dormancy 350–60, thinning 90–150, bearing 3 years, 1,500,000¢/ac establishment, 15,000 lb/ac @ 50¢/lb, biennial 0.12, target load 60%, prune 22,000¢/ac, thin 30,000¢/ac | source-verified — `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES:59–74` |
| Seed | 3 (published profitable reference seed) | committed-artifact — `README.md:3`; not re-probed |
| Ruleset / opening | `standard`, canonical `buildStartingState` | source-verified — `src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID:23` |
| Horizon | 365 days; 730 days for continuity only | source-verified — `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR` |
| Runtime | **not re-probed** — no dispatcher probe, `bun test`, check chain or live provider | declared, not an observation |

Evidence labels: **source-verified (S)** current `src/`; **committed-artifact (CA)** dated docs; **runtime-probed (R)** none; **historical (H)** prior audits, never current status.

## Verdicts

| Scope | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — identity, establishment, care, bearing gate, grading, NAV and removal wired; advertised fruit sale source-dead (P-01). |
| Economic viability | **Not verifiable (source-only)** — three-year bearing gate makes an in-year peach sale impossible by source arithmetic; no fixed-seed run authorized. |

**1 Critical, 3 High, 4 Medium, 4 Low.** The bearing gate is honest; the documented "age-based salvage" claim is false (P-04).

## Documents

Stages 1–12 are `stage-01-identity-catalog-discovery.md` through `stage-12-profit-invariants-repeatability.md` (one file per section-3 stage: identity, establishment, training/crop load, pruning, bearing gate, yield factors, harvest/grade, sale/outlets, NAV/removal, alerts/observation, failures/recovery, profit/invariants/repeatability), plus `findings-and-fixes.md` and `verification.md`. Stage statuses: 1–7 and 9–12 **Partially functional**, stage 8 **Not functional**.

A helper, constant, state field or notice with no live caller is **not** an implemented loop; runtime success is never inferred from source-only wiring.
