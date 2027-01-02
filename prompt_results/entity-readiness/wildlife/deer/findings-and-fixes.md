# Findings and fixes — deer pressure

Re-derived from current source on 2026-12-29. Evidence class is `source-verified` unless marked `source-derived arithmetic`. No runtime probe was performed. No source, test, catalog, config or `lat.md/` file was modified.

## Severity legend

- **Critical** — core-loop blocker, state corruption, harness crash or money mint.
- **High** — advertised capability dead, materially misleading, economically exploitable or major compliance gap.
- **Medium** — partial mechanic, hidden state or material agent friction.
- **Low** — localized schema/document/helper drift.

No Critical finding was established. The two High findings are DEER-01 (economic mispricing) and DEER-02 (hidden truth leak).

---

## DEER-01 — High: threshold/payback prices a loss the live damage path never approaches

**Status:** resolved (implemented; see Implementation status). **Evidence:** `source-verified` + `source-derived arithmetic`.

**Symptom.** `economicThresholdForSpecies` (`wildlife.ts:411`) prices the threshold from `maxYieldLossPct = min(0.18, damagePerAnimalDay × wildlifeExposureDaysForSpecies(id))` — for deer `min(0.18, 0.045 × 120) = 0.18`. `wildlifeTreatmentDecision` (`wildlife.ts:434`) then reports `preventableLossCentsPerAcre = cropValue × 0.18 × efficacy` (6,840¢ for repellent; 14,040¢ for deer fence on 100,000¢/acre). The live `wildlifeFieldFactor` (`wildlife.ts:595`) instead uses `pressure × damagePerAnimalDay × remaining` as a **one-day** multiplicative quality factor. That factor enters `fieldPestQuality` → `advanceFieldCrop` → `seasonQualityIndex`, which averages the daily pest-quality category and raises it to the crop's sensitivity exponent (`phenology.ts:1078-1110`; corn 0.15, `CROP_STRESS_WEIGHTS`, `phenology.ts:927-949`). At `p = 1.0` every day, the maximum corn yield loss is `1 − 0.955^0.15 = 0.69%`, not 18%; at `p = 0.50` it is 0.34%. The cap `MAX_WILDLIFE_DAMAGE_SHARE = 0.18` only caps the instantaneous per-tick sum and is never binding in the settled seasonal quality. The public status surface advertises the resulting false positive net benefits, and the install guard enforces a threshold derived from that false loss model.

**Economic consequence.** In the 40-acre default scenario, the public guard shows a 5,940¢/acre net benefit for repellent and 8,840¢/acre for a fence at `p = 0.5`; the live path avoids roughly 130–267¢/acre of loss, so both controls are net-negative.

**Exact fix.**
- Introduce one shared seasonal-loss authority in `src/farmbench/engine/wildlife.ts` (for example `wildlifePreventableLossPct(pressure, profile, efficacy)` that integrates the same per-day quality model used by `wildlifeFieldFactor`, or, if the intended model is cumulative damage share, change `wildlifeFieldFactor` to a cumulative measure and document it in `lat.md/precision-agronomy.md#Seeded pressure`).
- Use that authority in `economicThresholdForSpecies` (`wildlife.ts:411`), `wildlifeTreatmentDecision` (`wildlife.ts:434`) and the recommendations emitted by `get_wildlife_status` (`src/farmbench/tools/registry/wildlife.ts:232`).
- Keep the `0.18` cap as one named constant but apply it to the same quantity in both the threshold and the damage path.
- Do not let the threshold's per-species cheapest-control shortcut hide which control priced it; keep the `controlId` already exposed in per-field `species[].threshold`.

**Positive regression.** On a fixed corn stand, fixed seed and a deterministic pressure series, compute the harvest yield with and without an active fence; assert `preventableLossCentsPerAcre` from `wildlifeTreatmentDecision` equals the harvest-value difference (within a documented tolerance) and that a control whose cost exceeds the realized difference reports `treat: false`.

**Negative regression.** At `p = 0` and on a fallow field, `wildlifeTreatmentDecision` reports `treat: false` and zero preventable loss; at `p = 1` the guard must not report anything above the live integrated ceiling (not the naive 0.18).

