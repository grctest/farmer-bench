# Findings and fixes — intercrop-grazing farmer (v3)

Severity ranked. Every finding states its disposition, the current v3 status, source evidence verified in this working tree (plus seed-1 probe observations), the exact fix and a regression test. IDs match the README and stage docs. All probes used fixed seed `1` through the public dispatcher; no live provider. This is a new prompt (60), so there is no v1/v2 folder for this exact persona; where a finding overlaps the related `regenerative-no-till-cover-crop-farmer` v2/v3 audits, that disposition is noted and re-derived below.

---

## IG-1 — High — NEW (still-open) — Grazed forage is valued at zero and derated to 50% quality

**Disposition:** NEW in this audit; the shared intercrop seam was audited from the crop side in `agent-readiness-v3/regenerative-no-till-cover-crop-farmer` but this feed-value defect was not covered there.
**Current status:** reproduced against current code.

**Evidence:** `grazeCoverCrop` adds only `feedReserveKg`:
```
livestock[herdIndex] = { ...herd, feedReserveKg: round(((herd.feedReserveKg ?? 0) + consumedKgHa * areaHa) * 100) / 100 }
```
(`src/farmbench/engine/intercropping.ts:214-220`); `feedReserveValueCents` is untouched. `feedQualityFromValue` returns its 0.5 floor at 0¢/kg (`src/farmbench/engine/livestock-reserves.ts:52,55-69`), and the nightly tick computes usable reserve as `(feedReserveKg + winterTopUpKg) * feedQuality` (`src/farmbench/engine/livestock-tick.ts:649-655,705-706`). Seed-1 probe (10 confined beef cows, vetch, 5-day graze): before graze `feedReserveKg 0, feedReserveValueCents 0, feedQuality.qualityScore 1`; after graze `feedReserveKg 20,234.28, feedReserveValueCents 0, feedQuality.qualityScore 0.5`. Half the feed benefit the persona exists to capture is silently discarded. `get_herd_status` exposes only the quality score, not usable kg or cover days.

**Fix:** in `grazeCoverCrop`, add `NOMINAL_FEED_VALUE_CENTS_PER_KG * addedKg` (30¢/kg, `livestock-reserves.ts:52`) to `herd.feedReserveValueCents` in the same update; or change `feedQualityFromValue` to treat a zero-value quantity-only reserve as nominal. Publish `usableFeedKg` and `feedDaysRemaining` from `reserveQualityReport` (`livestock-reserves.ts:254-308`) through `get_herd_status`.

**Test:** assert `feedReserveValueCents > 0` and `feedQuality.qualityScore >= 0.9` after one graze; assert `usableFeedKg === feedReserveKg × quality`; assert a grazed herd's cover days exceed an ungrazed control.

---

## IG-2 — High — NEW (still-open) — Cover grazing bypasses the documented rotational-grazing model

**Disposition:** NEW; architectural seam gap.
**Current status:** reproduced.

**Evidence:** `src/farmbench/engine/intercropping.ts:12` imports only `PADDOCK_REST_DAYS_REQUIRED` and `RESIDUAL_MIN_CM` from `grazing.ts`. `grazeCoverCrop` implements its own 21-day gap check (`:166-173`) and its own residual floor (`:179-187`) and never calls `checkRotation` (`grazing.ts:335-372`), `grazePaddock` (`:209-260`), `restPaddockGrowth`/parasite decay (`:274-323`) or `paddockGrowthKgHa` (`:143-162`). Those richer functions are live only through the separate paddock tools (`src/farmbench/tools/registry/housing.ts:383-439,486-509`). Companion fields never set `pastureAcres`, so daily pasture growth and stocking-pressure penalties (`src/farmbench/engine/livestock.ts:366-379`, `src/farmbench/engine/livestock-tick.ts:569-594`) do not see them; `forageKgHa` is a depletable stock. `lat.md/livestock-systems.md#Housing and grazing` promises rest/residual/parasite dynamics that this seam does not deliver.

**Fix:** build a `PaddockState` adapter from the companion field and route the bout through `checkRotation`/`grazePaddock`; persist `restDays`, `residualCm`, `parasiteLoad` and `forageCeilingKgHa` on `CoverGrazingRecord`/field, and decay parasites via `restPaddockGrowth` per elapsed rest day.

