# 106 Verification (method, §1 inventory, symbol checks)

## Hard constraints obeyed

- No bash/shell, tests, lint, typecheck, `lat check`, scripts, or providers
  were run. Only read/glob/grep/`lat_locate` and writes under
  `prompt_results/agent-readiness-v6/apiary-orchard-pollination-grade-farmer/`.
- Runtime behavior is **not re-probed**; dispatcher-success claims are not
  made. Source-derived arithmetic (bearing ages, factor bands) is labelled
  source-verified.
- No source, test, catalog, prompt, or `lat.md/` file was modified.

## §1 inventory

Read in full: this prompt, root `README.md`, root `CHANGELOG.md`.

Directly under `lat.md/` (excluding `tests/**`, `.cache/**`): 57 Markdown
files inventoried — agent-memory, api-barrels, architecture, catalog,
catalog-domains, catalog-loaders, cli-and-operations, cli-commands,
community-welfare, compliance-trade, core-primitives, crop-operations,
crops, design-decisions, engine-support, enterprise-economics,
environmental-systems, error-model, events-markets, finance, finance-night,
flowers, glossary, information-programs, invariants, land-water, lat,
livestock, livestock-systems, machinery-labor, marketing-channels,
nutrient-herd-detail, persistence, persistence-formats, precision-agronomy,
provenance-integrity, providers, public-api, runner-internals,
runner-scripts, scheduler, scoring, scripts-and-tooling, season-workflows,
simulation, spatial-internals, spatial-realism, state-model, state-seams,
testing, tool-catalog, tool-domains, tool-plumbing, tools, validity,
validity-evidence, weather.

Deep-read for this strategy: `crops#Orchard and perennial husbandry`,
`enterprise-economics#Apiary quality`, `weather#Daily weather` (+ field
weather pollination bridge), `scoring`, `livestock#Apiary` (shared gates,
booking-fee), `tool-domains`, `tool-plumbing`, `tool-catalog`, `tools`.

**Absent map files:** the prompt names `lat.md/agent-readiness.md`,
`remediation-state.md`, `code-quality-improvements.md`, and `navigation.md`
as the current map; glob confirms none exist directly under `lat.md/`
(`lat_locate "Agent-readiness v4 wave 1"` → no sections). Recorded as
documentation drift in method only; present map docs above were used. The
prompt's "still open" list was treated as leads and re-verified at current
symbol owners (F106-01/F106-02 confirmed; resolved items not re-reported).

## Common chain verified in source

`TOOL_REGISTRY` / `providerVisibleTools` / `exportToolSchemas` /
`availableToolsForState` (`src/farmbench/tools/registry.ts`);
`validateToolArgs` (`runner/tool-validation.ts`); `normalizeToolArgKeys`
(`tools/registry-types.ts`); `invokeTool`/`invokeToolCore`
(`runner/dispatcher.ts`). Night entry: `createApiarySystem` pushed in
`systems.ts`; agronomy tick in `agronomy.ts`; finance Night via
`financialLifecyclesNight` → `advanceFinancialLifecycles`.

## Symbol existence / caller checks (grep, source-verified)

- `rentedHivesForField`: defined `bees.ts`; live callers agronomy flowering
  tick, `crop-completion-harvest.ts`, label checks, observation — all
  stand-gated except label checks.
- `pollinationFactor`/`pollinationSensitivity`: `bees.ts` table lacks
  grape/peach/cherry/strawberry; `canonicalPollinationFactor` in
  `agronomy-field-weather.ts` is the single timing path.
- `contractBloomSpray`: defined `apiary-gates.ts`; live caller Night
  settlement in `bees.ts` only.
- `beeHazardYieldFactor`: defined `crop-quality.ts`; only caller is the
  dry_bean/sunflower branch in `crop-completion-harvest.ts`.
- `driftExposureForPlacement`: readers in `observe-views.ts` /
  `foundation.ts` only (no settlement caller) — disclosed, not credited.
- `computeNav`: single authority in `scoring.ts`; block value enters via
  structure asset, colonies via `valueCents`, lots via inventory until sold.

## Claim labelling

Material claims in stage docs are **source-verified** (code read at current
HEAD-equivalent working tree). No committed-artifact or runtime-probed
claims are relied upon; reference-year profitability in README/CHANGELOG is
noted as published context only and does not prove this strategy.
