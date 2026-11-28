# FarmBench individual-entity audit - Cherry orchard block (`cherry`)

## Audit frame

| Field | Value | Evidence class |
|---|---|---|
| Entity | `cherry` / "Cherry orchard" - 1000 chill hours; dormant prune 355-65; thin 105-165; bearing 5 years; biennial 0.1; target load 68%; 2,000,000¢/ac establishment; 26,000¢/ac prune; 28,000¢/ac thin; 10,000 lb/ac at 90¢/lb (perennial-blocks.ts:85-100) | source-verified - `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` |
| Seed / ruleset / opening | 1001 / `standard` / canonical `buildStartingState` | declared analytical frame, not a runtime result |
| Horizon | 365 days (1 crop year); second year by source arithmetic only | source-verified - `core/calendar.ts` |
| Runtime | **not re-probed** - no dispatcher probe, `bun test`, check chain or live provider | not re-probed |

Persona/frame (analytical, not a runtime result): fixed seed **1001**, ruleset `standard`, canonical `buildStartingState` opening, horizon **365 days / 1 crop year** (a second year is assessed by source arithmetic only). Runtime **not re-probed**: no dispatcher probe, `bun test`, check chain or live model provider was run. Evidence labels: **source-verified** = direct read of current `src/`; **committed-artifact** = dated `lat.md/`/`CHANGELOG.md` claim, not proof of today's behaviour; **not re-probed** = runtime status. A helper, constant, state field or notice with no live caller is **not** an implemented loop.

Source-first: the design map (`lat.md/*.md` non-test files, root `README.md`, `CHANGELOG.md`) was read before findings were re-derived from current `src/`. Prior packs preserved finding IDs only; they supplied no status evidence.

## Verdicts

| Scope | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** - identity, catalog exclusion, paid care, age gate, grading, catalog-independent sale, NAV and removal are wired once and caller-proof; the findings below remain. |
| Economic viability | **Not verifiable (source-only)** - five-year bearing gate (perennial-blocks.ts:92, :476-477) makes an in-horizon cherry sale impossible; a single run can only report a capital/NAV play. |

Findings: 1 High, 4 Medium, 1 Low. No runtime success is inferred from wiring.

## Documents

Stages 1-12 are `stage-01-identity-catalog-discovery.md` through `stage-12-profit-invariants-repeatability.md`; each carries an evidence matrix, the complete trace, stage analysis, runtime-probe status and related findings.

- `findings-and-fixes.md` - severity-ranked open findings with exact file/symbol fixes and positive/negative regressions, plus resolved items.
- `verification.md` - symbol check table, evidence classes, execution limits and non-claims.

## Resolved / now-fixed items

- Advisory `record_block_yield` score is now validated to a finite 0-1 value at the tool boundary (`tools/registry/perennial-blocks.ts:387-398`, commit `d65e9624`, Nov 28) - **source-verified**, recent fix.
- The tool description no longer claims age-based salvage: `remove_perennial_block` says "no age adjustment" (`tools/registry/perennial-blocks.ts:422`) and `removeBlock:668` credits `structure.resaleValueCents` - **source-verified** code fix; only the `lat.md/plan-prompts.md:43` note remains stale.
- Block age/load/next-tool are live in field status (`observability.ts:513-522`; `observe-alerts.ts:2082-2097`) - **source-verified**, no longer a dead display helper.
