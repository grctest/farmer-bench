# Findings and fixes — vole pressure

Re-derived from current source on 2026-12-30. Evidence class is `source-verified` unless marked `source-derived arithmetic`. No runtime probe was performed. No source, test, catalog, config or `lat.md/` file was modified.

## Severity legend

- **Critical** — core-loop blocker, state corruption, harness crash or money mint.
- **High** — advertised capability dead, materially misleading, economically exploitable or major compliance gap.
- **Medium** — partial mechanic, hidden state or material agent friction.
- **Low** — localized schema/document/helper drift.

No Critical finding was established. The two High findings are VOLE-01 (economic mispricing) and VOLE-02 (hidden truth leak).

Already resolved in current source and intentionally not re-reported as open: `install_wildlife_control` declares `advisoryOnly` and defaults to payback enforcement; `economicThresholdForSpecies` is the single threshold authority; `wildlifeTreatmentDecision` reports acre-scaled totals; an all-zero scout on an unseamed field returns unchanged state.

---

## VOLE-01 — High: threshold/payback prices an 18% loss the live per-day quality path never approaches

**Status:** open. **Evidence:** `source-verified` + `source-derived arithmetic`.

**Symptom.** `economicThresholdForSpecies` (`src/farmbench/engine/wildlife.ts:411`) sets `maxYieldLossPct = min(0.18, damagePerAnimalDay × wildlifeExposureDaysForSpecies('vole')) = min(0.18, 0.05 × 120) = 0.18`. `wildlifeTreatmentDecision` (`wildlife.ts:434`) reports `preventableLossCentsPerAcre = 100000 × 0.18 × efficacy` — 11,160¢/acre and `netBenefitCentsPerAcre = 9,760¢/acre` for `rodent_control` — and the cap makes those values **independent of observed pressure** for any pressure ≥ 0.03. The guard's `treat` therefore reduces to `pressure ≥ 0.125` with a large advertised benefit.

The live `wildlifeFieldFactor` (`wildlife.ts:595`) instead produces a one-day quality factor `1 − pressure × 0.05 × remaining`, which feeds `fieldPestQuality` → `advanceFieldCrop` → `seasonQualityIndex` (average of the daily pest category, raised to the crop sensitivity exponent: corn 0.15, soybean 0.22, potato 0.26, `phenology.ts:927`). At pressure 1.0 every day, the corn season factor is `0.95^0.15 = 0.9923` (0.77% yield loss); even with no control the 18% share is never approached. With `rodent_control`, the avoided loss at the absolute ceiling is ≈ 0.48% (~487¢/acre), below the 1,400¢/acre cost. Typical spring planting further reduces it because vole's band is days 0–149.

**Exact fix.**
- Introduce one seasonal-loss authority in `src/farmbench/engine/wildlife.ts` (e.g. `wildlifePreventableLossPct(pressure, profile, efficacy)`) that integrates the same per-day quality model `wildlifeFieldFactor` settles through (or convert `wildlifeFieldFactor` to a documented cumulative-loss model and keep the cap semantics identical).
- Use that authority in `economicThresholdForSpecies` (`wildlife.ts:411`), `wildlifeTreatmentDecision` (`wildlife.ts:434`), and the recommendations emitted by `get_wildlife_status` (`src/farmbench/tools/registry/wildlife.ts:226-270`).
- Define the `0.18` cap once and apply it to the same quantity in threshold and damage paths; do not let `damagePerAnimalDay × exposureDays` re-multiply a per-day rate into a season total.
- Update `lat.md/precision-agronomy.md#Vertebrate pests` calibration note if the model semantics change.

**Positive regression.** Fixed corn stand + seed + deterministic pressure series: compute harvest yield with and without an active `rodent_control`; assert `wildlifeTreatmentDecision(...).preventableLossCentsPerAcre` is within a documented tolerance of the harvest-value difference, and that a control whose cost exceeds the realized difference reports `treat: false`.

**Negative regression.** At pressure 0 on a fallow field, `treat` is false with zero preventable loss; at pressure 1.0 the guard never reports more preventable loss than the live path can realize.

---

## VOLE-02 — High: public status/observation/install surface leaks hidden seeded pressure and an exact damage factor

**Status:** open. **Evidence:** `source-verified`.

