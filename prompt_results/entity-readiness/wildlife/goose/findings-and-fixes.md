# Findings and fixes — goose pressure

Re-derived on 2026-12-29 from the current tree for `prompts/plan-prompt/wildlife-02-goose.md`. All findings are `source-verified`; no runtime probe was performed. No source, test, catalog, config or `lat.md` file was modified.

## Open findings

### WLD-GOOSE-01 — High — Economic threshold/payback guard is detached from the per-day damage path

- **Where:** `src/farmbench/engine/wildlife.ts#economicThresholdForSpecies` (lines 411–428), `#wildlifeTreatmentDecision` (lines 434–493), `#wildlifeExposureDaysForSpecies` (lines 400–407), `#wildlifeFieldFactor` (lines 613–614).
- **Reality:** the threshold sets `maxYieldLossPct = min(0.18, damagePerAnimalDay × min(120, vulnerableToDay − vulnerableFromDay))`. For goose this is `min(0.18, 0.03 × 120) = 0.18`, i.e. it assumes a single day's pressure produces up to an 18% season-long loss. The live damage path applies `pressure × 0.03` per day (0.03 max season loss at pressure 1.0), so the threshold is overstated by a factor of `exposureDays` (120). `economicThresholdForSpecies('goose') = 0.132`; at any pressure ≥ 0.132 the decision helper reports an 18% preventable loss (`6,840¢/acre` for repellent) and a `treat` result, while the true maximum goose loss is `3,000¢/acre` and the best-case 30-day repellent saving is ~`228¢/acre` against a `900¢/acre` cost.
- **Impact:** an agent following the enforced payback guard is told a goose control is profitable when it cannot be; the enforced threshold is economically misleading (and the public tool refuses below-threshold purchases anyway). This is a core economic gate.
- **Fix:** derive `maxYieldLossPct` from the same seasonal integral the settlement path uses, e.g. `damagePerAnimalDay × min(vulnerableWindowDays, growingOverlapDays)` (the per-day factor times exposed days, not the aggregate cap). Implement it once in `wildlifeExposureDaysForSpecies` (rename or add `wildlifeMaxSeasonLossShareForSpecies`) and consume that from both `economicThresholdForSpecies` and `wildlifeTreatmentDecision`. Rebuild the threshold and preventable-loss figures from the same helper; add a unit test that `economicThresholdForSpecies('goose')` is consistent with `wildlifeFieldFactor` at the threshold pressure.
- **Positive regression:** at a goose pressure just above the published threshold, the decision helper's preventable loss does not exceed the maximum yield loss the damage path can produce at pressure 1.0 (`≤ 3,000¢/acre` for the provisional crop value); at pressure 1.0 with repellent, `netBenefitCentsPerAcre < 0`.
- **Negative regression:** at the published threshold pressure the decision helper does not report `treat: true` for a control whose cost exceeds the maximum achievable avoided loss; a pressure below the threshold still reports `treat: false`.

### WLD-GOOSE-02 — High — Public status and payback paths publish/consume hidden seeded pressure

- **Where:** `src/farmbench/tools/registry/wildlife.ts` (lines 204–208, 219, 256–265), `src/farmbench/engine/wildlife.ts#installWildlifeControl` (lines 782–793), `src/farmbench/engine/observe-alerts.ts` (line 4586).
- **Reality:** when a field has a wildlife seam but no fresh observation, `get_wildlife_status` sets `decisionValues` to `wildlifePressure(seed, state.clock, field)` and publishes recommendations, per-control `economicPayback` and `netBenefitCents` derived from the exact hidden draw. It also publishes the exact `fieldDamageFactor` whenever the seam exists, and `fieldDecisionProjection` repeats that exact factor as `wildlifeObservation.fieldFactor`. `installWildlifeControl` does the same hidden fallback to decide whether the payback guard passes.
- **Impact:** directly contradicts `lat.md/precision-agronomy.md#Vertebrate pests` ("noisy sightings that never publish hidden truth"). An agent can read the exact hidden pressure and damage factor after one scout and can bypass the 30-day staleness contract; the recommendation economics are based on truth the agent was supposed to learn only through paid scouting.
- **Fix:**
  1. In `registry/wildlife.ts#get_wildlife_status`, set `decisionValues = observation?.values` only. When there is no fresh sighting, omit recommendations and return `observedPressure: null`, `staleObservation: true`, and `enablingTool: 'scout_wildlife'`.
  2. Remove `fieldDamageFactor` from the status payload and `fieldFactor` from `fieldDecisionProjection` (or replace them with a noisy/advisory `damageFactorBand` derived only from the fresh observation).
  3. In `installWildlifeControl`, remove the `wildlifePressure(...)` fallback: when `requireEconomicPayback` is true and no fresh observation exists, return `{ ok: false, code: 'BELOW_ECONOMIC_THRESHOLD' }` (or a dedicated `NEEDS_FRESH_OBSERVATION` code with `enablingTool: 'scout_wildlife'`). Keep `advisoryOnly` as the explicit research escape hatch.
  4. Add regressions in `tests/unit/engine/wildlife.test.ts`: a stale-observation status call returns no recommendations and no exact factor; an install without a fresh sighting is refused when the payback guard is on.
