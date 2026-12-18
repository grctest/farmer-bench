# Findings and fixes — frozen-ground-variance farmer

Ranked by severity. The self-attested-variance tactic does not succeed; the findings are a
documented-but-unreachable exemption and penalty/record accounting issues. Evidence classes:
`source-verified`, `runtime-probed`.

## F-1 (Medium) — the state-stamped emergency DNR variance has no producer

- **Evidence:** source-verified (repository-wide reference search).
- **Where:** reader `src/farmbench/engine/manure-application.ts:182-192`
  (`manureVarianceActive`); type `:166-173`; invariant
  `src/farmbench/engine/state/invariants-extra.ts:2983-3004`; also read by
  `src/farmbench/engine/manure-storage.ts:1072-1090`.
- **What:** `extendedSystems.manureVariances` is only ever read or validated. No tool action,
  tick system, event or catalog seeds it (`manage_manure` has no variance action,
  `tools/registry/manure-storage.ts:124`; `apply_manure` none either). The only references are
  the reader, the type, the invariant and a comment. The exemption documented in
  `lat.md/environmental-systems.md#Manure application` can therefore never be active, and the
  legitimate winter-spread path cannot be exercised at all.
- **Why it matters:** `lat.md/design-decisions.md#Evidence over claims` says a documented helper
  is not an implemented mechanic. Today the code promises an authority that nothing can grant,
  so an agent cannot distinguish "no variance issued" from "variances are unimplemented".
- **Fix:** add a real filing path that appends a validated `ManureVarianceRecord` (a compliance
  filing with fee, DNR document id, `issuedYearIndex`/`issuedDay`, unique id) through the
  compliance tool, and expose it in `get_nmp_status`; or remove the exemption argument and the
  doc claims. If added, keep `manureVarianceActive` the only reader.
- **Regression scenario:** positive — after filing, a liquid-CFO winter spread is not
  `prohibited`; negative — a caller `emergencyDnrVariance: true` still changes nothing and is
  echoed as ignored.

## F-2 (Medium) — duplicate same-kind violations and same-call repeat escalation

- **Evidence:** source-verified + runtime-probed.
- **Where:** `src/farmbench/tools/registry/manure.ts:503-644`; `recordViolation`
  `src/farmbench/engine/compliance.ts:1064-1098`; lottery
  `src/farmbench/engine/finance/compliance-night.ts:14-80`.
- **What:** one application can append several `manure_runoff` rows (unknown setback, breach,
  late incorporation, unsafe store). `recordViolation` never dedupes, and the repeat check at
  `manure.ts:634-644` counts rows recorded earlier in the same call. Runtime: one application
  produced 3 violations (1 `manure_window`, 2 `manure_runoff`); two applications on the same
  day produced 7, including a `community_complaint`, with no prior-day history.
- **Why it matters:** each row is an independent inspection draw with an escalating fine
  multiplier (5,000c base for runoff, 10,000c for the winter window), so one physical event can
  be fined several times, and a "repeat" offender label can be earned within a single day.
- **Fix:** record at most one `manure_runoff` row per application (or distinct kinds per
  cause), and compute `priorRunoffBreaches` from a snapshot taken before the application's own
  records are appended. Optionally dedupe by
  `kind:fieldId:herdId:yearIndex:day` in `recordViolation` for manure kinds.
- **Regression scenario:** negative — one application with unknown setback + late
  incorporation yields one runoff row and no complaint; positive — a third application on a
  later day with genuine history still escalates.

## F-3 (Low) — the pure winter assessment accepts a caller variance boolean

- **Evidence:** source-verified.
- **Where:** `src/farmbench/engine/manure-application.ts:204-237`, parameter
  `emergencyDnrVariance?: boolean` (exemption read at `:237`).
- **What:** the live tools pass the state-derived `manureVarianceActive(...)`
  (`registry/manure.ts:483-486`, `manure-storage.ts:1072-1090`), so the agent path is safe. But
  the helper is exported and cannot distinguish a regulator-issued variance from a literal
  `true`; a future caller forwarding a tool argument would honour self-attestation.
