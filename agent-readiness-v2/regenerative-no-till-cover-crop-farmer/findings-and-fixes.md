# Findings and fixes — regenerative no-till / cover-crop farmer (v2)

Severity ranked. Every finding states the current status, the v1 disposition, current-source evidence (file/symbol/line verified in this working tree), the fix, and a regression test. IDs match the README and stage docs. All probes used fixed seed `1` through the public dispatcher; no live provider.

---

## RN-1 — Critical — FIXED since v1 — Compost N credit no longer breaks the soil-N identity

**v1 status:** Critical, open (compost application deterministically threw `soil nitrogen or physical pools are invalid`).
**Current status:** FIXED.

**Evidence:** `src/farmbench/engine/agronomy.ts:613-624` now computes `amendmentCreditKgHa = amendmentNitrogenCredit(field, clock)` and applies it via `applyNutrientFlux(soilAfterRunoff, { applied: { nitrogenKgHa: amendmentCreditKgHa }, ... })`, which moves `nitrogenKgHa` and `nitrateNitrogenKgHa` together through the invariant-preserving flux (`src/farmbench/engine/soil.ts:517,770`). v2 45-day probe with planted corn + all four amendments: no throw, `nitrogenKgHa 3521.6` vs `nitrate 3185` (valid pools). `implementation-status.md:80` records the fix; `tests/unit/engine/tier0-season-crash-fixes.test.ts` is the regression suite.

**Residual:** see NEW RN-14 — the credit is now consistent but applied at full strength every tick.

**Fix / test:** none for the crash. Add the RN-14 rate test (below) to keep this closed.

---

## RN-2 — Critical — FIXED since v1 — Mycorrhizal uptake factor clamped

**v1 status:** Critical, open (uptakeFactor 1.12 pushed `physicalQuality` > 1 → `crop quality samples must be between 0 and 1`).
**Current status:** FIXED.

**Evidence:** `src/farmbench/engine/agronomy.ts:807-854` builds `physicalQualityRaw` and then `const physicalQuality = Math.max(0, Math.min(1, physicalQualityRaw))` at `:854`; `src/farmbench/engine/phenology.ts:453` also clamps via `clamp01`. The 45-day probe with mycorrhizal inoculant active completed with no `RangeError`. `implementation-status.md:78-80`.

**Fix / test:** none. Keep `tests/unit/engine/tier0-season-crash-fixes.test.ts` green.

---

## RN-3 — High — still-open — No profitable seed; shipped driver still books zero crop revenue

**v1 status:** High, open (0/3 profitable; driver books zero crop revenue).
**Current status:** still-open in both parts; partial related fixes landed.

**Evidence:** fresh `runScriptedFarmYear('1')` probe → `profitCents: -5,549,834`, `soldCropLots: 0`, `rejectedCropLots: 1`, `cropSaleRevenueCents: 0`. `docs/reference/scripted-year-baseline.json` shows `profitable: false` for seeds 1/2/3 (−5,549,834 / −5,007,120 / −4,858,164¢). `src/farmbench/runner/scripted.ts:548-554` still calls `sell_spot({ crop, quantity })` with no `lotId`, `dry_batch` or `scheduleHaul`; wet lots hit `ELEVATOR_REJECTED` (`src/farmbench/tools/registry/markets.ts:347-365`). Related fixes that DID land: harvest yield from `yieldPotential × quality` (`implementation-status.md:57-60`), machinery NAV exploit (`:51-55`), premium-to-cash grade table (`lat.md/enterprise-economics.md#Chains and sale paths`).

**Fix:** dry + deliver in `scripted.ts:548-554` (`manage_storage { action:'dry_batch', lotId }` then `sell_spot({ lotId, crop, quantity, scheduleHaul:true })`); regenerate baseline; enforce `soldCropLots > 0` and `cropSaleRevenueCents > 0` in `scripts/check-reference-year.ts` (currently only checks profit/hash/NAV at `:49`). Calibrate fixed costs/yields with external data before any profitability floor.

---

## RN-4 — High — still-open — Regenerative state absent from observation and levers

**v1 status:** High, open.
**Current status:** still-open (partial improvement: standing-cover alert now in observation).

