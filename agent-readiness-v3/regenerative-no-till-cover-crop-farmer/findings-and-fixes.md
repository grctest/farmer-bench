# Findings and fixes — regenerative no-till / cover-crop farmer (v3)

Severity ranked. Every finding states the v1/v2 disposition, the current v3 status, source evidence verified in this working tree, the exact fix, and a regression test. IDs match the README and stage docs. All probes used fixed seed `1` through the public dispatcher; no live provider.

---

## RN-3 — High — still-open (profit) / FIXED (revenue) — No profitable regenerative seed; zero-revenue trap closed

**v1/v2 status:** High, open (0/3 profitable; `cropSaleRevenueCents: 0`, `rejectedCropLots: 1`).
**Current status:** Revenue half FIXED; profitability half still-open.

**Evidence:** fresh `runScriptedFarmYear('1')` probe -> `soldCropLots: 1`, `rejectedCropLots: 0`, `cropSaleRevenueCents: 439,926`, `harvestedCropLots: 1`, `score.profitCents: -5,634,594`. `src/farmbench/runner/scripted.ts:537-603` now dries (`manage_storage dry_batch`) and sells with `sell_spot({ lotId, crop, quantity, scheduleHaul: true })`. `docs/reference/scripted-year-baseline.json` shows seeds 1/2/3 at `-5,634,594 / -5,100,325 / -4,928,778¢`, all unprofitable. `lat.md/agent-readiness.md:23,35` confirms the sale fix and defers profitability to external data.

**Fix:** do not fabricate constants; calibrate fixed costs/yields from external data or add a real soil-health revenue path (e.g. pay verified cover practice through `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditPaymentCents`). Enforce `soldCropLots > 0` and a positive margin in `scripts/check-reference-year.ts`.

**Test:** persona regression `no-till + clover + four amendments -> positive seed-1 margin` once calibration/payment lands.

---

## RN-7 — High — FIXED (partial) — Per-tick benefits landed; till refusal still incomplete

**v1 status:** High, open (benefits required a till pass; fuel 0; refusal partial). **v2 status:** FIXED (partial).
**Current status:** main fix FIXED; named residuals still-open.

**Evidence (fixed):** `tillagePolicySettlement` (`src/farmbench/engine/tillage-policy.ts:92-116`) settles residue/compaction per tick; `src/farmbench/engine/agronomy.ts:459,717-724,741-744` calls it, writes residue and scales erosion by `tillagePolicyFor(field).erosionMultiplier`. `no_till.fuelMultiplier = 0.05` (`tillage-policy.ts:46-52`).
**Evidence (residual):** probe via `start_work_order`: `no_till` -> `TILLAGE_SYSTEM_CONFLICT` with `data: { fieldId, tillageSystem }` but no `reason` string; `strip_till` -> `OK` (till order created). Tool-layer only at `src/farmbench/tools/registry-work-orders.ts:184-190`; `applyFieldOperationCompletion` (`src/farmbench/engine/crop-operations.ts:888`) has no engine recheck. `phosphorusStratification` hard-codes `tillage: false` (`agronomy.ts:710-716`). No `assertTillageSystem` in `src/farmbench/engine/state/invariants-extra.ts`.

**Fix:** policy-driven predicate with a `reason` string, extended beyond `no_till`; mirror the refusal in `applyFieldOperationCompletion`; pass policy-derived `tillage` to `updatePhosphorusStratification`; add `assertTillageSystem`.

**Test:** strip-till till order refused with reason; engine-level completion refuses bypass.

---

## RN-4 — High — FIXED (partial) — Regenerative state in observation and levers

**v1/v2 status:** High, open.
**Current status:** mostly FIXED; `get_field_status` residual + NEW RNV-1.