**Symptom.**
1. `get_wildlife_status` (`src/farmbench/tools/registry/wildlife.ts:204-224`) sets `decisionValues = observation?.values ?? (field.wildlife === undefined ? undefined : wildlifePressure(seed, state.clock, field))` and emits per-control recommendations from that hidden map whenever no fresh observation exists; it also returns `fieldDamageFactor: wildlifeFieldFactor(field, state.clock, seed)` — the exact hidden-derived factor.
2. `installWildlifeControl` (`src/farmbench/engine/wildlife.ts:783-787`) falls back to `wildlifePressure(options.seed ?? 'farmbench', clock, field)` when the seam exists but the observation is absent or stale; the default payback guard then succeeds or fails on hidden truth.
3. The per-field observation block (`src/farmbench/engine/observe-alerts.ts` ~:4678) publishes exact `fieldFactor: wildlifeFieldFactor(field, state.clock, seed)` whenever the dispatcher passes a seed (always, via `toolContext.seed`, `dispatcher.ts`).

The noisy scouting value itself (`wildlifeObservation`) is honest, but these three sibling projections violate "observation noise must never publish hidden truth" and the `lat.md/precision-agronomy.md` statement that sightings never publish hidden truth.

**Exact fix.**
- In `get_wildlife_status`, stop deriving `decisionValues` from `wildlifePressure`. If the seam exists and there is no fresh observation, omit `recommendations` (or return an explicit `staleObservation: true` with no hidden-derived thresholds) and require a re-scout.
- In `installWildlifeControl`, when `freshWildlifeObservation` is absent on an active seam, refuse with `BELOW_ECONOMIC_THRESHOLD` or a dedicated `STALE_OBSERVATION` code instead of falling back to hidden pressure.
- Remove exact `fieldDamageFactor`/`fieldFactor` from agent-visible responses; if a readout is needed, expose the noisy observed pressure with age/confidence already returned, not the hidden factor.
- Keep `scout_wildlife`'s advertised behaviour consistent (its description currently advertises a damage factor; reword to the bounded observed estimate if exact values are removed).

**Positive regression.** With a fresh observation, `get_wildlife_status` returns only the observed noisy values and recommendations consistent with `wildlifeTreatmentDecision` on those values, no `fieldDamageFactor`; with a stale observation it reports `stale: true`, `observedPressure: null`, no hidden-derived recommendation; `install_wildlife_control` refuses without a fresh observation.

**Negative regression.** Two runs with identical field/clock but different seeds and a stale observation return identical status (apart from the honest observation record), proving no seed-derived truth leaks through status or recommendations.

---

## VOLE-03 — Medium: live spatial-grid pest-quality channel omits wildlife

**Status:** open. **Evidence:** `source-verified`.

**Symptom.** Standard openings have `zones` + `gridRef` (`scenario.ts`), so `gridTickEnabled` is true. In `src/farmbench/engine/spatial/grid-tick.ts` (~:982), `fieldPestQuality = hasPestData ? clampQuality(pestQuality(pestPressure)) : 1`; `wildlifeFieldFactor` is not imported or multiplied. `gridQualityFactorFor` then multiplies harvest `cumulativeQuality` and `biologicalYieldPerAcre` (`crop-completion-harvest.ts` ~:735; `crop-completion.ts` ~:1434), and the harvest explain view uses the same factor. The scalar path includes wildlife (`agronomy.ts:1700`, `:2196`), so wildlife damage is not lost, but the grid channel disagrees with the scalar truth and can double-count other pests through two channels.

**Exact fix.** Pass `wildlifeFieldFactor(field, clock, seed)` into the grid cell quality computation in `grid-tick.ts` (seed and clock are available in `applyGridTickToState`), or clamp the grid quality against the field scalar; ensure `harvestExplainView` and grid observability present the same combined quality. Document which channel is the authority in `lat.md/precision-agronomy.md`.

**Positive regression.** On a standard opening with a planted host crop, a seeded wildlife seam and no other pest pressure: scalar `cumulativeQuality` and grid `gridQualityFactorFor` agree and both reflect the wildlife damage.

**Negative regression.** With no wildlife seam and no pest pressure, `gridTickEnabled` stays live and `qDay` remains 1; adding a seam changes only the pest channel.

---

## VOLE-04 — Low: `enforcePayback` / `advisory_only` admitted in schema but ignored by the handler

**Status:** open. **Evidence:** `source-verified`.

**Symptom.** The provider schema for `install_wildlife_control` accepts `enforcePayback`, `enforce_payback` and `advisory_only` (via `input-schema-fallbacks.ts`, `TOOL_ARG_KEYS_BY_NAME.install_wildlife_control`, widened by `schemaWithExtraArgs`). The handler reads only `input['advisoryOnly']` (`registry/wildlife.ts:160`). A caller sending `advisory_only: true` or `enforcePayback: false` passes validation and is silently ignored — enforcement stays on with no `ignoredArgs` notice.