**Evidence:** `FieldObservation` (`src/farmbench/engine/observe.ts:149-160`) and its builder (`:493-510`) still expose only id/acres/trafficable/water/temp/gdd/crop. `buildObservation` now spreads `intercropAlerts` into alerts (`:101,689`), but the message is generic and low-severity (`src/farmbench/engine/intercropping.ts:292-310`). `get_profit_levers` probe contained none of the five regenerative tools; lever catalog at `src/farmbench/engine/profit-opportunities.ts:17-140` confirms. `get_field_status` probe shape unchanged after setting no-till + amendments.

**Fix / test:** extend `FieldObservation` with `tillageSystem`, `compaction`, `soilNitrateKgHa`, amendment/intercrop summaries; add regenerative `PROFIT_OPPORTUNITIES` entries; escalate the cover-termination alert with `requires: 'terminate_intercrop'`. Test: assert new fields present after `set_tillage_system`/`apply_soil_amendment` and that `get_profit_levers` names `terminate_intercrop`.

---

## RN-5 — High — FIXED since v1 — Status-read schemas accept `fieldId`

**v1 status:** High, open (advertised schemas were `action`-only; `fieldId` not expressible).
**Current status:** FIXED.

**Evidence:** `src/farmbench/tools/input-schema-fallbacks.ts:24-59` defines `COMMON_TOOL_ARG_KEYS` including `fieldId`/`field_id`, and `fallbackArgKeysFor` (`:144-152`) merges them into every generated schema; `src/farmbench/tools/registry.ts:224,228,310` uses it for provider-facing schemas. v2 probe printed generated `get_amendment_status` schema with the expanded property set, and `get_amendment_status({ field_id })` returned real data. `implementation-status.md:112-116`.

**Fix / test:** none. Keep `tests/unit/tools/wave-a-schema-fallbacks.test.ts` green.

---

## RN-6 — High — FIXED since v1 — Per-species cover N credit is live (whole-field and zoned)

**v1 status:** High, open (published 55/70/25 credits dead; flat 3% of biomass banked).
**Current status:** FIXED.

**Evidence:** `src/farmbench/engine/intercropping.ts:247-260` uses `profile.nitrogenCreditKgHa` and `applyNutrients`; probe: clover termination moved nitrate 3185→3240 (+55 exactly). Zoned path also fixed: `src/farmbench/engine/crop-operations.ts:803-887` (`applyCoverTerminationNitrogen`, `zonedCoverTerminationNitrogenKgHa`, `applyCoverTermination`). `implementation-status.md:165-167` (Wave C), `tests/unit/tools/wave-c-regenerative.test.ts`.

**Fix / test:** none for the credit itself; see RN-14 for rate and RN-16 for maturity gating.

---

## RN-7 — High — FIXED (partial) — Per-tick residue/compaction/erosion; residual refusal gaps

**v1 status:** High, open (benefits required a till pass; fuelMultiplier 0; refusal partial).
**Current status:** main fix FIXED; named residuals still-open.

**Evidence (fixed):** new `tillagePolicySettlement` (`src/farmbench/engine/tillage-policy.ts:92-116`) settles residue/compaction per tick; agronomy calls it at `:434`, writes residue at `:694,713-716` and compaction at `:732-739`, and applies `erosionMultiplier` at `:695`. `implementation-status.md:166`, `wave-c-regenerative.test.ts`.
**Evidence (residual):** refusal at `src/farmbench/tools/registry-work-orders.ts:178-184` is tool-layer only, `no_till` only, no `reason`; probe on `strip_till` accepted a till order. `no_till.fuelMultiplier = 0` (`tillage-policy.ts:46-52`). `phosphorusStratification` still hard-codes `tillage: false` (`agronomy.ts:682-687`).

**Fix / test:** re-check in `applyFieldOperationCompletion`; extend refusal to all full-width-till-forbidding policies with a `reason`; small positive `no_till` fuel multiplier or documented "no pass"; policy-aware phosphorus stratification. Test: strip-till till order refused with reason; engine-level completion refuses bypass.

---

## RN-8 — Medium — FIXED since v1 — Zone rotation penalty reaches quality

**v1 status:** Medium, open (`rotationPenaltyForFieldZone` family dead code).
**Current status:** FIXED.

**Evidence:** `src/farmbench/engine/field-history.ts:360-383` adds `zonedRotationPenaltyFactor`, acre-weighting `rotationPenaltyForFieldZone` (`:338-354`); `src/farmbench/engine/agronomy.ts:23,971-975` multiplies it into `managementQuality`. Standard zone-less fields return 1, freezing legacy hashes. `implementation-status.md:166`, `wave-c-regenerative.test.ts`.