- **Positive regression:** with a fresh noisy sighting, recommendations are based on the noisy values; with a stale sighting, the payload contains no truth-derived numbers.
- **Negative regression:** a hidden-pressure value different from the noisy observation must not change the `treat` result of `get_wildlife_status` or the `install_wildlife_control` guard.

### WLD-GOOSE-03 — Medium — Threshold floor is a hard discontinuity inside settlement damage

- **Where:** `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor` (lines 613–614), using `economicThresholdForSpecies`.
- **Reality:** the damage path skips a species entirely below the threshold pressure. For goose, pressure 0.131 contributes exactly 0 while pressure 0.132 contributes `0.132 × 0.03 = 0.00396/day`. The floor is an economic decision rule being applied to biological damage, so small but real animal pressure is erased.
- **Impact:** the seeded pressure→yield relationship is a step function; the observed "pressure" teaches an agent that below-threshold geese do no damage at all.
- **Fix:** keep the economic threshold in `wildlifeTreatmentDecision` (decision gate) and remove the per-day skip from `wildlifeFieldFactor`, or apply a continuous below-threshold scaling consistent with a documented biological floor. If the floor is intentionally biological, publish it as a separate constant rather than reusing the economic threshold.
- **Positive regression:** a goose pressure just below the economic threshold produces a small positive daily damage factor in `wildlifeFieldFactor`.
- **Negative regression:** the threshold must still prevent a below-threshold `install_wildlife_control` from posting a ledger entry.

### WLD-GOOSE-04 — Low — `enforcePayback` is accepted in the schema but silently ignored

- **Where:** `src/farmbench/tools/input-schema-fallbacks.ts` (lines 113–118), `src/farmbench/tools/registry/wildlife.ts` (lines 147–176).
- **Reality:** the fallback table exposes `enforcePayback`/`enforce_payback` for `install_wildlife_control`, but the handler reads only `advisoryOnly`. Passing `enforcePayback: false` is accepted and neither respected nor echoed in `ignoredArgs`.
- **Impact:** an agent can believe it disabled the payback gate when it did not; a silent boundary echo violation.
- **Fix:** either remove `enforcePayback`/`enforce_payback` from the per-tool arg table, or honour it as the inverse of `advisoryOnly` and echo the discarded alias. Add a schema/handler parity test.
- **Positive regression:** the schema exposes only arguments the handler honours, or the result echoes the ignored argument.
- **Negative regression:** a provider call supplying both `advisoryOnly` and `enforcePayback` has a documented, deterministic resolver (no silent conflict).

### WLD-GOOSE-05 — Low — Wildlife tools declare no required arguments