**Test:** overgrazed cover degrades `forageCeilingKgHa` and raises `parasiteLoad`; 21 rest days decay parasites by `PARASITE_DECAY_PER_REST_DAY ** 21`; fence-down/frozen-water gates refuse a cover graze.

---

## IG-10 — High — still-open (external data) — No profitable fixed-seed companion year

**Disposition:** same open cross-persona item as `agent-readiness-v3/regenerative-no-till-cover-crop-farmer` finding RN-3; re-derived here.
**Current status:** reproduced.

**Evidence:** full seed-1 strategy probe -> `profitCents: -5,536,437`, outcome `completed`, 1460 ticks; baseline `runScriptedFarmYear('1')` -> `-5,634,594`. Companion seed costs 128,000¢ (clover) / 104,000¢ (vetch) per 40 ac with no sale premium or practice payment. `lat.md/agent-readiness.md:27,35` and `lat.md/validity-evidence.md:11` defer profitability floors to external calibration. The feed half is understated by IG-1; the rye timing penalty (IG-7) is unmodeled, so the "punish mistiming" half of the profit story is also missing.

**Fix:** do not invent constants. Calibrate fixed costs/yields from external data or pay a verified grazed-cover practice through `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditPaymentCents`; enforce a profitability floor in `scripts/check-reference-year.ts`. Land IG-1 and IG-7 first.

**Test:** persona regression with a positive seed-1 margin and a lower margin for mistimed termination once calibration/payment exists.

---

## IG-4 — High — FIXED (partial) — Companion state readable, but only through one tool

**Disposition:** overlaps regenerative RN-4/RNV-2 (v3), re-derived.
**Current status:** headline FIXED, residuals open.

**Evidence:** fixed: `get_intercrop_status` is registered read-only on all phases (`src/farmbench/tools/registry/intercropping.ts:90-115`) and returns companion id, planting coordinates, grazing bouts and `qualityFactor` (probe: 0.93 clover). Residual: `get_field_status` row builder (`src/farmbench/tools/registry/observability.ts:158-192`) and `get_observation.fields[]` (`src/farmbench/engine/observe.ts:672-682,175-186`) carry no companion/forage/rest/termination keys (probe-confirmed). `get_intercrop_status` omits `forageKgHa`, rest countdown, age-vs-30-day gate and N credit. `FieldObservation.intercropCompanion` exists in the observation type but is only populated, not read by the field-status tool.

**Fix:** shared companion projection helper (stage 1 fix 1) used by `buildObservation`, `getFieldStatus` and `get_intercrop_status`; add `grazeEligible`/`terminationEligible` flags and a reason-bearing refusal payload.

**Test:** assert companion keys present in all three reads after planting and after grazing.

---

## IG-3 — Medium — NEW (still-open) — Residual gate uses a centimetre constant as a kg/ha threshold

**Disposition:** NEW; a narrower version of regenerative RN-10's "kg/ha vs cm" note.
**Current status:** reproduced.

**Evidence:** `RESIDUAL_MIN_CM = 8` (`src/farmbench/engine/grazing.ts:81`) is a sward height in cm, but `grazeCoverCrop` compares and subtracts `RESIDUAL_MIN_CM * 100` (=800) as if it were kg/ha (`src/farmbench/engine/intercropping.ts:180,184`). The number happens to leave ~800 kg/ha standing; the documented unit is wrong and there is no bulk-density conversion.

**Fix:** introduce `MIN_COVER_FORAGE_KG_HA` with an explicit provenance note, or convert residual cm to kg/ha through a published sward bulk density; use it in both the gate and the consumption cap.

**Test:** a bout that would leave forage below the dedicated floor is refused; the constant's unit is asserted in a unit test.

---

## IG-5 — Medium — still-open — Stale cover-ready signal and terminate lever after termination

**Disposition:** identical to regenerative v3 RNV-1; re-derived and confirmed for this persona.
**Current status:** reproduced.