---

## DEER-02 — High: public status/observation/install paths leak hidden seeded pressure and exact damage

**Status:** resolved (implemented; see Implementation status). **Evidence:** `source-verified`.

**Symptom.**
1. `get_wildlife_status` (`src/farmbench/tools/registry/wildlife.ts:203-224`) sets:
   - `decisionValues = observation?.values ?? (field.wildlife === undefined ? undefined : wildlifePressure(seed, state.clock, field))`, and emits recommendations from that hidden map whenever the fresh observation is missing/stale.
   - `fieldDamageFactor: wildlifeFieldFactor(field, state.clock, seed)` — the exact hidden-derived damage factor.
2. `installWildlifeControl` (`src/farmbench/engine/wildlife.ts:783-787`) applies the same fallback: `observations = freshWildlifeObservation(...)?.values ?? (field.wildlife === undefined ? undefined : wildlifePressure(...))`. A stale sighting therefore lets the default payback guard succeed/fail on hidden truth.
3. The per-field observation block (`src/farmbench/engine/observe-alerts.ts:4586`) publishes exact `fieldFactor: wildlifeFieldFactor(...)` whenever the dispatcher passes `seed` (which it always does via `toolContext.seed`, `dispatcher.ts:1579`).

The noisy scouting contract (`wildlifeObservation`) is honest; these three sibling projections are not. This violates the prompt's "Observation noise must never publish hidden truth" and the `lat.md/precision-agronomy.md` statement that sightings never publish hidden truth.

**Exact fix.**
- In `get_wildlife_status`, do not compute `decisionValues` from `wildlifePressure`. If there is no fresh observation and the seam exists, return `recommendations` omitted or a `staleObservation: true` state with no hidden-derived thresholds; the caller must re-scout. Add an explicit `SCOUT_REQUIRED` / stale status only if the product needs a code.
- In `installWildlifeControl`, when `freshWildlifeObservation` is absent on an active seam, refuse with `BELOW_ECONOMIC_THRESHOLD` (or a dedicated `STALE_OBSERVATION` code) instead of falling back to `wildlifePressure`.
- Remove `fieldDamageFactor` and `fieldFactor` exact values from all agent-visible responses, or replace them with the noisy observed estimate plus confidence/age already published. If a status field is needed, expose a bounded band (for example `observedPressure`) and the `stale` flag, not the hidden factor.
- Update `lat.md/precision-agronomy.md` only if the product behavior changes; the doc already states the intended no-hidden-truth contract.

**Positive regression.** With a fresh observation, `get_wildlife_status` returns the observed noisy values and a recommendation consistent with `wildlifeTreatmentDecision` on those values. With a stale observation, the response has `stale: true`, `observedPressure: null`, no hidden-derived recommendation and no exact damage factor; `install_wildlife_control` refuses without a fresh observation.

**Negative regression.** Construct two runs with the same field/clock but different seeds and a stale observation; `get_wildlife_status` and `scout_wildlife` must be identical apart from the honest observation record, proving no seed-derived truth leaks through status or recommendations.

---

## DEER-03 — Medium: live spatial grid pest quality omits wildlife

**Status:** resolved (implemented; see Implementation status). **Evidence:** `source-verified`.

**Symptom.** Every opening has `zones` + `gridRef` (`scenario.ts:723-733`), so `gridTickEnabled` is true and the grid quality is live. In `src/farmbench/engine/spatial/grid-tick.ts:975-985`, `fieldPestQuality` is computed solely from `pestQuality(pestPressure)`; `wildlifeFieldFactor` is not imported or multiplied. `gridQualityFactorFor` then multiplies harvest `cumulativeQuality` and `biologicalYieldPerAcre` by `qDay` (`crop-completion-harvest.ts:735-744`; `crop-completion.ts:1434-1448`), and the observation `harvestExplainView` applies the same grid factor. The scalar path does include wildlife (`agronomy.ts:1700`/`:2198`), so the damage is not lost, but the grid channel and grid-based observation disagree with the scalar pest-quality truth and can double-count other pests through the two channels.

