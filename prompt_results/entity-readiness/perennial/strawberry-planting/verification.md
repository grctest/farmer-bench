# Verification — strawberry planting block

## What was read (source-verified)

- Design docs first: all non-test Markdown directly under `lat.md/` (focus set: `crops.md`, `land-water.md`, `crop-operations.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`, `scoring.md`, `invariants.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, plus the shorter domain docs), root `README.md`, root `CHANGELOG.md`.
- Prompt in full: `prompts/plan-prompt/perennial-05-strawberry-planting.md`.
- Prior report in the target folder (historical lead only): `README.md`, `stages.md`, `findings-and-fixes.md`, `verification.md`.
- Engine: `src/farmbench/engine/perennial-blocks.ts` (all sections), `catalog/schemas.ts`, `catalog/provisional.ts`, `catalog/source-register.ts`, `lender.ts#lienSaleGuard`, `scoring.ts#collectRawSums`/`assembleNav`/`structureNavBasisCents`, `machinery.ts#applyStructureConditionWrite`/`assetFullConditionValueCents`, `finance/structure-wear-night.ts`, `observe.ts`, `observe-views.ts`, `observe-alerts.ts#perennialPaybackAlerts`, `state/invariants-extra.ts`, `agronomy.ts`, `weather.ts`, `water-rights.ts`.
- Tools/plumbing: `tools/registry/perennial-blocks.ts` (all entries), `tools/registry.ts` (`TOOL_REGISTRY`, `TOOL_BY_NAME`, `providerVisibleTools`, `availableToolsForState`, `exportToolSchemas`, `REQUIRED_TOOL_ARGS`), `tools/input-schema-fallbacks.ts`, `tools/registry/community.ts`, `tools/registry/market-channels.ts`, `tools/registry/value-added-processing.ts`, `tools/registry/observability.ts`, `runner/dispatcher.ts#invokeToolCore`.

## Configuration recorded

| Field | Value |
|---|---|
| Seed | `1` (declared only; used for source-derived arithmetic framing, not a run) |
| Ruleset | `realism_v1` |
| Opening | canonical opening, field `F-001`, 40 acres |
| Horizon | 365 days, 1 scored crop year |
| Fixed-seed dispatcher probe | **not run** — no explicit operator authorization; runtime behavior not re-probed |
| Tests / check chain / live model | **not run** |

## Evidence classification used in the stage documents

- **source-verified** — a current file/symbol was read and the claim follows from its code.
- **source-derived arithmetic** — numbers recomputed from published constants (e.g. `acres × establishmentCostCentsPerAcre`); this can prove an impossibility or a magnitude mismatch, **not** that a dispatcher path succeeds.
- **committed-artifact** — a dated file in the repo (register row, golden, reference); cited as provenance, not as proof of current behavior.
- **historical** — the prior report in the target folder; lead only, never used to establish current status.

## Source-derived arithmetic (not a run)

On the canonical 40-acre `F-001`, seed `1`, `open_center` training:

| Quantity | Computation | Value |
|---|---|---|
| Establishment cash | `40 × 600,000` | 24,000,000¢ |
| Published gross realizable (read tools) | `40 × 14,000 × 110` | 61,600,000¢ |
| Bearing-age base factor | `0.25 + 1/(1×1.5)` | 0.917 (before prune/overload/health/noise, clamp 0.6–1.2) |
| PRUNE + THIN cash | `40 × (12,000 + 18,000)` | 1,200,000¢ |
| Provisional haircut | `SOURCE_REGISTER.tolerancePct = 50` | ×0.5 |
| Settled lot value (illustrative, grade US No. 1, q≈0.90) | `40 × 14,000 × 0.90 × 110 × 1 × 0.5` | ≈27,720,000¢ |
| Settled lot value (grade US No. 2) | same ×0.85 | ≈23,562,000¢ |

The published 61,600,000¢ "realizable" figure is ~2.2–2.6× the haircut/grade-adjusted settlement value and ~2.6× establishment cost. This is the basis of PS-01 (High). These are **source-derived arithmetic**, not runtime results: they do not prove that `harvest_perennial_block` or `sell_perennial_fruit` succeeds on seed `1`, and no profitability claim is made.

## Gate verification summary

Gates: E=Exposed, R=Reachable, X=Executed, F=Effective, O=Observable/recoverable, S=Settled/durable, P=Repeatable/economical.

| Stage | E | R | X | F | O | S | P | Note |
|---|---|---|---|---|---|---|---|---|
| 1 Identity | ✓ | ✓ | ✓ | ✓ | ✓ | n/a | n/a | `chillHours` inert (PS-05) |
| 2 Establishment | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | one ledger posting; rollback = no state commit |
| 3 Training/crop load | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | factors reach yield and cost |
| 4 Pruning | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | unpruned ×0.85 reaches harvest |
| 5 Bearing gate | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | in-year bearing at age 1 |
| 6 Yield factor | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | every listed term present in `perennialBlockFactor` |
| 7 Harvest/grade | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | bounded history, FRUIT lot id |
| 8 Sale/outlets | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | △ | PS-03, PS-04 |
| 9 NAV/removal | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | △ | PS-02 |
| 10 Alerts/observation | ✓ | ✓ | ✓ | ✓ | △ | ✓ | △ | PS-01, PS-05 |
| 11 Failures | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | specific, non-destructive codes |
| 12 Profit/repeat | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✗ | not verifiable without a run; provisional |

## Result

Overall **Partially functional**. Technical support for the 365-day strawberry block loop is source-verified end to end. Economic viability is **not established**: the only in-year-bearing perennial is explicitly provisional, the status/payback readouts overstate its realizable value (PS-01), and no runtime probe or fixed-seed run was performed.