**Evidence (fixed):** `FieldObservation` now includes `tillageSystem`, `compaction`, `soilNitrateKgHa`, `residueKgHa`, `amendmentCount`, `intercropCompanion` (`src/farmbench/engine/observe.ts:169-186`), populated by `buildObservation` (`:643-682`) and surfaced by `get_observation` (`src/farmbench/tools/registry/observe.ts:247-273`). Probe after `set_tillage_system('no_till')`: `get_observation.fields[0]` carried `tillageSystem: 'no_till'`. `terminate_intercrop` is a listed profit lever (`src/farmbench/engine/profit-opportunities.ts:64-69`), confirmed by probe. Intercrop alert now escalated to `severity: 'medium'`, `requires: 'terminate_intercrop'` (`observe.ts:1880-1886`).
**Evidence (residual):** `get_field_status` row builder (`src/farmbench/tools/registry/observability.ts:130-192`) still omits all regenerative keys (probe). `plant_intercrop`/amendment tools are not profit levers (probe: only `terminate_intercrop` mentioned).

**Fix:** extract a shared regenerative projection helper and use it in both `buildObservation` and `getFieldStatus`; add a `eligibleForNoTill` flag.

**Test:** assert regenerative keys present in both tools after policy/amendment/intercrop mutations.

---

## NEW RNV-1 — Medium — still-open — Stale cover-ready signal after termination

**Observed:** after a successful `terminate_intercrop` on day 32 (probe), `get_observation` still emitted `field:F-001:cover_ready` ("Cover crop clover is standing ... terminate to bank nitrogen", `requires: 'terminate_intercrop'`) and `get_profit_levers` still listed `terminate_intercrop`. Calling the advised action returns `PRECONDITION_FAILED`.
**Root cause:** `enterpriseAlerts` checks only `field.intercrop === undefined` (`src/farmbench/engine/observe.ts:1878-1887`); the profit-lever availability check does the same (`src/farmbench/engine/profit-opportunities.ts:322-323`). The `intercropAlerts` path correctly filters `terminatedYearIndex === undefined` (`src/farmbench/engine/intercropping.ts:302-320`).
**Fix:** add `field.intercrop?.terminatedYearIndex === undefined` (and age >= 30) guards to both sites.
**Test:** terminate a mature cover, assert no cover_ready alert and no terminate lever; assert second termination is `PRECONDITION_FAILED`.

---

## RN-9 — Medium — FIXED (partial) — Crop plan/budget remain advisory arithmetic

**v1/v2 status:** Medium, open.
**Current status:** partial fix landed.

**Evidence:** `cropPlanBudget` now returns `assumptionOnly: true`, `basis: 'agent assumptions'`, and optional `priceVsReferencePct`/`yieldVsReferencePct` (`src/farmbench/engine/crop-plan.ts:43-54,76-124`), but is still arithmetic over six caller numbers with no catalog pricing. Probe: optimistic `expectedMarginCents` coexists with a -$56k season. Plan supersession now works (`:155-159`); `record_farm_plan` accepts `amend: true` with `supersedes` (`src/farmbench/tools/registry/farm-plan.ts:22-59`, `src/farmbench/engine/farm-plan.ts:110-142`) — cross-cutting re-baseline gap closed. No `assertTillageSystem` invariant.

**Fix:** price from catalog inputs + calibrated yield band or keep labelled assumption-only; add `assertTillageSystem` to `invariants-extra.ts`.

---

## RN-14 — High — FIXED — Amendment N credit amortized (no per-tick inflation)

**v2 status:** NEW High, open (soil N inflated ~90x).
**Current status:** FIXED.

**Evidence:** `src/farmbench/engine/crop-nutrients.ts:25-49` defines `amendmentNitrogenCreditPerTick`, dividing each profile's credit by `persistenceDays * TICKS_PER_DAY (4)` and skipping out-of-window records. `src/farmbench/engine/agronomy.ts:8,641-652` imports and applies that per-tick rate through `applyNutrientFlux`. Probe: bare field with compost only, 60 days, nitrate stayed at 35 (no inflation). `lat.md/agent-readiness.md:23` records "the amendment-N per-tick inflation (amortized credit)" as closed. The legacy full-credit `amendmentNitrogenCredit` (`src/farmbench/engine/soil-amendments.ts:192-204`) is now only used by `get_amendment_status` (see RNV-4).

**Fix/test:** none for the inflation; add a 365-tick cumulative-cap test (credit <= published x 1.1). Keep `tier0-season-crash-fixes.test.ts` green.

---

## RN-15 — Medium — FIXED — Docs no longer overstate the sale-path fix