**Evidence:** after a successful day-42 termination the seed-1 probe still shows `field:F-001:cover_ready` ("Cover crop clover is standing ... terminate to bank nitrogen", `kind: 'work_order'`, `requires: 'terminate_intercrop'`) in `get_observation`, and `get_profit_levers` still lists `terminate_intercrop`. Root cause: `enterpriseAlerts` checks only `field.intercrop === undefined` (`src/farmbench/engine/observe.ts:1878-1887`) and the lever checks only `field.intercrop !== undefined` (`src/farmbench/engine/profit-opportunities.ts:322-323,413-416`), while `intercropAlerts` correctly filters `terminatedYearIndex === undefined` (`src/farmbench/engine/intercropping.ts:302-320`). Probe: `intercropAlerts` count 0 vs the stale enterprise alert 1.

**Fix:** add `field.intercrop.terminatedYearIndex === undefined` (and age >= 30 for a "ready" signal) to both sites in `observe.ts` and `profit-opportunities.ts`.

**Test:** terminate a mature cover; assert no `cover_ready` alert, no terminate lever, and `PRECONDITION_FAILED` on a repeat call.

---

## IG-6 — Medium — NEW (still-open) — Grazing is not advertised as a discoverable action

**Disposition:** NEW.
**Current status:** reproduced.

**Evidence:** the provider core-tool cheat sheet lists `terminate_intercrop` and `plant_intercrop` but not `graze_cover_crop` (`src/farmbench/providers/prompt.ts:161-162`); `get_profit_levers` advertises only `terminate_intercrop` for the companion seam (`src/farmbench/engine/profit-opportunities.ts:64-69`). Seed-1 probe lever list contained no `graze_cover_crop`. The tool exists and is registered (`src/farmbench/tools/registry/intercropping.ts:43-71`) but a text-only agent following published hints can plant and terminate without ever grazing.

**Fix:** add `graze_cover_crop` to `EXPANSION_TOOL_NAMES` and to `visibleProfitOpportunities` when `livestock.length > 0 && fields.some(standing companion)`.

**Test:** with a herd and a standing companion, the lever list includes `graze_cover_crop`.

---

## IG-7 — Medium — NEW (still-open) — Rye immobilization penalty has no live caller

**Disposition:** NEW; a design-vs-reality gap named in the prompt's section 4.
**Current status:** reproduced.

**Evidence:** `cerealRyeImmobilizationPenaltyLbAc` returns 30 lb N/ac for a <10-day termination gap (`src/farmbench/engine/nutrient-recommendations.ts:150-173`) and is wired into `cornNitrogenRecommendation` only when `coverCropId === 'cereal_rye'` and `coverTerminationDaysBeforePlanting` is supplied (`:499-505`). The only production caller builds the recommendation with `{ previousCropId: 'corn' }` alone, for a fertilizer work-order warning (`src/farmbench/tools/registry-work-orders.ts:604-606`). No tool passes companion context, so late rye termination carries no N debit in either advice or settlement, contradicting `lat.md/nutrient-herd-detail.md#Recommendations`.

**Fix:** pass `field.intercrop` (companion id + `terminatedDay`) into the fertilizer recommendation and add a settlement-side immobilization debit when a rye companion is terminated <10 days before the next planting.

**Test:** rye terminated 5 days pre-plant lowers recommended N by 30 lb/ac and reduces soil N versus an early-terminated control.

---

## IG-8 — Medium — NEW (still-open) — Manure economics are pure and unposted; grazing bypasses the manure seam

**Disposition:** NEW.
**Current status:** reproduced.

**Evidence:** `manureHandlingEconomics` is explicitly "Pure and unposted" with no production caller (`src/farmbench/engine/grazing.ts:609-725`; grep finds only the definition). `grazeCoverCrop` credits manure as `manureKgHa × 0.02` N to soil (`src/farmbench/engine/intercropping.ts:195,208-210`), never increments `herd.manureKg`, and posts no handling cost. The manure-storage/compost seam documented in `lat.md/environmental-systems#Manure storage and valorization` is therefore bypassed for grazed manure.

**Fix:** increment `herd.manureKg` by `MANURE_KG_PER_HEAD_DAY × head × days` and either route through `applyFinishedCompost`/manure-storage or post the `manureHandlingEconomics` handling cost to the ledger.

**Test:** graze raises `herd.manureKg`; ledger shows a handling entry; soil N credit remains invariant-safe.

---

## IG-9 — Medium — FIXED (partial) — Per-species termination credit live; zoned parity missing

**Disposition:** overlaps regenerative RN-6/RN-12; re-derived.
**Current status:** main fix FIXED, zoned parity open.