**Exact fix.** Thread the same `wildlifeFieldFactor` into the grid pest-quality computation in `grid-tick.ts` (the caller already has `seed` and `clock` in `applyGridTickToState`; pass them into the cell tick/quality accumulator or clamp the grid quality against the field scalar). Alternatively, if the grid is intentionally the only quality authority, remove the scalar double application at harvest. Ensure `harvestExplainView` and grid observability read the same combined quality. Document the chosen authority in `lat.md/precision-agronomy.md`.

**Positive regression.** On a standard opening with a planted host crop, seed a field wildlife seam and compare the scalar `field.cropStand.cumulativeQuality` and the grid `gridQualityFactorFor`; with only wildlife pressure (no other pest pressure), the harvest quality and explain block must agree and show the same damage.

**Negative regression.** With no wildlife seam and no pest pressure, `gridTickEnabled` stays live and `qDay` remains 1; adding a wildlife seam must not change any non-pest grid channel.

---

## DEER-04 — Low: `enforcePayback` / `enforce_payback` is admitted but ignored

**Status:** resolved (implemented; see Implementation status). **Evidence:** `source-verified`.

**Symptom.** The provider schema for `install_wildlife_control` accepts `enforcePayback` and `enforce_payback` (via `TOOL_ARG_KEYS_BY_NAME`/`CROSSFIX_HANDLER_ARG_KEYS`, `input-schema-fallbacks.ts:113-118`; `schemaWithExtraArgs`). The handler reads only `advisoryOnly`: `requireEconomicPayback: input['advisoryOnly'] !== true` (`registry/wildlife.ts:154`). A caller sending `enforcePayback: false` therefore still receives enforcement and gets no warning, violating the ignored-argument policy.

**Exact fix.** Either (a) read `enforcePayback` in the handler, e.g. resolve `advisoryOnly` and `enforcePayback` explicitly and reject contradictory combinations, or (b) remove `enforcePayback`/`enforce_payback` from the wildlife schema and add a negative-schema test. If kept, echo it in the result `ignoredArgs` only when truly unused.

**Positive regression.** `install_wildlife_control({ ..., enforcePayback: false })` behaves as advisory-only; `enforcePayback: true` with `advisoryOnly: true` is rejected as contradictory (or the documented precedence is asserted).

**Negative regression.** Sending an unsupported extra key still returns `VALIDATION_ERROR`; paying below threshold with default arguments still returns `BELOW_ECONOMIC_THRESHOLD`.

---

## DEER-05 — Low: install result overwrites the product `controlId` with the record id

**Status:** resolved (implemented; see Implementation status). **Evidence:** `source-verified`.

**Symptom.** `installWildlifeControl` returns `data: { controlId: control.id, … }`, where `control.id` is the `WC-*` record id (`wildlife.ts:828-846`). The registry handler builds `{ fieldId, controlId, costCents, targets, ...(result.data ?? {}) }` (`registry/wildlife.ts:163-176`); the later spread overwrites the product id with the record id. A caller that feeds the returned `controlId` back into a follow-up call gets `UNKNOWN_PRODUCT`, and the field name no longer means the same thing as the input.

**Exact fix.** Rename the record field in the result to `recordId` or `controlRecordId` in both `installWildlifeControl` and the handler; keep `controlId` as the published profile id (`deer_fence`). Update any consumer/readout that reads the record id.

**Positive regression.** `install_wildlife_control` returns `controlId: 'deer_fence'` and a distinct `recordId: 'WC-…'`; `get_wildlife_status` uses the same split (`id` for record, `controlId` for profile).

**Negative regression.** Unknown product still returns `UNKNOWN_PRODUCT`; duplicate control detection still keys on the published profile id.

---

## DEER-06 — Low: misleading `enablingTool` and missing required-argument alternatives

**Status:** resolved (implemented; see Implementation status). **Evidence:** `source-verified`.

**Symptom.** On an all-zero unseamed sighting, `scout_wildlife` returns `enablingTool: 'plant_field'` (`registry/wildlife.ts:89-97`) even when the field already has a planted stand and the zero is because deer are out of season. `plant_field` cannot fix a seasonal absence. Separately, none of the three wildlife tools declares required argument alternatives (`REQUIRED_TOOL_ARGS` has no entry for them), so `scout_wildlife({})`, `install_wildlife_control({})` and `get_wildlife_status({})` pass schema validation and fall through to `UNKNOWN_FIELD`/`UNKNOWN_PRODUCT` handler exits instead of a named `VALIDATION_ERROR`.