**v2 status:** NEW Medium, open (docs claimed a driver fix that was absent).
**Current status:** FIXED — the fix now exists in code, so the claim is true.

**Evidence:** `src/farmbench/runner/scripted.ts:537-603` performs dry + deliver + sell; probe booked 439,926¢ crop revenue. `lat.md/runner-scripts.md:11` and `lat.md/agent-readiness.md:23` now match the code. **Residual RN-13:** `lat.md/validity-evidence.md:11` still says "profitable on one of the three seeds" in the same paragraph that says all three are unprofitable; correct that clause.

---

## RN-16 — Low — FIXED — Cover termination maturity gate

**v2 status:** NEW Low, open (immediate termination captured full credit).
**Current status:** FIXED.

**Evidence:** `INTERCROP_MIN_TERMINATION_AGE_DAYS = 30` (`src/farmbench/engine/intercropping.ts:50-51`) and `terminateIntercrop` age guard (`:250-256`). Probe: day-1 and day-2 termination returned `PRECONDITION_FAILED`; day-32 succeeded with +55 kg N/ha. Competition penalty `intercropFactor` still applies until termination (`:286-300`).

**Fix/test:** none; keep `wave-c-regenerative.test.ts` green.

---

## RN-5 — High — FIXED — Status-read schemas accept handler args

**v1 status:** High, open. **Current status:** FIXED.
**Evidence:** `src/farmbench/tools/input-schema-fallbacks.ts:24-155` (`COMMON_TOOL_ARG_KEYS`, `fallbackArgKeysFor`) merges `fieldId`/`field_id` into every generated schema; the per-tool JSON table includes `amendmentId`/`amendment_id` for `apply_soil_amendment` and `companionId`/`companion_id` for `plant_intercrop`. All persona tool calls with these args dispatched successfully in probes.

---

## RN-6 — High — FIXED — Per-species cover N credit live

**v1 status:** High, open (dead 55/70/25 credits; flat 3% banked). **Current status:** FIXED for the persona's path.
**Evidence:** `src/farmbench/engine/intercropping.ts:257-270` uses `profile.nitrogenCreditKgHa`; probe: clover +55 kg N/ha exactly. Zoned path: `src/farmbench/engine/crop-operations.ts:803-887`. **Residual:** whole-field `terminate_cover` work orders still use flat `coverCropNitrogenCredit(biomass)` (`crop-operations.ts:868-870`, `src/farmbench/engine/soil.ts:696-701`); out of persona path.

---

## RN-10 — Medium — FIXED — Grazing advertised only to herd farms

**v1/v2 status:** Medium, open. **Current status:** headline FIXED; unit mismatch residual.
**Evidence:** `src/farmbench/tools/registry/intercropping.ts:43-71` now has `available: (state) => state.livestock.length > 0` and `prerequisite: 'livestock'` (`:50-51`). Grazing not required: `terminate_intercrop` works standalone (probe). **Residual:** kg/ha vs cm comparison in `grazeCoverCrop` (`src/farmbench/engine/intercropping.ts:179-186`), low impact for this persona.

---

## RN-11 — Medium — FIXED — Biochar multi-year persistence

**v1 status:** Medium, open. **Current status:** FIXED.
**Evidence:** `isActive` spans year indices using absolute days capped at 730 (`src/farmbench/engine/soil-amendments.ts:82-96`); `applySoilAmendment` sets `untilDay = Math.min(730, day + persistenceDays)` and `untilYearIndex` (`:121-131`). Probe: biochar record `untilDay: 730`, `untilYearIndex: 1`.

---

## RN-12 — Medium — FIXED — Zoned cover termination banks soil N

**v1 status:** Medium, open. **Current status:** FIXED.
**Evidence:** `src/farmbench/engine/crop-operations.ts:803-887` (`applyCoverTerminationNitrogen`, `zonedCoverTerminationNitrogenKgHa`, `applyCoverTermination`). All three cover-termination paths now bank N through `applyNutrients`. Residual: whole-field `terminate_cover` uses the flat `coverCropNitrogenCredit` estimate rather than the published per-species credit (see RN-6); `lastTillage*` stamping at `:1019-1020,1057-1058` belongs to the separate `till` handler and does not affect termination.

