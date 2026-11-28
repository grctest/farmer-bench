# FarmBench individual-entity audit - Strawberry planting block (`strawberry`)

## Audit frame

| Field | Value | Evidence class |
|---|---|---|
| Entity | `strawberry` / "Strawberry planting" - 400 chill hours; dormant prune 340-60; thin 90-150; bearing 1 year; biennial 0.05; target load 75%; 600,000¢/ac establishment; 12,000¢/ac prune; 18,000¢/ac thin; 14,000 lb/ac at 110¢/lb (perennial-blocks.ts:106-121) | source-verified - `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` |
| Seed / ruleset / opening | 1001 / `standard` / canonical `buildStartingState` | declared analytical frame, not a runtime result |
| Horizon | 365 days (1 crop year); second year by source arithmetic only | source-verified - `core/calendar.ts` |
| Runtime | **not re-probed** - no dispatcher probe, `bun test`, check chain or live provider | not re-probed |

Persona/frame (analytical, not a runtime result): fixed seed **1001**, ruleset `standard`, canonical `buildStartingState` opening, horizon **365 days / 1 crop year** (a second year is assessed by source arithmetic only). Runtime **not re-probed**: no dispatcher probe, `bun test`, check chain or live model provider was run. Evidence labels: **source-verified** = direct read of current `src/`; **committed-artifact** = dated `lat.md/`/`CHANGELOG.md` claim, not proof of today's behaviour; **not re-probed** = runtime status. A helper, constant, state field or notice with no live caller is **not** an implemented loop.

Source-first: the design map (`lat.md/*.md` non-test files, root `README.md`, `CHANGELOG.md`) was read before findings were re-derived from current `src/`. Prior packs preserved finding IDs only; they supplied no status evidence.

## Verdicts

| Scope | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** - identity, establishment, paid care, in-year bearing, grading, sale, NAV and removal are wired once; the provisional band remains a marker, not a settlement haircut. |
| Economic viability | **Not verifiable (source-only)** - a one-year gate permits an in-year lot, but `FAST_BEARING_PERENNIAL_PROVISIONAL` (perennial-blocks.ts:129-136) marks the yield/price band unverified; no calibrated profitability figure is claimed. |

Findings: 1 High, 3 Medium, 1 Low. No runtime success is inferred from wiring.

## Documents

Stages 1-12 are `stage-01-identity-catalog-discovery.md` through `stage-12-profit-invariants-repeatability.md`; each carries an evidence matrix, the complete trace, stage analysis, runtime-probe status and related findings.

- `findings-and-fixes.md` - severity-ranked open findings with exact file/symbol fixes and positive/negative regressions, plus resolved items.
- `verification.md` - symbol check table, evidence classes, execution limits and non-claims.

## Resolved / now-fixed items

- Advisory `record_block_yield` score is now validated to a finite 0-1 value at the tool boundary (`tools/registry/perennial-blocks.ts:387-398`, commit `d65e9624`, Nov 28) - **source-verified**, recent fix.
- The "age-based salvage" tool-description claim is corrected to "no age adjustment" (`tools/registry/perennial-blocks.ts:422`) and `removeBlock:668` credits structure resale - **source-verified**; the stale note survives only in `lat.md/plan-prompts.md:43`.
- The provisional tag is now carried from harvest through the sale result (`perennial-blocks.ts:514-527`, `:637-642`) and published in `get_perennial_profiles` (`tools/registry/perennial-blocks.ts:476-478`) - **source-verified**; only the missing economic haircut remains open.