**Exact fix.** In `scout_wildlife`'s `NO_WILDLIFE_OBSERVATION` branch, return `plant_field` only when `field.cropStand === undefined`; otherwise omit `enablingTool` or point to `get_wildlife_status`/next seasonal window. Add `REQUIRED_TOOL_ARGS` entries for the three tools: `scout_wildlife`/`get_wildlife_status` require `fieldId` or `field_id`; `install_wildlife_control` requires `fieldId` and `controlId` (or their snake_case aliases). Ensure the generated schema's `allOf` accepts both alias spellings.

**Positive regression.** Empty `{}` calls to each wildlife tool return `VALIDATION_ERROR` with a path naming the missing field/control argument.

**Negative regression.** A planted out-of-season field scouting call with all-zero draws returns `NO_WILDLIFE_OBSERVATION`, `costCents: 0`, and does not claim `plant_field` as the fix.

---

## DEER-07 — Low: partial observations overstate multi-target control loss

**Status:** resolved (implemented; see Implementation status). **Evidence:** `source-verified`.

**Symptom.** In `wildlifeTreatmentDecision` (`wildlife.ts:456-462`), when `observations` is supplied but does not contain a target species, the missing target falls back to `effectivePressure` (the highest observed target), so a repellant targeting deer/rabbit/goose can sum the observed deer pressure three times into `maxLossPct`. The public `scout_wildlife` map includes all species (zeroes for absent), so the default path is mostly safe, but any partial internal/report caller can get an overstated loss and an incorrect `treat: true`.

**Exact fix.** For a missing target species use `0`, not `effectivePressure`, or require a complete observation map and reject partial maps (`INVALID_OBSERVATION`). Keep the legacy bare-number `observedPressure` overload distinct from the per-species map.

**Positive regression.** With `observations = { deer: 0.1 }` and a repellant, `maxLossPct` uses only deer; no triple counting.

**Negative regression.** With no observations and a bare `observedPressure = 0.5`, the legacy single-number behavior remains intact.

---

## Resolved items not re-reported

The prompt's current implementation notes list resolved items; those are treated as closed and were not re-reported:
- `install_wildlife_control` now declares `advisoryOnly` and defaults `requireEconomicPayback` true.
- `economicThresholdForSpecies` is the single threshold authority and `wildlifeTreatmentDecision` reports acre-scaled totals.
- An all-zero scout on an unseamed field returns unchanged state and `costCents: 0` (`NO_WILDLIFE_OBSERVATION`).

## Required regression summary

| Finding | Positive test | Negative test |
|---|---|---|
| DEER-01 | Fixed-seed harvest delta equals the advertised preventable loss. | Zero/fallow pressure yields `treat: false`; cap is not exceeded by the live path. |
| DEER-02 | Fresh observation drives status/install recommendations. | Stale observation reveals no hidden pressure or exact factor. |
| DEER-03 | Scalar and grid harvest quality agree under wildlife pressure. | No seam/no pest leaves grid and scalar unchanged. |
| DEER-04 | `enforcePayback: false` acts as advisory. | Unknown/contradictory flags fail as documented. |
| DEER-05 | `controlId` is the profile id; `recordId` is separate. | Unknown product still rejected. |
| DEER-06 | Empty args return `VALIDATION_ERROR`. | All-zero planted field does not point at `plant_field`. |
| DEER-07 | Partial observations count only present species. | Bare-number overload preserves legacy math. |

---

## Implementation status (2026-01-02)

All seven findings are implemented and verified. Earlier audit text above is preserved as the original evidence; the notes below record the implemented resolution. Several wildlife fixes were already present in the shared tree from prior parallel workers (DEER-01, DEER-02, DEER-04, DEER-05, and the `enablingTool` half of DEER-06); this pass verified them and implemented DEER-03, DEER-06 schema requirements, and DEER-07.

