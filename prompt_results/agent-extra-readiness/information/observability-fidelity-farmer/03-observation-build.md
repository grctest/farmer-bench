# Stage 3 — Observation build

Question: is `buildObservation` derived from canonical state with fidelity applied only at the presentation layer?

## What works

- **`buildObservation` is level-blind.** `src/farmbench/engine/observe.ts#buildObservation` (line 4013 onward) assembles `buildObservationContext`, `buildObservationTail`, `v6ObservationViews(state, options.seed)`, finance/alert/deadline/notice slices, and the settlement basis (line 4693). `ObservationOptions` (lines 3449–3464) contains `includeYesterday`, `transcript`, `navCents`, `rounds`, `seed`, `systemNames` — **no fidelity level**. The `observability?` field on `Observation` (lines 3441–3445) is declared but is only populated by the transform, never by `buildObservation`.
- **Cache key excludes fidelity.** `observationCacheKey` (`observe.ts` lines 786–813) keys on seed, yesterday flag, system names, NAV, rounds and transcript content — not level. Fidelity is applied to the cached canonical view afterwards, so one canonical build serves all levels.
- **Advisory/forecast vs persisted basis is explicit.** `ADVISORY_PROJECTION_BASIS` and `FORECAST_BASIS` (`observe.ts` lines 889–898) set `settlementInput: false`; `buildObservation` tags advisory numbers with these (lines 4124, 4185, 4209) and keeps them out of `settlementBasis.persistedIds` (line 4693). No fidelity transform writes into these basis tags.
- **Enabling-tool references are validated.** `noticeEnablingTool` and `resolveEnablingTool` (`src/farmbench/engine/observe-alerts.ts` lines 4547–4661) run over emitted alerts (lines 1142, 1162), with `isRegisteredToolReference` checking names installed by `installRegisteredToolNames(providerVisibleTools())` (`src/farmbench/tools/registry.ts` line 973). These have live callers (e.g. `src/farmbench/tools/registry/foundation.ts` line 284; `src/farmbench/engine/observe-views.ts` lines 5186, 5441), so they are not dead helpers.
- **Opportunity levers are live and coverage-checked.** `visibleProfitOpportunities` is called by `buildObservation` and by `src/farmbench/providers/prompt.ts#buildDayPrompt` (line 360); `assertOpportunityRelevanceCoverage()` runs at module load (`src/farmbench/engine/profit-opportunities.ts` lines 1014–1036).

## What is broken or missing

- **`buildObservation` consumes `options.seed`** for `v6ObservationViews` (line 4020). This is the run seed, not the fidelity level; it is identical across levels for `--seed 1`, so it is not a fidelity leak. It does mean "canonical" includes seed-derived weather/forecast records — consistent with the docs (`prompt.ts` lines 527–531).
- No fidelity-derived value is written into canonical state by this stage. The suspected "fidelity in observation build" seam is **not confirmed**.

## Evidence

- `src/farmbench/engine/observe.ts#buildObservation` lines 4013–4092, 4693; `#cachedObservation` 822–841; `#observationCacheKey` 786–813; `ObservationBasis`/basis constants 881–898.
- `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` 4547–4661; `src/farmbench/engine/enabling-tool-integrity.ts#installRegisteredToolNames` 101; `src/farmbench/tools/registry.ts` 973.
- `src/farmbench/engine/profit-opportunities.ts` 1014–1036; `src/farmbench/providers/prompt.ts` 360.
- `lat.md/tools.md#Observations` lines 25–42.

## Fix

None required for this stage.
