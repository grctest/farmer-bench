# FarmBench individual-entity audit - Strawberry planting block (`strawberry`)

## Audit frame

| Field | Value | Evidence class |
|---|---|---|
| Entity | `strawberry` / "Strawberry planting" - 400 chill hours; dormancy 340-60; thinning 90-150; bearing 1 year; biennial 0.05; target load 75%; 600,000¢/ac establishment; 12,000¢/ac prune; 18,000¢/ac thin; 14,000 lb/ac at 110¢/lb; FAST_BEARING_PERENNIAL_PROVISIONAL | source-verified - `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES:106-121` |
| Seed | 1001 (analytical frame, not a runtime result) | declared, not re-probed |
| Ruleset / opening | `standard`, canonical `buildStartingState` | source-verified - `src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID` |
| Horizon | 365 days; 730 days for continuity only | source-verified - `src/farmbench/core/calendar.ts` |
| Runtime | **not re-probed** - no dispatcher probe, `bun test`, check chain or live provider | declared, not an observation |

Persona/frame (analytical, not a runtime result): fixed seed **1001**, ruleset `standard`, canonical `buildStartingState` opening, horizon **365 days / 1 crop year** (a 730-day second year is assessed only by source arithmetic). Runtime **not re-probed**: no dispatcher probe, `bun test`, check chain or live model provider was run. Evidence labels: **source-verified** from current `src/`; **committed-artifact** from dated docs/CHANGELOG; **historical** only as prior context, never as current status.

Source-first: design docs were read first (all non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`); findings were re-derived from current `src/` before consulting prior audits. Prior reports contributed no status evidence.

## Verdicts

| Scope | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** - identity, catalog exclusion, establishment, paid care, bearing gate, grading, catalog-independent sale, NAV and removal are wired once and caller-proof; the stage-level gaps below remain. |
| Economic viability | **Not verifiable (source-only)** - The one-year bearing gate permits an in-year harvest, but the FRUIT lot is tagged provisional and the yield/price band carries no calibration haircut - the tag is advisory-only. |

Findings: 2 High, 2 Medium, 1 Low. No runtime success is inferred from wiring.

## Documents

Stages 1-12: `stage-01-identity-catalog-discovery.md` through `stage-12-profit-invariants-repeatability.md`, one document per section-3 stage, each with an evidence matrix and the complete trace (public tool/schema, registration/availability, handler, engine mutation, scheduler/Night, persisted state/invariants, observation/alert, ledger/NAV, exact source symbol, evidence class).

- `findings-and-fixes.md` - severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` - symbol check table, evidence classes, execution limits and non-claims.

A helper, constant, state field or notice with no live caller is **not** an implemented loop.
