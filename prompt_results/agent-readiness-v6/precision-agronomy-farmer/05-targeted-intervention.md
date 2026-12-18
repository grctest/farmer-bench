# Stage 5 — Targeted intervention

**Verdict: Partially functional.**

Paid beneficial releases and wildlife controls are real, bounded, charged records whose suppression factors reach live crop settlement; pest thresholds, resistance, and label/REI gates are enforced at booking; a rejected spray leaves state unchanged and can be retried. The defect is honesty on the wildlife read side: after a sighting goes stale, `get_wildlife_status` and `install_wildlife_control` still derive their recommendations from the hidden seeded pressure rather than from an observation.

## Evidence matrix

| Claim | Public tool / action | Handler / engine symbol | Evidence class | Result |
| --- | --- | --- | --- | --- |
| Beneficial release is priced per acre | `release_beneficials` | `beneficials.ts#releaseBeneficials`: `acres × costCentsPerAcre`, `crop_protection`/`cash` | source-verified | Pass |
| Release requires a targeted crop guild | `release_beneficials` | `beneficialTargetsCrop` → `INCOMPATIBLE_BENEFICIAL` / `NO_ACTIVE_CROP` before ledger write | source-verified | Pass |
| Active release cap, winter-kill aware | `release_beneficials` | `MAX_BENEFICIAL_RELEASES_PER_FIELD = 6` over `isActiveBeneficialRelease` | source-verified | Pass |
| Inventory lot consumed once when present | `release_beneficials` | `consumeBeneficialLot` on a matching `beneficial:<id>` lot | source-verified | Pass |
| Beneficial suppression reaches live settlement | agronomy tick | `agronomy.ts#fieldPestSuppression` → `cropRelevantBeneficialSuppression` passed into `fieldPestQuality` (`beneficialFactor`), folded into `dailyQualityProduct` → cumulative quality → yield/NAV | source-verified | Pass |
| No release → factor exactly 1 | engine | `cropRelevantBeneficialSuppression` returns 1 with no relevant guild/release | source-verified | Pass |
| Wildlife scouting is paid and noisy | `scout_wildlife` | `scoutingCostCents`; `wildlifeObservation(field, clock, seed, 1)`; `recordWildlifeObservation` | source-verified | Pass |
| Scouting activates the damage seam | `scout_wildlife` | `damageModelActivated` from whether the seam existed before; zero draw returns `NO_WILDLIFE_OBSERVATION` with no charge | source-verified | Pass |
| Wildlife control is priced and bounded | `install_wildlife_control` | `installWildlifeControl`: acres × per-acre cost, duplicate guard, `MAX_WILDLIFE_CONTROLS_PER_FIELD = 4` | source-verified | Pass |
| Payback is enforced by default | `install_wildlife_control` | `requireEconomicPayback: advisoryOnly !== true` → `BELOW_ECONOMIC_THRESHOLD` | source-verified | Pass |
| Control efficacy decays/expires | `install_wildlife_control` | `controlEfficacy` read by `wildlifeDamageRemainingForSpecies` | source-verified | Pass |
| Wildlife damage reaches live settlement | agronomy tick | `wildlifeFieldFactor(field, clock, seed)` passed into `fieldPestQuality` as `wildlifeFactor` (quality × factor) | source-verified | Pass |
| Status does not publish hidden pressure | `get_wildlife_status` | **Fails when stale**: `observedPressure` is null, but `decisionValues` falls back to `wildlifePressure(...)` and the recommendations/economicPayback are computed from it | source-verified | **Fail** (PAF-05) |
| Install decision does not use hidden pressure | `install_wildlife_control` | **Fails when observation stale**: same `wildlifePressure` fallback inside `installWildlifeControl` | source-verified | **Fail** (PAF-05) |
| Pest threshold advice exists | `scout_field` | `pestTreatmentDecision`, `economicThresholdPressure`, `cropSprayWindowAlert` | source-verified | Pass |
| Resistance is state-derived | spray gate | `agronomy.ts#fieldMoaResistance` from completed work orders; `application-constraints.ts#resistanceFactorAfterSpray`, `RESISTANCE_SAME_MODE_TRIP = 2` | source-verified | Pass |
| Label checks are one gate | spray booking | `checkApplicationLabel` (`CROP_PROTECTION_LABELS`, PHI/REI/buffer/stage/wind/rate/pollinator...) | source-verified | Pass |
| Rejection is non-destructive and retriable | `spray_field` | handler returns `{ state, code, data }` with the original state; blocking reasons per `BLOCKING_LABEL_REASONS`/`STRICT_BLOCKING_LABEL_REASONS` | source-verified | Pass |
| Duplicate spray and over-rate refused | `spray_field` | `DUPLICATE_SPRAY`, `LABEL_RATE_EXCEEDED` from `application-constraints.ts` | source-verified | Pass |
| Drift decision is shared | `spray_field`, community tools | `application-constraints.ts#sprayDriftDecision`; `community.ts#sprayDriftDecision` delegates at `SPRAY_DRIFT_RISK_TOLERANCE = 0.25` | source-verified | Pass |
| Normal crop work orders exist | `spray_field`, `harvest_field`, … | `field-work.ts` entries + scheduler | source-verified | Pass |
| Sensor fidelity improves wildlife scouting | `scout_wildlife` | hard-coded `noiseMultiplier = 1`; caller value echoed as ignored | source-verified | Gap (PAF-12) |

