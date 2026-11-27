# FarmBench individual-entity audit — Strawberry planting block (`strawberry`)

## Audit frame

| Field | Value | Evidence class |
|---|---|---|
| Entity | `strawberry` / "Strawberry planting" — 400 chill hours, dormancy 340–60, thinning 90–150, bearing 1 year, 600,000¢/ac establishment, 14,000 lb/ac @ 110¢/lb, biennial 0.05, target load 75%, prune 12,000¢/ac, thin 18,000¢/ac | source-verified — `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES:96–111` |
| Provisional tag | `FAST_BEARING_PERENNIAL_PROVISIONAL`: constant `perennial-fast-bearing-yield-price`, issue `perennial-bearing-unverified`, plan estimate pending a sourced variety trial | source-verified — `perennial-blocks.ts#FAST_BEARING_PERENNIAL_PROVISIONAL:119–126` |
| Seed | 3 (published profitable reference seed) | committed-artifact — `README.md:3`; not re-probed |
| Ruleset / opening | `standard`, canonical `buildStartingState` | source-verified — `src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID:23` |
| Horizon | 365 days; 730 days for continuity only | source-verified — `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR` |
| Runtime | **not re-probed** — no dispatcher probe, `bun test`, check chain or live provider | declared, not an observation |

Evidence labels: **source-verified (S)** current `src/`; **committed-artifact (CA)** dated docs; **runtime-probed (R)** none; **historical (H)** prior audits, never current status.

## Verdicts

| Scope | Verdict |
|---|---|
| Overall | **Not functional** |
| Technical support | **Partially functional** — identity, establishment, care, the one-year bearing gate, grading, NAV and removal are wired; the only in-year monetization loop is source-dead at sale (P-01). |
| Economic viability | **Not verifiable (source-only)** — the one-year gate permits an in-year harvest, but the sale primitive refuses an unquoted fruit lot; source arithmetic cannot prove profit and no fixed-seed run was authorized. |

**1 Critical, 4 High, 4 Medium, 4 Low.** Strawberry is the only perennial that can bear inside 365 days, so the sale defect is a core-loop blocker for this entity; its yield/price tag is an explicit unverified claim that is disclosed but not applied to settlement (P-13).

## Documents

Stages 1–12 are `stage-01-identity-catalog-discovery.md` through `stage-12-profit-invariants-repeatability.md`, one file per section-3 stage (identity, establishment, training/crop load, pruning, bearing gate, yield factors, harvest/grade, sale/outlets, NAV/removal, alerts/observation, failures/recovery, profit/invariants/repeatability), plus `findings-and-fixes.md` and `verification.md`. Stages 1–7 and 9–12 **Partially functional**; stage 8 **Not functional**.

A helper, constant, state field or notice with no live caller is **not** an implemented loop; runtime success is never inferred from source-only wiring.