- **Where:** `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` (line 505; no wildlife entries), `src/farmbench/tools/registry/wildlife.ts`.
- **Reality:** `fieldId` (all three tools) and `controlId` (`install_wildlife_control`) are not required by the provider schema. An empty call reaches the handler and returns `UNKNOWN_FIELD`/`UNKNOWN_PRODUCT` (or an opaque `UNKNOWN_PRODUCT` for a missing `controlId`) instead of a `VALIDATION_ERROR` with a named path.
- **Impact:** weaker error feedback and wasted rounds; missing-control rejection also lacks the catalogue/allowed values.
- **Fix:** add `fieldId: [['fieldId', 'field_id']]` for `scout_wildlife`, `install_wildlife_control` and `get_wildlife_status`, and `controlId: [['controlId', 'control_id']]` for `install_wildlife_control` to `REQUIRED_TOOL_ARGS`; include `allowedControlIds` in `UNKNOWN_PRODUCT` responses.
- **Positive regression:** an empty `install_wildlife_control` call fails as `VALIDATION_ERROR` naming both required paths.
- **Negative regression:** a call with valid `fieldId`/`controlId` still reaches the handler and preserves existing rejection codes for unknown ids.

### WLD-GOOSE-06 — Low — Install insufficient-cash rejection omits the recovery tool

- **Where:** `src/farmbench/engine/wildlife.ts#installWildlifeControl` (lines 779–781), `src/farmbench/tools/registry/wildlife.ts` (line 176).
- **Reality:** `scout_wildlife`'s insufficient-cash rejection returns `enablingTool: 'borrow_operating_line'` and cash figures; `installWildlifeControl` returns only `INSUFFICIENT_FUNDS`, and the tool wrapper adds only `{fieldId, controlId}`.
- **Fix:** return `{ state, code: 'INSUFFICIENT_FUNDS', data: { fieldId, controlId, requiredCents: costCents, cashCents: state.finance.cashCents, enablingTool: 'borrow_operating_line' } }`.
- **Positive regression:** the insufficient-cash install payload names the recovery tool and the exact shortfall.
- **Negative regression:** no ledger entry is posted on the rejection (unchanged).

### WLD-GOOSE-07 — Low — No proactive re-scout signal once a sighting goes stale

- **Where:** `src/farmbench/engine/wildlife.ts#wildlifeAlerts` (lines 938–941), `registry/wildlife.ts#get_wildlife_status` (lines 199–225).
- **Reality:** alerts are skipped when the sighting is stale, although hidden damage continues; `get_wildlife_status` reports `staleObservation: true` but no `enablingTool`.
- **Fix:** add an `enablingTool: 'scout_wildlife'` to the status payload whenever stale or absent, and add a low-severity `wildlife:<field>:rescout` alert when a seam exists with a stale observation and the species is in season.
- **Positive regression:** a scouted field 31 days after its last sighting exposes a re-scout hint; a field with a fresh sighting does not.
- **Negative regression:** stale alerts must not claim a pressure value or trigger a community complaint.

## Confirmed resolved (do not re-report as open)

- `install_wildlife_control` declares `advisoryOnly` and enforces payback by default (resolved WLD-*-09/05).
- `economicThresholdForSpecies` is the single threshold authority and `wildlifeTreatmentDecision` returns acre-scaled totals (resolved WLD-*-03/04).
- An all-zero scout on an unseamed field returns unchanged state and charges no fee (resolved WLD-*-08).

## Method notes

- Prior report contents in this folder were replaced by this re-derivation. No `prior/` or `probes/` directory existed in the folder.
- Runtime probes were not run; all claims are `source-verified`.

## Implementation status

All seven open findings are implemented and verified. The current working tree
already carried the engine/registry fixes for WLD-GOOSE-01..06 from prior
concurrent work in `src/farmbench/engine/wildlife.ts` and
`src/farmbench/tools/registry/wildlife.ts`; this pass re-verified each one with
goose-specific regression tests and completed the remaining status/alert and
catalogue-echo items.