**Exact fix.** Either read the aliases in the handler (resolve `advisoryOnly`/`advisory_only` and `enforcePayback`/`enforce_payback` with a documented precedence, rejecting contradictory pairs), or remove the unused keys from the wildlife schema and add a negative-schema test. If kept, echo unused keys in `ignoredArgs`.

**Positive regression.** `install_wildlife_control({ ..., advisory_only: true })` and `{ ..., enforcePayback: false }` behave as advisory-only; `enforcePayback: true` with `advisoryOnly: true` is rejected as contradictory or follows the documented precedence.

**Negative regression.** An unsupported key still returns `VALIDATION_ERROR`; a below-threshold call with default arguments still returns `BELOW_ECONOMIC_THRESHOLD`.

---

## VOLE-05 — Low: install result overwrites the product `controlId` with the record id

**Status:** open. **Evidence:** `source-verified`.

**Symptom.** `installWildlifeControl` returns `data.controlId = control.id` where `control.id` is the `WC-*` record id (`wildlife.ts:828-846`). The handler builds `{ fieldId, controlId, costCents, targets, ...(result.data ?? {}) }` (`registry/wildlife.ts`), so the spread replaces the published product id with the record id. A caller feeding the returned `controlId` back gets `UNKNOWN_PRODUCT`, and the same field name means different things in input and output.

**Exact fix.** Rename the record id in the result to `recordId`/`controlRecordId` in both `installWildlifeControl` and the handler; keep `controlId` as the published profile id (`rodent_control`). Align `get_wildlife_status` controls entries (`id` = record, `controlId` = profile) with the same split.

**Positive regression.** `install_wildlife_control` returns `controlId: 'rodent_control'` and a distinct `recordId: 'WC-…'`.

**Negative regression.** Unknown product still returns `UNKNOWN_PRODUCT`; duplicate detection still keys on the profile id.

---

## VOLE-06 — Low: out-of-season all-zero scout charges on an existing seam and points at `plant_field`

**Status:** open. **Evidence:** `source-verified`.

**Symptom.** `scout_wildlife` returns `NO_WILDLIFE_OBSERVATION` with `enablingTool: 'plant_field'` only when `recordWildlifeObservation` reports `recorded: false`, which happens only when `field.wildlife === undefined`. Once a seam exists (after any install), an all-zero out-of-season scout (e.g. days 150–365 for vole) is recorded and the standard scouting fee is posted (`scout_wildlife`, `registry/wildlife.ts`). The `plant_field` hint is also wrong for a planted out-of-season field.

**Exact fix.** Return the guidance only when `field.cropStand === undefined`; otherwise say the species is out of season / the pressure is below threshold. Decide and document whether a zero-draw scout on an active seam is fee-free (align with the unseamed no-op contract) and implement it in `scout_wildlife`/`recordWildlifeObservation`.

**Positive regression.** A planted field in day 200 with all-zero vole truth returns `NO_WILDLIFE_OBSERVATION`, `costCents: 0` (if the no-op contract is chosen) and no `plant_field` hint.

**Negative regression.** A planted in-season field with non-zero pressure still records the observation and charges the standard fee.

---

## VOLE-07 — Low: wildlife tools have no required-argument alternatives; status lacks an enabling-tool hint

**Status:** open. **Evidence:** `source-verified`.

**Symptom.** `REQUIRED_TOOL_ARGS` in `src/farmbench/tools/registry.ts` has no entries for `scout_wildlife`, `install_wildlife_control` or `get_wildlife_status`; `schemaWithExtraArgs` has no `required`/`allOf`. Empty calls `{}` therefore pass `validateToolArgs` and fall through to `UNKNOWN_FIELD`/`UNKNOWN_PRODUCT` instead of a named `VALIDATION_ERROR` with a path. Separately, `get_wildlife_status` returns recommendations but no top-level `enablingTool`, and `install_wildlife_control`'s `INSUFFICIENT_FUNDS` result lacks the `enablingTool: 'borrow_operating_line'` and `requiredCents` that `scout_wildlife` returns.

**Exact fix.** Add required-argument alternatives (`fieldId|field_id` for scout/status; `fieldId|field_id` and `controlId|control_id` for install) to `REQUIRED_TOOL_ARGS` and ensure the generated `allOf` accepts both alias spellings. Add `enablingTool: 'scout_wildlife'` or `get_wildlife_status` as appropriate to status output; mirror scout's insufficient-cash detail in install.

**Positive regression.** `scout_wildlife({})`, `install_wildlife_control({})` and `get_wildlife_status({})` return `VALIDATION_ERROR` naming the missing argument.