**Fix / test:** none. Keep the wave-C regression green.

---

## RN-9 — Medium — still-open — Crop plan/budget remain advisory arithmetic

**v1 status:** Medium, open.
**Current status:** still-open.

**Evidence:** `src/farmbench/engine/crop-plan.ts:52-83` (`cropPlanBudget`) is pure arithmetic on six caller numbers; header `:1-8` says plans are never enforced; `recordCropPlan` `:86-134` stores on `extendedSystems.cropPlans` (cap 50, `:33`). v2 probe: `expectedMarginCents: 4160000` vs real season −5.5M¢. No `tillageSystem` invariant. Cross-cutting: `record_farm_plan` forbids re-filing for the year (`implementation-status.md` still-open list).

**Fix / test:** price budget from catalog prices/yield band or label margin assumption-only; add `assertTillageSystem` to `src/farmbench/engine/state/invariants-extra.ts`; allow plan supersession.

---

## RN-10 — Medium — still-open (low impact) — Grazing advertised without availability gate; unit mismatch

**v1 status:** Medium, open.
**Current status:** still-open (low impact for this persona).

**Evidence:** `src/farmbench/tools/registry/intercropping.ts:43-69` has no availability predicate; `src/farmbench/engine/intercropping.ts:171-175` returns `UNKNOWN_HERD` for a missing herd (v2 probe with a real default herd id succeeded). Residual check `available <= RESIDUAL_MIN_CM * 100` (`:176-183`) mixes kg/ha with cm. Grazing is not required: `terminate_intercrop` works standalone.

**Fix / test:** add `available: state => state.livestock.length > 0` + `prerequisite: 'livestock'`; fix unit comparison. Test: grazing tool hidden when no herd.

---

## RN-11 — Medium — FIXED since v1 — Multi-year amendment persistence (biochar 730 days)

**v1 status:** Medium, open (truncated to application year).
**Current status:** FIXED.

**Evidence:** `src/farmbench/engine/soil-amendments.ts:76-96` (`isActive` uses `appliedYearIndex`/`untilYearIndex` and an absolute-day window); `:121-131` sets `untilDay = Math.min(730, clock.day + persistenceDays)` and `untilYearIndex = clock.yearIndex + Math.floor((untilDay - 1)/365)`. `implementation-status.md:166`, `wave-c-regenerative.test.ts`.

**Fix / test:** none.

---

## RN-12 — Medium — FIXED since v1 — Zoned cover termination banks N

**v1 status:** Medium, open (credit stored as fake history yield, no soil N).
**Current status:** FIXED.

**Evidence:** `src/farmbench/engine/crop-operations.ts:803-848,863-887` (see RN-6). `implementation-status.md:166`, `wave-c-regenerative.test.ts`. Residual: whole-field `terminate_cover` still stamps `lastTillage*` (`:881-887`).

**Fix / test:** extract shared N helper; remove `lastTillage*` stamping.

---

## RN-13 — Low — FIXED then inverted — Docs drift

**v1 status:** Low, open (docs said driver dries/delivers and 1/3 profitable; both false).
**Current status:** original drift FIXED, but new inverted drift introduced (see RN-15).

**Evidence:** `lat.md/validity-evidence.md:11` now correctly says all three seeds unprofitable; `lat.md/crops.md:47,55,67` now describe the fixed per-tick/per-species benefits. However `lat.md/runner-scripts.md:11` claims "The driver dries a wet harvest lot with `manage_storage` `dry_batch` before selling it through `sell_spot` with `scheduleHaul: true`" — false against `src/farmbench/runner/scripted.ts:548-554` and the v2 probe.

**Fix / test:** correct `runner-scripts.md:11` and `implementation-status.md`/`CHANGELOG.md` to match code, or actually fix the driver (RN-15). Re-run doc checks.

---

## NEW RN-14 — High — still-open — Amendment N credit applied at full strength every tick (soil-N inflation)

**Observed:** v2 45-day probe (planted corn + clover + all four amendments) ended with `nitrateNitrogenKgHa = 3185` and `nitrogenKgHa = 3521.6`, up from baseline ~35 kg N/ha — an increase of ~3,150 kg N/ha in 45 days. compost's profile credit is 18 kg N/ha (`src/farmbench/engine/soil-amendments.ts:15-23`).

