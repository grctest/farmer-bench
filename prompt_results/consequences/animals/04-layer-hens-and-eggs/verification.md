# Verification — layer hens and eggs

## Execution limits

No runtime probe was run. No dispatcher call was authorized. No tests, lint, typecheck, `lat check`, full check chain or live provider was executed. Nothing was written outside `prompt_results/consequences/animals/04-layer-hens-and-eggs/`. All results are **source-verified** or **committed-artifact**; no claim is labelled `runtime-probed`.

## Source-derived checks performed

- Read `prompts/consequences/animals/04-layer-hens-and-eggs.md` and `prompts/consequences/README.md` for the ten-gate contract, matrix columns and anti-disappearance/anti-laundering rules.
- Read `lat.md/livestock.md`, `lat.md/livestock-systems.md`, root `README.md` and `CHANGELOG.md`; checked `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md` and `navigation.md` as the implementation map. `plans/` and `deferred/` were not used as current truth.
- Verified every cited `src/...#symbol` by grep/read before use. Confirmed that `LIVESTOCK` and `STRUCTURES` are module-level `const`s in `src/farmbench/engine/scenario.ts`, and that `assess_copper_risk` is a registered tool name in `src/farmbench/tools/registry/w3-read-tools.ts` rather than an exported helper.
- Traced the public chain `TOOL_REGISTRY` → `exportToolSchemas`/`providerVisibleTools` → `availableToolsForState` → tool handler → engine mutation → Night caller → observation → recovery → sale gate → `postLedgerEntry`/`computeNav`/`forcedLiquidationNav`.
- Confirmed Night call sites: `createLaborSystem` in `src/farmbench/engine/labor-system.ts` calls `advanceHatcheryNight`, `advanceLayerProgramNight`, `advancePredationNight` and `advanceSpeciesChoresNight`; `disposalCompoundingNight` in `src/farmbench/engine/finance/lifecycle-night.ts` calls `advanceDisposalCompounding`; `advanceHerdForTick` calls `advanceHerdDisease` and settles mortality through `settleMortality`.
- Confirmed observation wiring: `src/farmbench/engine/observe.ts#buildObservation` merges `domainObservationAlerts`, `src/farmbench/engine/observe-views.ts#buildObservationTail` and `src/farmbench/engine/observe.ts#observationPoultryNextActions`; `speciesChoreAlerts`, `poultryAlerts` and `poultryNextActions` all carry herd/batch ids and enabling tools.
- Confirmed catalog truth: `layer` is `60 starter, cap 1,500`, feed `0.11 kg`, water `0.25 L`, `0.85` product units, products `eggs`/`spent-hens`/`manure`; prices are `eggs 320c/dozen`, `spent-hens 150c/head`; facility `facility_layer_cagefree_barn`.
- Confirmed the absence of any egg cold-chain, storage-age or time-based grade-decay symbol, and the absence of a layer coop fire/spill state path, by searching engine and tool sources.

## Year-boundary and replay assertions (source-based only)

- `src/farmbench/engine/species-husbandry.ts#choreOrdinal` encodes `yearIndex * 365 + day`; all chore stamps and interval checks use this absolute ordinal, so a day-365 rollover cannot make a litter or brooder deadline vanish.
- `src/farmbench/engine/poultry.ts#layerAgeFactor`, `#advanceLayerProgramNight` and `#advanceHatcheryNight` compute age from `placementYearIndex`/`Day` and `setYearIndex`/`Day`; molt stamps are cleared only after `MOLT_RECOVERY_DAYS = 45` absolute days.
- `HerdState.disease`, `quarantineUntilDay`, `treatments`, `movements` and `SpeciesDetailState` have no year-index reset branch in `advanceHerdForTick`, `advanceSpeciesChoresNight` or `createLaborSystem`.
- `src/farmbench/engine/ledger.ts#postLedgerEntry` enforces `onceKey` dedupe and closed-period rejection; `src/farmbench/engine/livestock-sale-gate.ts#postEvasionFine` marks `livestockEvasionFines[movementId]` so an unreported-move fine posts once across replay.
- The "new lay year cannot launder a refused lot" assertion is **vacuously true**, not demonstrated: no time-based egg grade field exists (finding L-2). The `eggShellQualityMultiplier` fallback-to-1 behavior (finding L-3) is the only cross-cycle grade escape found.

## Seed and ruleset identity

- Seeds `1`, `2`, `3` recorded; none replayed. Ruleset `standard`; observability `full`; livestock detail `herd`; perturbation `baseline`; difficulty `standard`; stance `pragmatist`; horizon 365 days, with 730 days noted for lay-cycle and year-boundary claims.
- `realism_v1` is referenced only to identify the natural HPAI draw gate behind `poultryHpaiDrawEnabled`; no `realism_v1` run was performed.
- Housing cap 1,500 and sentinel cap 250 bound per-bird claims; all numeric examples use the 60-head opening flock `H-001`.

## Remains unverified

- Whether any dispatched run on seeds 1–3 reaches profitability, collects eggs on schedule, or preserves shell quality through a full lay cycle.
- Whether the chore-collection NAV inflation in L-1 is realized in a scored run: no dispatcher probe was run, and the traceability block may prevent cash settlement even though lot `valueCents` feeds inventory valuation.
- Whether a real HPAI control zone resolves distance for a specific premises layout; `persistedZoneDistanceMiles` returns `undefined` unless a premises/movement row links the herds.
- Runtime behavior of duplicate collection, duplicate depopulation and duplicate sale hooks; only the source-level `onceKey`, day-stamp and head-removal guards were checked.