**Negative regression.** A call with a valid `fieldId` but unknown `controlId` still returns `UNKNOWN_PRODUCT`, and a valid install still succeeds.

---

## VOLE-08 — Low: installing a control silently activates the hidden damage model; alerts ignore control targeting

**Status:** open. **Evidence:** `source-verified`.

**Symptom.**
- `installWildlifeControl` writes `field.wildlife = { controls, observations }`, creating the seam. `wildlifeFieldFactor` then applies hidden seeded pressure for **all** species on the field even though the agent never scouted. Only `scout_wildlife`'s description discloses activation; the install description does not mention it. There is also no planted-stand check, so `advisoryOnly: true` can install on a fallow field and create a seam with zero observations.
- `wildlifeAlerts` (`wildlife.ts:920`) sets `enablingTool = hasActiveControls ? 'scout_wildlife' : 'install_wildlife_control'`, where `hasActiveControls` is any active control on the field, not necessarily one targeting the top species; an unfitted control suppresses the install hint. The alert message omits the economic threshold and active-control list.

**Exact fix.** State in the `install_wildlife_control` description that installing creates the wildlife seam (and require a planted stand via `daysPlantedFor >= 0` or refuse with a specific code). In `wildlifeAlerts`, compute `hasTargetingControl = controls.some(c => efficacy(c) > 0 && WILDLIFE_CONTROLS[c.controlId].targetIds.includes(topSpeciesId))`; add the threshold and controls summary to the message or an alert data block.

**Positive regression.** Installing `rodent_control` on a planted corn field discloses seam activation in the response description/notice; an alert for a field with only a `deer_fence` still points at `install_wildlife_control` for vole.

**Negative regression.** A field with an active, targeting `rodent_control` still alerts with `scout_wildlife`; a fallow field refuses an install with a specific rejection instead of creating an empty seam.

---

## Notes

- Prior report contents were replaced; this pass re-derives findings from the current tree only.
- Runtime probes (fixed-seed dispatcher runs) were not performed (no operator authorization). All magnitudes are source-derived arithmetic.
- `lat.md/precision-agronomy.md` already states the intended contracts; no documentation change is claimed as done.

---

## Implementation status (2026-01-02)

All eight findings are implemented and verified against the current tree. Verification used targeted unit/dispatcher tests only (no full 365/730-day sweeps, no golden regeneration). Shared-file edits were layered on top of concurrent workers' changes; the existing wildlife engine improvements from those workers (`wildlifeProtectedSeasonShare`, `wildlifeObservedDamageBreakdown`, record-id split, alias reads, required args, seed/clock wiring) already covered part of the audit and were finished and regression-tested here.