---

## RN-8 — Medium — FIXED — Zone rotation penalty reaches quality

**v1 status:** Medium, open (dead code). **Current status:** FIXED.
**Evidence:** `src/farmbench/engine/field-history.ts#zonedRotationPenaltyFactor` is imported and multiplied into `managementQuality` at `src/farmbench/engine/agronomy.ts:21,1006-1010`.

---

## RN-1 — Critical — FIXED — Compost N credit no longer crashes the season

**v1 status:** Critical, open. **Current status:** FIXED.
**Evidence:** `src/farmbench/engine/agronomy.ts:641-652` applies the amendment N via `applyNutrientFlux` (moves both N pools). Probe with compost + biochar + crop: no `RangeError`; soil N fields valid.

---

## RN-2 — Critical — FIXED — Mycorrhizal uptake factor clamped

**v1 status:** Critical, open. **Current status:** FIXED.
**Evidence:** `physicalQualityRaw` is clamped at `src/farmbench/engine/agronomy.ts:885`; `phenology.ts` also clamps. Probe with mycorrhizal active: no `RangeError`.

---

## RN-13 — Low — FIXED (partial) — Documentation drift

**v1/v2 status:** Low, open. **Current status:** mostly FIXED.
**Evidence:** `lat.md/crops.md:47,55,67` describe the fixed per-tick/per-species benefits; `lat.md/runner-scripts.md:11` now correctly describes dry + deliver. **Residual:** `lat.md/validity-evidence.md:11` contradictory "profitable on one of the three seeds" phrase (see RN-15); `set_tillage_system` tool description still says "later till passes" (RNV-3).

---

## NEW RNV-2 — Low — still-open — `get_field_status` omits regenerative fields

**Observed:** probe row after `set_tillage_system('no_till')` lacked `tillageSystem`/`amendmentCount`/`intercropCompanion` even though `get_observation` carried them. **Evidence:** `src/farmbench/tools/registry/observability.ts:130-192`. **Fix:** shared projection helper (stage 1 fix 1). **Test:** assert keys present in both tools.

## NEW RNV-3 — Low — still-open — `set_tillage_system` description stale

**Observed:** description says policy shapes residue/compaction/erosion "on later till passes" (`src/farmbench/tools/registry/field-work.ts:1160-1161`) though benefits settle per tick. **Fix:** update wording. **Test:** n/a (doc string).

## NEW RNV-4 — Low — still-open — `get_amendment_status` reports lump credit, not amortized rate

**Observed:** tool returns `nitrogenCreditKgHa: amendmentNitrogenCredit(...)` (full 18 kg/ha for compost) (`src/farmbench/tools/registry/soil-amendments.ts:71`), while simulation applies `amendmentNitrogenCreditPerTick` (`src/farmbench/engine/crop-nutrients.ts:33-49`). **Fix:** report both labelled season-cap and per-tick rate (stage 3 fix 1). **Test:** cumulative 365-tick credit equals the season cap.

---

## Cross-cutting still-open items (relevance to this persona)

- **Fixed-cost/yield calibration + profitability floors** (`lat.md/agent-readiness.md:27,35`): directly blocks RN-3; needs external data.
- **`grazeCoverCrop` unit mismatch** (`intercropping.ts:179-186`): low relevance — no-livestock persona.
- **`autoResumeDecision` / resume gates**: low relevance — simple crop work orders.
- **File-length gate, `get_advice`/`executeCommand` unwired, water-rights last-irrigation-day, `collect` productUnits, hoof_trim, co-op failure, automation NAV, fish price/catalog**: not applicable to this persona.

## Suggested fix order (v3)

1. RNV-1 + RN-7 residual (stale signals and refusal honesty) — cheap, locally implementable agent-facing correctness.
2. RNV-2 / RNV-4 (expose the real state and rate on the tools the agent actually calls).
3. RN-3 profitability path (external data or soil-health payment) — the only thing that makes the persona "ready to profit."
4. Low doc hygiene (RN-13 residual, RNV-3) and re-baseline with a persona regression scenario.