**Evidence:** fixed: `terminateIntercrop` banks `profile.nitrogenCreditKgHa` through `applyNutrients` (`src/farmbench/engine/intercropping.ts:257-270`); seed-1 probe +55 kg N/ha exactly for clover. The whole-field `terminate_cover` work-order path uses the flat `coverCropNitrogenCredit(biomass × 3%)` and the zoned path a flat `ZONED_COVER_CREDIT_LB_AC = 30` (`src/farmbench/engine/crop-operations.ts:811-848,868-870`), not the companion profile. `terminateIntercrop` writes to `field.soil` only, with no `zoneSoils` distribution.

**Fix:** unify both settlement paths on `INTERCROP_PROFILES[companionId].nitrogenCreditKgHa` and distribute the credit across `field.zones` by acreage into `zoneSoils` when present.

**Test:** on a realism field, per-zone N equals the profile credit weighted by zone acres; both tool paths bank the same amount.

---

## IG-11 — Low — FIXED — Post-v2 seam fixes verified

**Disposition:** regenerative RN-5/RN-6/RN-10/RN-16 and v2 grazing findings.
**Current status:** FIXED in current tree.

**Evidence:** seed-1 probes confirm `fieldId`/`companionId`/`herdId`/`days` dispatch successfully through fallback schemas; `graze_cover_crop` is gated on `state.livestock.length > 0` (`src/farmbench/tools/registry/intercropping.ts:50-51`); the 30-day maturity gate refuses early termination (`intercropping.ts:50-51,254-256`); `intercropFactor` competition is applied and cleared (`agronomy.ts:866`); grazing records are bounded at 8 and invariant-checked (`intercropping.ts:47-48`, `src/farmbench/engine/state/invariants-extra.ts:350-365`).

**Fix/test:** none; keep the intercrop/graze regression suites green.

---

## IG-12 — Low — NEW (still-open) — Grazing is species-agnostic and small range herds are fragile

**Disposition:** NEW.
**Current status:** reproduced.

**Evidence:** `FORAGE_KG_PER_HEAD_DAY = 25` and `MANURE_KG_PER_HEAD_DAY = 12` apply to every species (`src/farmbench/engine/intercropping.ts:53-57`); `grazeCoverCrop` has no species/AU gate, so a layer flock can "graze" cover at 25 kg/bird/day. A seed-1 probe buying 5 `beef_cow_calf` on `housing: 'range'` showed the herd drop to 4 head on day 1 and 0 head by day ~21 from nightly fox raids (`FOX_RAID_TAKE_SHARE`, `src/farmbench/engine/housing-grazing.ts:220`), after which every graze returns `PRECONDITION_FAILED` because consumed forage is zero — a dead end the orientation tools do not warn about.

**Fix:** gate `graze_cover_crop` on a ruminant species and use `auPerHeadForSpecies`/daily forage allowance from `housing-grazing.ts:39-52` for consumption, or surface a range-herd viability warning in observation.

**Test:** a layer-only farm cannot graze cover; a small range herd's declining head count raises an explicit warning before the graze seam becomes unusable.

---

## Cross-cutting still-open items relevant to this persona

- Fixed-cost/yield calibration and profitability floors (`lat.md/agent-readiness.md:27,35`): directly blocks IG-10; needs external data or a product decision.
- Redundant/stale alert sources (`observe.ts` enterprise vs `intercropAlerts`): the general "multiple alert producers disagree" pattern is visible in this seam (IG-5).
- `autoResumeDecision` has no caller, water-rights last-irrigation-day, collect product units, fish price/catalog: not applicable to the companion-herd seam.

## Suggested fix order

1. IG-1 (feed-value credit) and IG-3 (residual unit) — cheap, locally implementable, directly restore the persona's feed benefit.
2. IG-4 + IG-6 + IG-5 (honest orientation, discoverable graze lever, no stale signals) — make the loop self-describing.
3. IG-7 + IG-8 (rye immobilization, manure trail) — restore the timing and nutrient semantics the docs promise.
4. IG-2 (route cover grazing through the paddock model) — larger change, do after the cheap correctness fixes.
5. IG-10 profitability path (external data or verified-practice payment) — the only item that makes the companion year "ready to profit."