| Finding | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| WLD-GOOSE-01 | High | Implemented and verified | `src/farmbench/engine/wildlife.ts#wildlifeMeanDailyDeficit`, `#wildlifeSeasonLossShare`, `#wildlifeProtectedSeasonShare`, `#economicThresholdForSpecies`, `#wildlifeTreatmentDecision` (season-loss threshold already replaced the `min(0.18, damagePerDay × exposureDays)` formula) | `tests/unit/entity-readiness/wildlife-goose.test.ts` → `WLD-GOOSE-01`: goose threshold for `repellent`/`bird_netting` is unattainable (`> 1`), `netBenefitCentsPerAcre < 0` at pressure 1.0, `wildlifeSeasonLossShare('goose', 1) < 0.03`, `treat === false` at 0.1 and 1.0 |
| WLD-GOOSE-02 | High | Implemented and verified | `src/farmbench/tools/registry/wildlife.ts#get_wildlife_status` (decision values only from fresh observation; `wildlifeObservedDamageBreakdown`; top-level `enablingTool`), `src/farmbench/engine/wildlife.ts#installWildlifeControl` (`SCOUT_REQUIRED` when payback enforced and no fresh sighting), `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` (fresh-only `fieldFactor`) | `WLD-GOOSE-02` (stale sighting: `fieldDamageFactor: null`, no recommendations, `staleRecommendations.enablingTool`, `enablingTool`), `WLD-GOOSE-02` install (`SCOUT_REQUIRED`, cash unchanged) |
| WLD-GOOSE-03 | Medium | Implemented and verified | `src/farmbench/engine/wildlife.ts#wildlifeDamageBreakdownFromPressures`, `#wildlifeFieldFactor` (economic-threshold skip removed; proportional damage everywhere) | `WLD-GOOSE-03`: a sub-threshold 0.12 goose sighting yields a positive `damageShare` (~0.0036) and `wildlifeSeasonLossShare` grows monotonically; the existing engine test `sub-threshold pressure still settles proportional damage` also passes |
| WLD-GOOSE-04 | Low | Implemented and verified | `src/farmbench/tools/registry/wildlife.ts#install_wildlife_control` (reads `enforcePayback`/`enforce_payback`; `advisoryOnly` takes precedence; effective flag echoed) | `WLD-GOOSE-04`: `enforcePayback: false` bypasses the gate and echoes `{enforcePayback: false, advisoryOnly: false}`; `advisoryOnly: true` + `enforcePayback: true` resolves to `enforcePayback: false` |
| WLD-GOOSE-05 | Low | Implemented and verified | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` (wildlife entries), `src/farmbench/tools/registry/wildlife.ts` (`UNKNOWN_PRODUCT` now returns `allowedControlIds`) | `WLD-GOOSE-05`: empty `install_wildlife_control` fails `VALIDATION_ERROR` with multiple issues; empty `get_wildlife_status` fails `VALIDATION_ERROR`; unknown control returns `UNKNOWN_PRODUCT` with `allowedControlIds` |
| WLD-GOOSE-06 | Low | Implemented and verified | `src/farmbench/engine/wildlife.ts#installWildlifeControl` (`INSUFFICIENT_FUNDS` carries `enablingTool: 'borrow_operating_line'`, `requiredCents`, `cashCents`), `registry/wildlife.ts` merges the payload | `WLD-GOOSE-06`: insufficient cash returns the recovery tool and positive shortfall; ledger object unchanged |
| WLD-GOOSE-07 | Low | Implemented and verified | `src/farmbench/engine/wildlife.ts#wildlifeAlerts` (new low-severity `wildlife:<field>:rescout` alert for a stale sighting on an in-season seamed field, no pressure %, no complaint), `registry/wildlife.ts#get_wildlife_status` (top-level `enablingTool: 'scout_wildlife'`) | `WLD-GOOSE-07`: stale field raises the rescout alert with `enablingTool: 'scout_wildlife'`, severity low and no `crop_damage` alert; fresh field does not |

No intentional economic contract changes beyond the fixes themselves: a goose
control remains economically unattractive at any attainable pressure, and the
threshold/payback surface now agrees with that.

### Commands run

- `bun test tests/unit/entity-readiness/wildlife-goose.test.ts` — 8 pass, 0 fail.
- `bun test tests/unit/engine/wildlife.test.ts` — 18 pass, 0 fail.
- `bun test tests/unit/entity-readiness/wildlife-crow.test.ts` — 11 pass, 0 fail.
- `bunx biome check --write tests/unit/entity-readiness/wildlife-goose.test.ts` — formatting fixed.
- `bunx biome check src/farmbench/engine/wildlife.ts src/farmbench/tools/registry/wildlife.ts tests/unit/entity-readiness/wildlife-goose.test.ts` — 0 errors (3 pre-existing lint warnings).

### Blockers

None.
