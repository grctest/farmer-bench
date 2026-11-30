# Vole pressure — verification record (re-run 2026-11-28)

## Verified directly from current source

- `HEAD = b170effb`; prior audit used `b22a8a34`, and `wildlife.ts` / `tools/registry/wildlife.ts` / `input-schema-fallbacks.ts` changed afterwards (re-read in full, not inferred).
- Identity, pressure curve, caps, control catalogue, decision/threshold helpers, install/observe/alerts: full read of `src/farmbench/engine/wildlife.ts` (797 lines).
- Schema reachability: `schemaWithExtraArgs` (`tools/registry/schema-extras.ts:20-45`), `TOOL_REGISTRY` schema selection (`tools/registry.ts:588-632`), `validateToolArgs` (`runner/tool-validation.ts:43-76`), `fallbackArgKeysFor` / `BOOLEAN_TOOL_ARGS` (`tools/input-schema-fallbacks.ts:909-928,934-974`).
- Damage settlement: `agronomy.ts#fieldPestQuality` (`:557-626`) and its trailing `wildlifeFieldFactor` argument at `:1153`, applied through `withWildlife` at `:588-589`.
- Design-doc parity: `lat.md/precision-agronomy.md` §Vertebrate pests / §Seeded pressure (`:59-71`).

## Not verified

- No `bun test`, no full check chain, no live model provider, no public-dispatcher invocation, no fixed-seed 365-day run.
- No runtime proof that a below-threshold install is rejected end to end, or that controls/observations survive a tick/year boundary. Source determinism is not runtime proof.
- Prior audit folders are `historical`; they did not establish any current status.

## Evidence classification

| Class | Used for |
|---|---|
| `source-verified` | Every open finding, every resolved finding's current state, all line/symbol citations |
| `runtime-probed` | None |
| `committed-artifact` | Earlier fix commits referenced only as dated evidence, never as proof of today's behavior |
| `historical` | Pre-existing `prompt_results/entity-readiness/**`, excluded from status |

## Verdict reconciliation

Overall **Partially functional**: the technical loop is source-verified present and all five prior engine/tool defects are fixed; the verdict is held back by two stale prompt specifications (formula, cap) and by the absence of any authorized runtime/economic probe. Entity profitability is explicitly **not claimed**.

## Renewal verification

Renewed 2026-11-30 from direct source reads only: `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/community.ts`, `src/farmbench/engine/emergency-response.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/pests.ts`, `src/farmbench/engine/tick.ts`, `src/farmbench/engine/wildlife.ts`. Exact symbol/caller checks are listed in `findings-and-fixes.md`; 3 prior finding(s) resolved, 4 remain open. No live model provider, `bun test`, full check chain, or fixed-seed dispatcher run was performed; prior result folders were used as historical leads only.