## Full trace

### 1. Discovery

`release_beneficials` is a field_work entry (order 24.6, `M/A/E`), `scout_wildlife` (91.1), `install_wildlife_control` (91.2) and `get_wildlife_status` (91.3, read-only) are the wildlife group. `scout_field`, `spray_field`, `harvest_field` are field_work entries. All are provider-visible and phase-gated only.

### 2. Reachability

- Beneficial release needs a planted crop with a matching guild; the opening field has no stand until the agent plants one.
- Wildlife scouting needs a field (and `plant_field`/`configure_machine` are recommended first, though the handler does not require a stand to record a sighting; a zero draw on an unseamed field is a no-charge no-op).
- Wildlife control needs a fresh sighting (or an existing seam) under the default payback enforcement.
- Spray needs a planted crop, a catalog crop-protection product, and a machine/operator to activate.

### 3. Execution

- `releaseBeneficials` rejects incompatible crops before the ledger, caps active releases, consumes a matching lot or charges cash, and appends the release with a 25–35 day window capped at day 365.
- `scout_wildlife` records a bounded noisy sighting and activates the field's wildlife seam; it charges the standard scouting fee only when a record was actually written.
- `installWildlifeControl` computes the economic decision, refuses below threshold by default, posts the cost, and stores a control record.
- Spray booking validates product/category/rate/stage/hygiene, then label context, then creates the order; activation binds the machine/operator and the scheduler settles it.

### 4. Settlement

- `fieldPestQuality` receives beneficial suppression and wildlife remaining factor; it is folded into `dailyQualityProduct` and cumulative quality, which drive biological yield and harvest NAV.
- Harvest settlement books the settled pest cost through `pestSettlementEconomics` and the state-derived `settledPestProfileId`.
- Spray completion applies efficacy, residue, carryover and resistance stamps; a spray order that never completes settles nothing.

### 5. Observation

`scout_field` returns the observed pressure, treatment threshold, resistance, beneficial release view, label policy, weed ladder, epidemiology and advice text. `get_wildlife_status` returns the observed (noisy) pressure with age/staleness, installed controls with efficacy, the field damage factor, and (when relevant) recommendations.

### 6. Ledger and NAV

Releases/controls debit `crop_protection`; spray work orders debit fuel/chemical at completion. Beneficial and wildlife effects move yield and therefore NAV only through the quality path; controls themselves are not NAV assets.

### 7. Invariants

`assertCropAnimalCareState` caps only active beneficial releases while requiring globally unique release ids; wildlife controls/observations are bounded in `assert...` extra checks; spray resistance is bounded 0..1 in `assertFieldChemicalState`.

### 8. Repeatability and recovery

A rejected spray returns the same state and a specific code; the agent can correct wind/rate/stage/hygiene and retry. Beneficial releases are once per beneficial per day; controls are once per control per field while active. Active-only caps let a second season repeat the cycle.

## Issues

- **PAF-05** (Medium): hidden pressure drives wildlife recommendations after staleness.
- **PAF-12** (Low): wildlife scouting ignores information fidelity.