| ID | Severity | Status | Files / symbols | Evidence |
|---|---|---|---|---|
| VOLE-01 | High | Implemented and verified | `src/farmbench/engine/wildlife.ts` (`wildlifeSeasonLossShare`, `wildlifeProtectedSeasonShare`, `wildlifeMeanDailyDeficit`, `economicThresholdForSpecies`, `wildlifeTreatmentDecision`); `src/farmbench/tools/registry/wildlife.ts` (recommendations pass crop id). | `tests/unit/entity-readiness/wildlife-vole.test.ts` → `VOLE-01`: over a 130-day seeded corn season the realised harvest-value difference is within 25% of `preventableLossCentsPerAcre`; `rodent_control` (1,400¢/acre) reports `treat: false`, `netBenefitCentsPerAcre < 0`, `economicThreshold > 1`; season loss at pressure 1.0 is < 1% of corn yield (never the old 18% share); zero pressure yields zero preventable loss. |
| VOLE-02 | High | Implemented and verified | `src/farmbench/engine/wildlife.ts` (`wildlifeObservedDamageBreakdown`, `observedWildlifePressureStatus`, `installWildlifeControl` `SCOUT_REQUIRED`); `src/farmbench/tools/registry/wildlife.ts` (status publishes only fresh observation values/factor and omits recommendations when stale); `src/farmbench/engine/observe-alerts.ts` wildlife observation block (fresh-sighting `fieldFactor` only). | `VOLE-02`: fresh status returns sighting-derived factor; stale status reports `observedPressure: null`, `fieldDamageFactor: null`, no recommendations; payback install without fresh sighting returns `SCOUT_REQUIRED`; two seeds with identical visible state return `toEqual` status. |
| VOLE-03 | Medium | Implemented and verified | `src/farmbench/engine/spatial/grid-tick.ts` (`applyGridTickToState` multiplies `wildlifeFieldFactor` into the field pest-quality channel); `lat.md/precision-agronomy.md` vertebrate section documents the shared authority. | `VOLE-03`: standard grid-enabled opening with a vole sighting lowers `gridQuality.fields['F-001'].qDay` versus an identical no-seam control; asserted with `applyGridTickToState`. |
| VOLE-04 | Low | Implemented and verified | `src/farmbench/tools/registry/wildlife.ts` (`booleanArgAny` reads `advisoryOnly`/`advisory_only` and `enforcePayback`/`enforce_payback`; `advisoryOnly` takes documented precedence; effective flags echoed); `src/farmbench/tools/input-schema-fallbacks.ts` already audits both keys as honoured. | `VOLE-04`: `advisory_only: true` and `enforcePayback: false` both install without a sighting; `advisoryOnly: true` + `enforcePayback: true` resolves advisory; unsupported key returns `VALIDATION_ERROR`; default-enforced fresh scout returns `BELOW_ECONOMIC_THRESHOLD`. |
| VOLE-05 | Low | Implemented and verified | `src/farmbench/engine/wildlife.ts` (`installWildlifeControl` returns `recordId`, keeping `controlId` as the profile); `src/farmbench/tools/registry/wildlife.ts` (spread preserves `controlId`). | `VOLE-05`: install data has `controlId: 'rodent_control'`, distinct `recordId: 'WC-…'`. |
| VOLE-06 | Low | Implemented and verified | `src/farmbench/engine/wildlife.ts` (`wildlifeInSeasonOnDay`, `recordWildlifeObservation` all-zero no-op unless an in-season host band is active); `src/farmbench/tools/registry/wildlife.ts` (`scout_wildlife` returns `NO_WILDLIFE_OBSERVATION`, `costCents: 0`, `reason`, `message`, and `plant_field` only for an unplanted field). | `VOLE-06`: after a seam exists, a day-360 all-zero scout returns `NO_WILDLIFE_OBSERVATION` with `costCents: 0`, `reason: 'out-of-season-or-non-host'`, no `plant_field` hint, unchanged cash and unchanged observation count. |
| VOLE-07 | Low | Implemented and verified | `src/farmbench/tools/registry.ts` (`REQUIRED_TOOL_ARGS` has `fieldId|field_id` for scout/status and both `fieldId|field_id` + `controlId|control_id` for install); `src/farmbench/tools/registry/wildlife.ts` (`get_wildlife_status` returns top-level `enablingTool`; install insufficient-cash data mirrors `enablingTool: 'borrow_operating_line'`, `requiredCents`, `cashCents`). | `VOLE-07`: `{}` calls for all three tools return `VALIDATION_ERROR` with issues; status returns `enablingTool: 'install_wildlife_control'`; insufficient-cash install returns `borrow_operating_line` and a positive `requiredCents`. |
| VOLE-08 | Low | Implemented and verified | `src/farmbench/engine/wildlife.ts` (`wildlifeAlerts` checks per-species targeting; alert message carries economic threshold and active-control count; damage settlement requires an observation); `src/farmbench/tools/registry/wildlife.ts` (install description states that installation alone never activates damage and `scout_wildlife` is the opt-in). | `VOLE-08`: advisory install on an unscouted field leaves `damageModelActive: false`, `fieldDamageFactor: null`, factor 1; an alert for a vole sighting with only a `deer_fence` still points at `install_wildlife_control`, while a `rodent_control` switches it to `scout_wildlife`; message includes threshold and `active controls 1`. |

### Intentional behaviour changes

- Winter/out-of-season all-zero scouting is now a fee-free no-op even when the field already has a wildlife seam (`recordWildlifeObservation` returns `recorded: false`), matching the unseamed no-op contract. In-season host scouts still record a rounded-to-zero sighting (`allowZero`) so seam activation never depends on draw rounding.
- Installing a control on a fallow field remains permitted (advisory/pre-plant purchase) because damage settlement already requires a planted stand (`daysPlantedFor >= 0`) and a recorded sighting; adding a hard refusal would break the documented expired-control recycling path. The empty seam cannot cause damage.
- The payback guard is intentionally conservative: it integrates the same per-day quality model the settlement path applies (365-day band average, crop pest-sensitivity exponent), so `rodent_control` reports `treat: false` at every attainable vole pressure rather than the old pressure-independent 9,760¢/acre net benefit.

### Shared-tree notes

- `tests/unit/engine/precision-p2-fixes.test.ts`, `tests/unit/crossfixes-observation.test.ts` and other untouched test files currently fail on unrelated shared-tree issues (e.g. postharvest/fertigation assertions). Those files were not modified here.