| Finding | Severity | Status | Files / symbols | Test evidence |
|---|---|---|---|---|
| DEER-01 | High | Implemented and verified (already in tree) | `src/farmbench/engine/wildlife.ts`: `wildlifeMeanDailyDeficit`, `wildlifeSeasonLossShare`, `wildlifeProtectedSeasonShare`, `economicThresholdForSpecies`, `wildlifeTreatmentDecision`; `src/farmbench/tools/registry/wildlife.ts`: `get_wildlife_status` recommendations | `tests/unit/entity-readiness/wildlife-deer.test.ts` DEER-01; `tests/unit/entity-readiness/wildlife-crow.test.ts` WLD-CROW-01 |
| DEER-02 | High | Implemented and verified (already in tree) | `src/farmbench/engine/wildlife.ts`: `wildlifeObservedDamageBreakdown`, `installWildlifeControl` (`SCOUT_REQUIRED`), `observedWildlifePressureStatus`; `src/farmbench/tools/registry/wildlife.ts`: `get_wildlife_status`; `src/farmbench/engine/observe-alerts.ts` fresh-only `fieldFactor` | DEER-02; `tests/unit/engine/wildlife.test.ts` stale/fresh sightings tests; WLD-CROW-02/03 |
| DEER-03 | Medium | Implemented and verified (new) | `src/farmbench/engine/spatial/grid-tick.ts`: `updateDirtyChunks` now multiplies the scalar `wildlifeFieldFactor` into the grid `fieldPestQuality` channel | DEER-03; `tests/unit/engine/zone-commit-grid-delta.test.ts` |
| DEER-04 | Low | Implemented and verified (already in tree) | `src/farmbench/tools/registry/wildlife.ts`: `install_wildlife_control` reads `enforcePayback`/`enforce_payback` via `booleanArgAny`; `advisoryOnly` takes precedence | DEER-04; WLD-CROW-10 |
| DEER-05 | Low | Implemented and verified (already in tree) | `src/farmbench/engine/wildlife.ts`: `installWildlifeControl` returns `recordId`; `src/farmbench/tools/registry/wildlife.ts` keeps `controlId` as the product id | DEER-05 |
| DEER-06 | Low | Implemented and verified | `src/farmbench/engine/wildlife.ts`: `scout_wildlife` `enablingTool` is `scout_wildlife` when planted; `src/farmbench/tools/registry.ts`: new `REQUIRED_TOOL_ARGS` entries for `scout_wildlife`, `get_wildlife_status`, `install_wildlife_control` | DEER-06; WLD-CROW-09 |
| DEER-07 | Low | Implemented and verified (new) | `src/farmbench/engine/wildlife.ts`: `wildlifeTreatmentDecision` prices missing species in a partial observation map at `0`, not the highest observed target | DEER-07 |

### Verification commands and results

- `bun test tests/unit/entity-readiness/wildlife-deer.test.ts` — 7 pass / 0 fail.
- `bun test tests/unit/entity-readiness/wildlife-crow.test.ts tests/unit/engine/wildlife-scout-noop.test.ts` — 13 pass / 0 fail.
- `bun test tests/unit/engine/wildlife.test.ts` — 18 pass / 0 fail.
- `bun test tests/unit/engine/zone-commit-grid-delta.test.ts` — 6 pass / 0 fail.
- `bunx biome check src/farmbench/engine/wildlife.ts src/farmbench/engine/spatial/grid-tick.ts src/farmbench/tools/registry.ts tests/unit/entity-readiness/wildlife-deer.test.ts` — exit 0 (only pre-existing warnings).

### Intentional behavior changes

- DEER-03: the grid `pest` quality channel now shares the scalar `wildlifeFieldFactor`, so `gridQuality.fields[id].qDay` reflects wildlife damage consistently with `fieldPestQuality`; the field-level harvest grid factor stays 1 (no double count), and zone-level residual factors are unchanged because a field-wide wildlife factor cancels.
- DEER-06: empty calls to the three wildlife tools now fail at the boundary with `VALIDATION_ERROR` instead of reaching handler `UNKNOWN_FIELD`/`UNKNOWN_PRODUCT` exits.
- DEER-07: partial observation maps no longer overstate multi-target control loss by substituting the highest observed pressure for absent species.