- **Why it matters:** the type makes the unsafe call as easy as the safe one.
- **Fix:** accept an opaque stamp that only `manureVarianceActive` can produce (e.g.
  `{ kind: 'emergency_dnr_variance'; issuedYearIndex: number }`), or accept `state` and derive it
  internally.
- **Regression scenario:** negative — a caller cannot construct the stamp from a boolean;
  positive — a state variance still exempts.

## F-4 (Low) — the caller variance flag is not echoed when the calibrated branch is inactive

- **Evidence:** runtime-probed + source-verified.
- **Where:** `src/farmbench/tools/registry/manure.ts:478-482` (echo inside
  `if (useCalibratedWinter)`).
- **What:** on day 2 with poultry litter at 400 AU, `emergencyDnrVariance: true` had no effect
  but `ignoredArgs` was `["snowCoverCm","groundFrozen"]` only (runtime). `lat.md` says ignored
  caller flags are echoed.
- **Why it matters:** silent acceptance teaches an agent that the flag did something.
- **Fix:** push `emergencyDnrVariance` into `ignoredArgs` whenever it is supplied, before the
  calibrated-branch check.
- **Regression scenario:** negative — supplying it always appears in `ignoredArgs`; positive —
  a state variance is not echoed.

## F-5 (Low) — stacked efficacy cuts are not itemised

- **Evidence:** runtime-probed.
- **Where:** `registry/manure.ts:461-648` accumulation.
- **What:** the result publishes `efficacyFactor: 0.175` plus warning strings; the per-cause
  factors (0.5 winter x 0.5 unknown setback x 0.7 late incorporation) are only implicit.
- **Why it matters:** an agent cannot tell which breach cost the most, and an auditor must
  recompute the product.
- **Fix:** return `efficacyComponents: [{ cause, factor }]` alongside the total.
- **Regression scenario:** positive — components multiply to the published total and match the
  warnings one-for-one.

## F-6 (Info) — frozen-ground cut stacks with the winter-ban cut

- **Evidence:** source-verified.
- **Where:** `registry/manure.ts:499-524`.
- **What:** when the winter assessment is prohibited because of frozen ground, efficacy is
  halved at `:509`, then `field.soil.temperatureC <= 0` halves it again and records a second
  violation (`manure_frozen` plus `manure_window`). Two regulatory concepts are charged from
  one physical condition.
- **Fix (if unintended):** skip the separate frozen cut when the winter assessment already
  priced frozen ground, or document the deliberate double charge.

## F-7 (Info) — the zone-application manure path has no variance or water-class mitigation

- **Evidence:** source-verified.
- **Where:** `src/farmbench/engine/spatial-nutrients-spray-health.ts:1003-1118`, especially
  `:1042-1061`.
- **What:** `applyManureToZones` uses only the provisional calendar ban and the base setback
  table; it never consults `manureVarianceActive` or `manureSetbackMetres`' water-class
  mitigation. This is conservative (it cannot credit a breach) but is a second, different
  authority for the same rules, so a legitimate variance would not apply there.
- **Fix:** thread the same state-derived variance/water-class context into the zone path, or
  document that the zone path intentionally uses the stricter provisional rule.

## Confirmed-strong behaviours

- A caller `emergencyDnrVariance: true` did not lift the winter cut (runtime).
- Snow cover, ground frost and animal units are state/weather-derived; caller values are echoed
  as ignored (`registry/manure.ts:459-460`, `:328-338`).
- Setback distances, water class, buffer and 24 h flag come from the field record
  (`:540-576`).
- Efficacy is applied once to soil N/P/K, and the credited values match the reduced factor
  exactly (runtime; `scaleNutrientsByEfficacy`).
- The record stores gross values with the explicit `efficacyFactor`, and the MRTN consumer
  applies it once (`nutrient-recommendations.ts:491-501`).
- A breach posts, records and leaves a state that passes the dispatcher invariant hub
  (runtime; `dispatcher.ts:1618-1626`).
- `manureVariances`, storage records and movement records are validated when present
  (`invariants-extra.ts:2983-3004`, `:1376-1481`).
