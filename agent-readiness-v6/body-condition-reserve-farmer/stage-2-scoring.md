# Stage 2 — Scoring

## Stage verdict: Partially functional

Weight-based BCS and health-derived BCS are both computed and bounded history is persisted and trended; the two bases are not unified into one species-specific score.

## Scope

Trace body-condition derivation and bounded history per species/detail level; verify the trend starts from real scores and updates on Night.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `track_condition` animal-care `*`, `get_herd_status` foundation `*`, `get_welfare_report` animal-care `*` | source-verified |
| Provider schema/fallback/aliases | `mode`, `herdId`/`herd_id`, pagination via common keys | source-verified |
| Dispatcher validation | standard validation and phase gating | source-verified |
| Handler | `get_welfare_report` returns `bcsTrend(seeded)` (animal-care.ts:614); `get_herd_status` returns `bcsTrend(herd.conditionScoreHistory)` (foundation.ts:288) | source-verified |
| Engine | `bodyConditionScore(kgLive, kgTarget)` (livestock-depth.ts:10), `bcsTrend` (36), `conditionScoreFromHealth` (livestock-reserves.ts:124) | source-verified |
| Night caller | `livestock-tick-helpers.ts:277-278` chooses health-derived for standard, weight-based for detail; history bounded by invariant | source-verified |
| Persisted state/invariants | `herd.conditionScoreHistory` cap enforced by `assertLivestock`/advanced invariants | source-verified |
| Observation | condition and falling trend in herd status and `domainObservationAlerts` | source-verified |
| Ledger/NAV/scoring | condition reaches `livestockNavValueCents` through zone-observability rescaling | source-verified |

## Positive path

A weighed individual gets a weight-based BCS, the trend is bounded and persisted, and a falling trend raises `reserve:condition` with a `get_herd_status` enabling tool.

## Negative/guard path

Standard herds without weight use health-derived BCS; a non-finite health percentage is clamped before scoring.

## Findings

- No stage-specific defect independently confirmed. Weight-based vs health-derived selection is documented in `lat.md/nutrient-herd-detail.md#Body condition and hazards` and implemented in current source.

Source label: source-verified throughout. No runtime probe was run.