**Root cause:** `amendmentNitrogenCredit` returns the full profile credit for each active record (`soil-amendments.ts:192-204`), and `src/farmbench/engine/agronomy.ts:613-624` applies that entire amount via `applyNutrientFlux` on **every tick** (4 ticks/day) for the whole 365-day persistence window. There is no per-day/per-tick fraction and no cumulative cap; a single compost application would add ~26,000 kg N/ha over a 365-day year. The mass-balance invariant still passes because both pools move together, so this is a silent calibration/exploit defect, not a crash.

**Intent:** `lat.md/crops.md#Soil amendments and biologicals` — "reports a slow-release N credit"; v1 RN-1 fix routed it through the canonical flux but did not make it slow.

**Fix:**
```ts
// soil-amendments.ts — expose a rate, not a lump
const creditPerTick = profile.nitrogenCreditKgHa / (profile.persistenceDays * 4);
```
and in `agronomy.ts:613-624` apply the rate, with a per-record cumulative cap at `profile.nitrogenCreditKgHa`. Add a regression test: apply compost on day 1, run 365 days, assert cumulative amendment N ≤ published credit × 1.1 and soil nitrate stays within a physically plausible band.

---

## NEW RN-15 — Medium — still-open — implementation-status/CHANGELOG overstate the sale-path fix

**Observed:** `agent-readiness/implementation-status.md:43-47` (F2) says the scripted driver now dries and delivers and all three seeds book crop revenue; `CHANGELOG.md:8` says the same. Fresh probe and source show the opposite: `src/farmbench/runner/scripted.ts:548-554` calls `sell_spot({ crop, quantity })` only, `cropSaleRevenueCents: 0`, one rejected lot. `grep` finds no `dry_batch`/`scheduleHaul` in `src/farmbench/runner/`. Git history of `scripted.ts` contains no such fix.

**Fix:** either implement the driver fix (RN-3) or retract the F2/CHANGELOG claims; add an assertion in `scripts/check-reference-year.ts` for `soldCropLots > 0` so the claim is enforced rather than asserted in prose. `lat.md/runner-scripts.md:11` must match whichever path is chosen.

---

## NEW RN-16 — Low — still-open — No termination maturity/biomass gate

**Observed:** `plantIntercrop` adds the full `forageKgHa` at planting (`src/farmbench/engine/intercropping.ts:126-127`) and `terminateIntercrop` banks the full per-species credit and 60% residue with no age check (`:233-274`). Probe: clover terminated on day 6 of a season still banked +55 kg N/ha and 1,440 kg/ha residue. An agent can plant, terminate immediately, and skip the 60-day competition penalty (`intercropFactor`, `:277-290`).

**Fix:** require `age >= 30` days (or a documented GDD threshold) in `terminateIntercrop`, or scale credit/residue by a biomass growth curve; reconcile with `cerealRyeImmobilizationPenaltyLbAc` (`src/farmbench/engine/nutrient-recommendations.ts`). Test: early termination returns `PRECONDITION_FAILED` or a reduced credit.

---

## Cross-cutting still-open items (relevance to this persona noted)

- **Fixed-cost/yield calibration** (`implementation-status.md:181-184`): directly blocks profitability (RN-3); needs external data.
- **`record_farm_plan` re-filing** (`implementation-status.md` still-open): low relevance — affects variance after a pivot, not `cropPlanBudget`.
- **`autoResumeDecision` never called / resume gates have no tool**: low relevance — this persona posts simple crop work orders.
- **File-length gate on six pre-existing files** (`implementation-status.md:184`): hygiene, not behavior.
- **`get_advice`/`executeCommand` intentionally unwired**: low relevance — the operations logbook is not part of this loop.
- **Water-rights `lastIrrigationDay` bug, `collect` productUnits, hoof_trim, co-op failure, automation NAV**: not applicable to a no-livestock, non-irrigating, non-co-op, no-automation crop persona.

## Suggested fix order (v2)

1. RN-14 (bound the N rate) and RN-15/RN-3 (restore real crop revenue) — these decide whether the persona can be calibrated at all.
2. RN-4 (observability) and RN-9 (honest budget) — make the loop agent-navigable.
3. RN-7 residual, RN-16, RN-10 (guards and honesty).
4. Re-baseline, add a persona regression scenario, and only then consider a profitability gate.
