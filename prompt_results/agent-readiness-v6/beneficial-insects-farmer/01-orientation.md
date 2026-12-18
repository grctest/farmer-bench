# Stage 1 — Orientation

**Verdict: Fully functional (observability only).** A correct agent can discover target pest
guilds, field pressure, active releases, remaining persistence and the next enabling tool from
public reads. No hidden constant is required to start; nothing here was runtime-probed.

Context (recorded, not run): seed `'1'`, ruleset `realism_v1`, opening `standard`, horizon 365
days / 1,460 ticks. All rows are **source-verified** unless marked otherwise.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Exposed — public reads exist | `get_observation` (`observe.ts#buildObservation`), `scout_field` (`field-work.ts:17.5`), `get_field_status` (`observability.ts`), `manage_greenhouse action=status` (`greenhouse.ts:215-277`) | source-verified | Pass |
| Target guilds discoverable | `catalogues.beneficials[].targetPestIds` from `BENEFICIAL_PROFILES` (`observe.ts:364-371`) | source-verified | Pass |
| Field pressure discoverable | `scout_field` publishes observed pest/weed/disease pressure (`field-work.ts:778-799`) and `pestPressureComponents` seeds it (`agronomy.ts:889+`) | source-verified | Pass |
| Active releases + persistence | `activeBeneficialReleaseView` returns `id`, `beneficialId`, `targetPestIds`, `daysRemaining`, `suppression`, `enablingTool` (`beneficials.ts:246-275`); reached via `field-work.ts:994` and `observe-alerts.ts:3900` | source-verified | Pass |
| Next enabling tool | `enablingTool: 'release_beneficials'` on each release view and catalogue; expiry alert carries the same (`observe-alerts.ts:1146-1158`); greenhouse status publishes `nextTool` (`greenhouse.ts:243-252`) | source-verified | Pass |
| Reachable — no hidden prerequisite | `release_beneficials` has no `available`/`prerequisite` predicate; `scout_field` is phase `'*'`, observation tools phase `'*'` | source-verified | Pass |
| Phase/horizon disclosed | 365-day cap on `untilDay` is in state (`beneficials.ts:183`) and invariants (`invariants-extra.ts:504-513`) | source-verified | Pass |

## Complete trace

| Trace element | Reading |
| --- | --- |
| Tool / exact schema | `get_observation` (generated, broad validation keys), `scout_field` (`field-work.ts`, order 17.5, phase `'*'`), `manage_greenhouse` with `action=status` (phase `'M/A/E'`). Fallback keys for `release_beneficials` are `['action','beneficialId','beneficial_id','fieldId','field_id','lotId','lot_id']` (`input-schema-fallbacks.json`); `manage_greenhouse` adds `beneficial`, `mode`, `setpointC`, `targetHumidityPct`, `verb`. |
| Registration / availability predicate | `TOOL_REGISTRY` (`registry.ts:844-905`), `providerVisibleTools` (`:968-970`), `availableToolsForState` (`:1054-1088`); no state predicate excludes these reads. `exportToolSchemas` (`:1157-1217`) emits their closed input schemas. |
| Handler | `scout_field` invoke (`field-work.ts:705-1030`); `manage_greenhouse` `status` branch (`greenhouse.ts:215-277`); `get_observation` → `buildObservation` (`observe.ts`). |
| Engine mutation | none in this stage; `scout_field` writes a bounded `scoutingHistory` entry only. |
| Scheduler / Night caller | none for these reads; `beneficialExpiryAlerts` is fanned in by `observe-views.ts:5051` into the observation tail; `advanceGreenhouseNight` is live in `createLaborSystem` (`labor-system.ts:544`). |
| Persisted state / invariants | `FieldState.beneficials?: readonly BeneficialRelease[]` (`state/field-state.ts`); capped active count, globally unique ids, `releasedDay ≤ untilDay ≤ 365` (`invariants-extra.ts:485-513`). Greenhouse `beneficialReleases` bounded 0..6 and matched to record length (`invariants-extra.ts:1157-1168`). |
| Observation / alert | `catalogues.beneficials` + `maxActivePerField` (`observe.ts:363-374`); per-field `beneficialReleases` (`observe-alerts.ts:3900`); expiry alerts at ≤3 days (`observe-alerts.ts:1146-1158`, fanned in `:5051`); greenhouse humidity/fault/pest/scout alerts (`greenhouse-climate.ts#greenhouseAlerts:706-764`). |
| Ledger / NAV settlement | none (read-only). |
| Exact source symbols | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/beneficials.ts#activeBeneficialReleaseView`, `src/farmbench/engine/observe-alerts.ts#beneficialExpiryAlerts`, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries`. |

## What source proves

- The static profile authority and the active-record view are the same module
  (`beneficials.ts`), so the agent's catalogue and the settlement factor share one source.
- `daysRemaining = release.untilDay - clock.day + 1` (`beneficials.ts:267`) gives a live
  persistence read, and the shared active predicate means an expired release is never advertised.
- The expiry alert's `enablingTool` is `release_beneficials` even when a field is at the six-release
  cap; at the cap that tool returns `RECORD_CAP_EXCEEDED`. This is a minor recoverability friction
  (no count/cap/expiry in the refusal data), folded into BI-02/BI-07 scope rather than a separate
  finding here.

## Negative / guard checks

- Empty or invalid `release_beneficials` call fails at the boundary with `VALIDATION_ERROR`
  naming `fieldId`/`field_id` or `beneficialId`/`beneficial_id` because
  `REQUIRED_TOOL_ARGS.release_beneficials` declares those alternatives (`registry.ts:563-566`,
  `withRequiredArgs:738-786`, `validateToolArgs:252-327`).
- Unknown field/product, no crop, incompatible beneficial, cap, insufficient inventory/funds and
  same-day duplicate are all registered codes; none degrades to `HARNESS_ERROR` **except** the
  post-close path reported as BI-03.
