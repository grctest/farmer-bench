# Findings and fixes — planting-window farmer (v4)

Severity-ranked. Every v3 `still-open`/`NEW` finding was re-opened against current source; no runtime probe is claimed ("source-verified, runtime not re-probed" throughout). v3 IDs are retained. **Status is v4 status.**

Severity: **Critical** = blocks profitability regardless of play; **High** = destroys yield/coverage, writes unread state, or hides the decision input; **Medium** = degraded/coherence gap; **Info** = verified working. Status: **FIXED** = verified closed by applied post-v3 work; **still-open** = re-confirmed; **NEW**/**REGRESSED** = first raised or re-broken in v4 (none here).

---

## PW-02 — High — still-open — No agent-visible optimum or final-planting window

**Current evidence.** `get_crop_guide` publishes GDD targets and bulletin text (`src/farmbench/tools/registry/observability.ts:640-719`) but no `plantingWindows` payload (a source search for that key finds none). `buildObservation` deadlines (`src/farmbench/engine/observe-alerts.ts:325-359`) carry contract/insurance/etc. items but no planting-window deadline. `PROMPT_TEMPLATE_LINES` still says only "Plant inside the crop window; a freeze forecast needs frostOverride on planting" (`src/farmbench/providers/prompt.ts:103-114`, line 110). `PLANTING_SLOPES` (`src/farmbench/engine/timing-curves.ts:259-295`) and `FINAL_PLANTING_DAYS` (`:690-705`) exist but are not surfaced. Source-verified, runtime not re-probed.

**Exact fix.** Add `plantingWindows: {optimalStartRunDay, optimalEndRunDay, minSoilTempC, finalPlantingRunDay, lateTiers}` to `get_crop_guide` from `PLANTING_SLOPES`/`FINAL_PLANTING_DAYS` using the calendar conversion helper; push a `planting_window` deadline per unplanted crop in `namedDeadlines` with `enablingTool:'plant_field'`; print current-day open windows in the prompt.

## PW-03 — High — still-open — One seedbed decision is still split between booking and settlement

**Current evidence.** `createPlantingWorkOrder` computes `predictedSeedQuality` and a `cold_seedbed` warning from order-day soil temperature (`src/farmbench/tools/registry-work-order-planting.ts:732-762`), hard-blocks only root crops with `COLD_SEEDBED_ZERO_YIELD` (`:749-762`), and returns `predictedSeedQuality`/`settlementRisk` in tool `data` (`:920-938`) — but does not store `seedQuality` on the work-order effect. `applyCropWorkOrderCompletion` therefore uses `effectData.seedQuality` only if already present and otherwise recomputes `germinationBase` from **completion-day** `field.soil.temperatureC` (`src/farmbench/engine/crop-completion.ts:527-549`). Source-verified, runtime not re-probed.

**Exact fix.** Store `predictedSeedQuality` as `seedQuality` on the plant effect for every crop, block any crop whose predicted quality is 0 (not just roots) with an `enablingTool` hint, and have settlement consume the stored value. Regression: an order booked warm but completed cold settles at the booked quality.

## PW-05 — High — still-open — Frost override has no priced consequence

**Current evidence.** `frostOverride` sets `frostRiskFlag: true` on the work-order effect (`src/farmbench/tools/registry-work-order-planting.ts:851`; also `src/farmbench/tools/registry-work-order-harvest.ts:264`) and `failedStandRisk` is computed (`:817`, from `src/farmbench/engine/water-rights.ts:774-824`). A source search finds `frostRiskFlag` only in the two writers, the field-state type (`src/farmbench/engine/state/field-state.ts:153`) and an invariant type check — no settlement reader; `failedStandRisk` has no reader in `crop-completion.ts`. Overriding into a freeze has no modeled effect beyond generic nightly frost. Source-verified, runtime not re-probed.

**Exact fix.** Pass `failedStandRisk` into the effect on the override path, draw on a dedicated `planting.frost` RNG stream, create a `stage:'failed'`/`deathCause:'frost'` stand on failure (making replant reachable), and surface the pending risk in observation before commitment.

## PW-04 — Medium-High — still-open — Settlement prices the completion day

**Current evidence.** No `intendedPlantingDay` symbol exists in the source tree. `applyCropWorkOrderCompletion` converts `completedClock.day` to `plantingJanDay` and uses it for both `plantingDateYieldFactor` and `finalPlantingCoverage` (`src/farmbench/engine/crop-completion.ts:500-518`). Scheduler delay can therefore cross a deadline after a timely booking. Source-verified, runtime not re-probed.

**Exact fix.** Add `intendedPlantingDay: state.clock.day` to the plant effect (and zoned builder), validate it in `src/farmbench/engine/state/invariants.ts`, and use it for fitness/coverage/stand `plantingDay` while keeping `completedClock` only for GDD start; publish any drift.

## PW-06 — Medium — still-open — Two final-planting tables disagree

**Current evidence.** `FINAL_PLANTING_DAYS` gives corn 150 and soybean 170 (`src/farmbench/engine/timing-curves.ts:690-693`), while `RMA_CROP_PROFILES` gives corn 151 and soybean 166 (`src/farmbench/engine/calibrated-finance.ts:132,143,156`) and is used by `insurance-engine.ts:134`. Source-verified, runtime not re-probed.

**Exact fix.** Make one table canonical and derive the other (or merge them); import it in `insurance-engine.ts` and `registry-work-order-planting.ts`.

## PW-09 — Medium — still-open — Prevented-planting claim ignores whether the window was missed

**Current evidence.** `claim_prevented_planting` (`src/farmbench/tools/registry/insurance.ts:247-353`) requires an enrolled policy and schedules a payout from state; `finalPlantingDay` appears only in returned `data` (`:348`). There is no `isPastFinalPlanting` precondition and no `WINDOW_NOT_MISSED` result code. Source-verified, runtime not re-probed.

**Exact fix.** Add a `WINDOW_NOT_MISSED` precondition using the canonical final-planting table, or document that the weather event alone is the trigger and `finalPlantingDay` is informational. Pick one.

## PW-01 / PW-07 / PW-08 — FIXED (mostly) — Calibrated timing helpers are now live

**Current evidence.** `crustingEmergenceLossFraction` and `replantTriggered` are imported and called in `src/farmbench/tools/registry/observability.ts:42,45,1186,1188` and `src/farmbench/engine/crop-zones.ts:50-58,1288,1310`; `calibratedPlantingSoilTempGate` is called in zoned planning (`crop-zones.ts:325`); `floweringHeatYieldFactor` is imported and applied in `src/farmbench/engine/agronomy.ts:76,994`. PW-08 is fully closed. PW-07 is mostly closed (replant economics still recommend "abandon" pending external yield/price calibration). **PW-01 residual:** `calibratedPlantingYieldFactor` (`src/farmbench/engine/timing-curves.ts:313`) still has no live caller — whole-field settlement uses legacy `plantingDateYieldFactor` (`src/farmbench/engine/crop-completion.ts:82,506`) and the zoned path falls back to it (`crop-zones.ts:434`).
**Exact residual fix.** In whole-field settlement, use `calibratedPlantingYieldFactor(crop, janDay)` where `calibratedPlantingCropForCrop(crop.id)` is non-null; keep the legacy slope for other crops.

## PW-10 — Critical — PARTIAL (benchmark) / still-open — Profitability floor now enforced

**Current evidence.** `docs/reference/scripted-year-baseline.json:14-44`: seeds 1/2/3 at −478,835 / +945,707 / +1,469,650 cents (seed 1 `profitable: false`, seeds 2–3 `profitable: true`); `scripts/check-reference-year.ts:13,40-55` verifies published profitability flags bidirectionally against recomputed profit (`PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1`); `lat.md/validity-evidence.md` now records seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks. Seed 1 improved from v3's −$56,345.94 to −478,835¢ but remains unprofitable; seeds 2–3 are profitable. **Residual:** no timing-optimized driver baseline exists to prove *on-time* planting is rewarded under the new economics; add one after calibration.

## Fixed paths preserved (PW-11)

`plant_field` → bound work order → settled stand with timing/void pricing; GDD/stage advance; past-deadline warning and `finalPlantingOverride`; frost-tender gate without override; `replant:true` resettles a failed stand with state-derived economics; prevented-planting claim settles real cash with `PREVENTED_PLANTING_PAID`; fallback schemas expose planting/frost/override args.

## Post-commit landed-change scan (v4 follow-up)

Re-checked every still-open finding against the landed lien, automation/power, labor, wildlife, imagery, information, work-order, lot/storage, value-added, spatial, fuel, letters, scoring and core changes. No still-open finding in this scenario is demonstrably closed by those commits; each was re-verified against current `src/...` after the commit.

PW-01 residual (`calibratedPlantingYieldFactor` still has no live caller), PW-02, PW-03, PW-04, PW-05, PW-06 and PW-09 were re-read after the commit and are unchanged. Landed work-order resume/queue, seed-charging and spatial-harvest changes do not add `intendedPlantingDay`, read `frostRiskFlag`, expose `plantingWindows`, or add a `WINDOW_NOT_MISSED` precondition.

**Profitability caveat:** seed 1 is unprofitable at −478,835¢ and seeds 2–3 are profitable; `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only sets the published-flag threshold and checks run in both directions (`scripts/check-reference-year.ts:13,40-55`). Any benchmark-level finding is therefore PARTIAL, not FIXED, until a persona-specific band exists.

## v3 findings now closed by applied fixes

- **PW-08** — flowering heat wired as a graded factor.
- **PW-10** (benchmark half only PARTIAL) — seeds 2–3 profitable, seed 1 unprofitable, flags checked bidirectionally; no timing-specific band.
- **PW-01/PW-07** (most helpers) — crusting, replant, soil-temp gate now live; one residual remains.
- No NEW or REGRESSED defect found; PW-02/03/04/05/06/09 remain open.

## Recommended fix order

1. PW-02 (expose the calendar) — the agent cannot optimize what it cannot see.
2. PW-03 and PW-05 (one deterministic seedbed decision; priced frost override).
3. PW-04/PW-06/PW-09 (freeze the intended day, one deadline table, honest PP trigger).
4. PW-01 residual + PW-10 residual (wire the last calibrated factor; publish a timing baseline).
