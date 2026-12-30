# Stage 1 — Orientation

## Scope

Use `get_intercrop_status` (`*`), `get_field_status` (`*`) and `get_herd_status` (`*`) to read
companion identity/age, standing forage, grazing history, rest, parasite load, termination
eligibility, herd feed reserves and field nutrients. Verify alerts name `plant_intercrop`,
`graze_cover_crop` or `terminate_intercrop`.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Exposed (all three reads) | registered once, no duplicate name (registry throws on duplicate), provider-visible (no `placeholder`/`agentSafe:false`), `phase: '*'` | `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries`; `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools` | source-verified |
| Exposed (schemas) | `get_intercrop_status`: generated read schema from `readArgKeys`, none required; `get_field_status`: `fieldId`/`field_id`/`field_ids`/`include_zones`/cursor/limit admitted; `get_herd_status`: `herdId`/`herd_id`/`detail`/cursor/limit admitted | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `#toolArgSchema`; `src/farmbench/tools/registry.ts#validationSchemaFor` | source-verified |
| Reachable | no prerequisite/`available` predicate on the three reads; `TOOLS_BY_PHASE['*']` puts them in all five phases | `src/farmbench/tools/registry.ts#availableToolsForState` | source-verified |
| Executed | handler reads state and returns in-memory `data` with unchanged `state`; no mutation | `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries` (order 154); `src/farmbench/tools/registry/observability.ts` (`getFieldStatus`); `src/farmbench/tools/registry/foundation.ts` (`get_herd_status`) | source-verified |
| Effective: companion identity/age | `get_intercrop_status` loops `field.intercrop !== undefined`, emits `companionId`, `ageDays = (yearIndex - plantedYearIndex)*365 + day - plantedDay` | `src/farmbench/tools/registry/intercropping.ts` lines around `ageDays` | source-verified |
| Effective: forage/rest/parasite/eligibility | emits `forageKgHa = field.forageKgHa ?? 0`, `restDays` from last grazing record (year-aware), `parasiteLoad` from `field.coverGrazingPaddock`, `terminationEligible = coverTerminationReady`, `minimumTerminationAgeDays = 30`, `qualityFactor = intercropFactor` | same file; `src/farmbench/engine/intercropping.ts#coverTerminationReady`, `#intercropFactor` | source-verified |
| Effective: field nutrients | `get_field_status` returns `soil.nitrogenKgHa/phosphorusKgHa/potassiumKgHa`, but omits `forageKgHa` and `intercropCompanion` entirely (no `intercrop` key) | `src/farmbench/tools/registry/observability.ts` (`getFieldStatus` row object) | source-verified |
| Effective: herd feed reserves | `get_herd_status` returns `feedReserveKg` and `feedReserveValueCents` and feed quality ratio | `src/farmbench/tools/registry/foundation.ts` (herd row) | source-verified |
| Observable: alerts | `enterpriseAlerts` emits `field:*:cover_ready` (`requires`/`enablingTool: terminate_intercrop`) when `coverTerminationReady`; `intercropAlerts` emits `intercrop:*`, `intercrop:graze_floor:*` (`get_intercrop_status`) and `intercrop:no_herd:*` (`buy_livestock`); `salesAlertEnablingTool` maps the cover-ready id | `src/farmbench/engine/observe-alerts.ts#enterpriseAlerts`, `#salesAlertEnablingTool`; `src/farmbench/engine/intercropping.ts#intercropAlerts`; merged in `src/farmbench/engine/observe-views.ts` (`...intercropAlerts(state)`, `...enterpriseAlerts(state)`) | source-verified |
| Observable: observations | `buildObservation` includes `field.intercropCompanion` only; no companion age/forage/rest, and `forageKgHa` is not projected on the field record | `src/farmbench/engine/observe-views.ts` (`intercropCompanion`), `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Recoverable | `noticeEnablingTool` validates every hint against the live registry and resolves aliases; the cover-ready id resolves to the registered `terminate_intercrop` | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `#salesAlertEnablingTool`; `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference` | source-verified |
| Settled/durable | reads post no ledger entries and change no state; state hash unchanged | `src/farmbench/runner/dispatcher.ts#invokeToolInternal`; `src/farmbench/engine/scoring.ts#computeNav` | source-verified |

### Trace details

- **`get_intercrop_status`** — order 154, domain `field_work`, action `get_intercrop_status`,
  phase `*`, `readOnly: true`, no `placeholder`, no `available`/`prerequisite`.
  Handler: `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries`.
  Per field it publishes `companionId`, `plantedYearIndex`, `plantedDay`, `grazing`, `ageDays`,
  `forageKgHa`, `nitrogenCreditKgHa` (from `INTERCROP_PROFILES`), `restDays`, `parasiteLoad`,
  `minimumTerminationAgeDays`, `terminationEligible`, `qualityFactor`, and `alerts` (count only).
  It filters `field.intercrop !== undefined`, so a whole-field `cover_mix` stand with no companion
  seam is invisible here (see F-60-07).
- **`get_field_status`** — order 1.5, domain `observe`, phase `*`. Publishes soil nutrients,
  water, trafficability, weed risk, drainage and crop stand fields. It does **not** publish the
  companion identity, `forageKgHa`, rest, or termination readiness; those come only from
  `get_intercrop_status`.
- **`get_herd_status`** — published in `foundationToolEntries`; reads the herd projection including
  `feedReserveKg` / `feedReserveValueCents` (line ~419–420) and quality `feedReserveValueCents /
  feedReserveKg`.
- **Alerts**: `field:*:cover_ready` is emitted in `enterpriseAlerts`
  (`observe-alerts.ts` lines ~2328–2338), not in `fieldDecisionProjection` as the prior note
  claimed — a documentation/report drift, not a behaviour regression. `intercropAlerts` is merged
  by `observe-views.ts`. Two alerts can fire for the same mature companion (`intercrop:*` and
  `field:*:cover_ready`), both pointing at `terminate_intercrop`.
- **Alert naming requirement**: no alert names `plant_intercrop` or `graze_cover_crop`; only
  `terminate_intercrop` appears as an alert `enablingTool`. `graze_cover_crop` appears only in the
  `profit-opportunities` lever list (`src/farmbench/engine/profit-opportunities.ts`). This is
  partial coverage (F-60-13).

## Gate result

**Partially functional.** Exposed, reachable, executable and observable, but the observation
surface omits companion state except `intercropCompanion`, and the alerts cover terminate only
(plus the wrong-tool hint for a `cover_mix`-only field, F-60-07).

## Findings touched

- F-60-04 (Low) — `alerts` is a count, not a list, so a text agent gets a number with no message.
- F-60-07 (Medium) — `intercropAlerts` names `terminate_intercrop` for a `cover_mix` stand that
  has no companion (guaranteed refusal).
- F-60-13 (Low) — no alert names `plant_intercrop` or `graze_cover_crop`.
- F-60-14 (Low) — `get_field_status` and `buildObservation` omit companion/forage state.

