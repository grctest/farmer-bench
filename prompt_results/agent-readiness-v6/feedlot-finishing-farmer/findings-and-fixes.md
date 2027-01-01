# Findings and fixes — feedlot finishing farmer

All findings re-derived from the current tree on 2026-12-28. Evidence class is `source-verified` (including source-derived arithmetic) for every finding; no runtime probe was performed. Severity follows the brief: **Critical** (core-loop blocker, state corruption, harness crash, money mint), **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap), **Medium** (partial mechanic, hidden state, material agent friction), **Low** (localized schema/document/helper drift).

Resolved items confirmed and **not** re-reported: `buyLivestock` stamps a valid feeder age and `FEEDLOT_PURCHASE_WEIGHT_KG = 380`; one authoritative `livestockSaleGate` on the documented outlets; `removeHeadAndValue` caps write-downs at book value; `breedable`/`breedingSpeciesForHerd`/`herdBreedingSpecies` return null for `feedlot` and `FEEDLOT_NOT_BREEDABLE` guards breeding.

---

## FF-01 (Medium) — Feedlot finishing phase is priced on the cow-calf age curve, and can be bypassed

- **Prompt lead:** "FL-01 — finishing ration is phase-penalized on the shared cow-calf age curve (`cattlePhaseForAgeDays`) until day 365". Confirmed open.
- **Where:**
  - `src/farmbench/engine/livestock-ration.ts#cattlePhaseForAgeDays` (lines 135-142): starter ≤90, grower ≤365, finisher >365.
  - `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` (lines 343-356): `expected = cattlePhaseForAgeDays(herd.daysSinceBirth)`; the whole check is gated on `feedLot.phase !== undefined`.
  - `src/farmbench/tools/livestock/registry-livestock.ts` feed handler (lines 837-846) uses the same age curve for the `expectedFeedPhase` readout.
  - `src/farmbench/engine/livestock-growth.ts#weightAtAgeKg` (lines 172-201) and `ageFromWeightDays` (234-252): a bought feeder is age 180 but weighs 380 kg, while `weightAtAgeKg('feedlot', 180) = 650`.
- **Why it matters:** a 180-day finish that starts at age 180 ends at age 360, so the age curve never reaches `finisher`. An agent that follows the documented starter→grower→finisher sequence and declares `phase: 'finisher'` at placement pays `cattlePhaseGainFactor = 0.8` for the entire finish (≈202.5 days instead of ≈162). An agent that omits `phase` pays no phase penalty at all. Meanwhile `cohortStatus.stage` (weight share ≥ 0.75 → `finisher`) and `ageClassForAge(180) === 'mature'` disagree with the age curve, so the agent gets three stage vocabularies for one animal.
- **Fix:** define feedlot phase bands from **days on feed** (e.g. `daysOnFeed = daysSinceBirth - purchaseAgeDays`, 0-60 starter, 60-120 grower, >120 finisher) and use that single authority in `herdDiscipline`, the feed response and `speciesStageReport`. Remove the `feedLot.phase !== undefined` bypass: predict the expected phase from persisted state and apply the factor when the persisted bin does not contain the expected phase (mirrors the broiler check). Keep a separate `FEEDLOT_PLACEMENT_AGE_DAYS` constant so the curve age and the purchase age stop being conflated.
- **Positive regression:** a newly purchased feedlot (age 180, weight 380) reports `expectedFeedPhase: 'grower'` with `phaseGainFactor = 1`; after 120 days on feed, `phase: 'finisher'` matches with factor 1; feeding `phase: 'starter'` mid-finish yields `gainMultiplier 0.8` on the Night tick.
- **Negative regression:** omitting `phase` on a feed whose persisted components do not match the expected phase still yields the 0.8 Night `gainMultiplier` (the bypass is closed), and does not alter a properly phased feed.

---

## FF-02 (Critical) — Restocked feedlot inherits the finished weight; repeatable money mint

- **Where:**
  - `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` (lines 2305-2314): `avgWeightKg` is written only when `purchaseWeightKg !== undefined && herd.avgWeightKg === undefined`.
  - `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock` (lines 2976-3045): a full sale leaves the herd row (`head: 0`) in `state.livestock`.
  - `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` (lines 140-255): clears `cohorts`/`individuals` at `remainingHead === 0` but does not clear `avgWeightKg`, `daysSinceBirth`, `feedLot`, `feedQuality`, or `healthPct`.
  - `buyLivestock`'s `existingIndex = state.livestock.findIndex(h => h.speciesId === speciesId)` (line 2200) therefore hits the zero-head herd on the next purchase.
- **Why it matters:** after finishing batch 1 (avgWeightKg 650), sell it out and call `buy_livestock { species: 'feedlot', head: 60 }` again. The existing row gains 60 head at 120,000 c/head (plus starter feed) but keeps `avgWeightKg = 650` and `daysSinceBirth ≥ 342`. After the 6-day arrival standstill the herd is `ready` (`share = 1.0`), so `process_livestock` + `sell_product` (≈186,577 c/head) or the live cull sale (≈228,867 c/head) pays out with **no feeding**. That is a repeatable 6-day money mint of ≈66k–108k c/head that fits many times into the 365-day horizon. The stale `feedLot.components` also keeps a previous ration seam on the new batch.
- **Fix:** on the `existingIndex` restock branch, when `herd.head === 0` (or whenever a new `purchase` movement is written), reset the batch lifecycle fields to the purchase state: `avgWeightKg = purchaseWeightKg` (380), `daysSinceBirth = purchaseAgeDays` (180), clear `feedLot`, `feedQuality`, `conditionScore`, `healthPct` to the new-stock baseline, and clear any herd-scoped ration/phase stamps. Alternatively prune zero-head herds in `sellLivestock` so restocks allocate a fresh herd id via `allocateHerdId`. Add an invariant that a zero-head herd carries no stale `avgWeightKg`.
- **Positive regression:** buy 60 → feed to 650 kg → sell all → re-buy 60; the new row reports `avgWeightKg === 380`, `daysSinceBirth === 180`, no `feedLot` seam, and `process_livestock` returns `NOT_READY` until the new batch is fed past 455 kg.
- **Negative regression:** a first-ever purchase is untouched (380 kg, 180 days); a partial sale followed by a top-up keeps the existing batch's live weight.

---

## FF-03 (Medium) — Caller `transitionDays` suppresses the ration-switch acidosis penalty

- **Prompt lead:** "FL-02 — caller `transitionDays` suppresses the ration-switch penalty". Confirmed open.
- **Where:** `src/farmbench/tools/livestock/registry-livestock.ts` feed handler (lines 695-702): `const abrupt = rationChanged && transitionDays < 7;` and the `lastRationChangeYearIndex/Day` stamp is written only under `if (abrupt)` (lines 953-962). `src/farmbench/engine/livestock-ration.ts#rationSwitchPenalty` (444-460) is then the only reader.
- **Why it matters:** an agent can change a ration abruptly and pass `transitionDays: 7` to skip the 7-day, 0.6 health/day acidosis window entirely. Conversely, the model cannot actually represent a gradual transition (only a stamp at fill time). The transition-day value is caller testimony about a persisted event, which violates the state-derived discipline used everywhere else.
- **Fix:** remove the caller-controlled gate; stamp `lastRationChange*` whenever `components`/`rationId` change from the persisted `feedLot`. If gradual transitions are intended, persist an explicit transition plan (target components, start ordinal) and derive the penalty from the persisted elapsed days rather than a caller-supplied number. Echo `transitionDays` as `ignoredArgs`.
- **Positive regression:** an abrupt switch with `transitionDays: 7` still stamped → `rationSwitchPenalty.active === true` for 7 days and the Night notice fires; after 7 persisted days it clears.
- **Negative regression:** re-feeding the same components does not reset `lastRationChange*` or revive the penalty; a caller-supplied `transitionDays` never changes persisted state.

---

## FF-04 (Medium) — Gain ceiling applied per day to a per-tick gain

- **Where:** `src/farmbench/engine/livestock-tick.ts#finalizeHerdTick` (lines 553-567) compares a per-tick `feedGainKg` with `cohortGrowthPotentialKg(herd.speciesId, startingWeightKg)` (`src/farmbench/engine/livestock-health.ts`, lines 334-347), which returns the **daily** ceiling (`min(COHORT_DAILY_GAIN_KG, remaining, dailyGainCeilingKg)`). The per-head detail path (`src/farmbench/engine/livestock-cohorts.ts#advanceAnimalsGrowth`, lines 689-700) correctly scales by `0.25`.
- **Why it matters:** at a full feedlot ration (10 kg/head/day → 2.5 kg/tick, FCR 6) the tick gain is 0.4167 kg/tick = **1.6667 kg/day**, above both `peakDailyGainKg = 1.5` and `dailyGainCeilingKg('feedlot', 380) = 1.4585`. The ceiling only binds when the remaining weight is under ≈0.42 kg. A finished 380→650 kg batch takes ≈162 days rather than the ≈185 days the published ceiling implies, so the advertised curve and the actual weight path diverge.
- **Fix:** compare the tick gain with a tick-scaled ceiling, e.g. `cohortGrowthPotentialKg(...) * 0.25`, mirroring `advanceAnimalsGrowth`; or compute `gainKg` on a daily basis before dividing by four. Add a regression check that daily gain never exceeds `peakDailyGainKg` for a fully fed batch.
- **Positive regression:** a full-ration 380 kg feedlot gains ≤ 1.4585 kg/day (≤ 0.3646 kg/tick) and reaches 650 kg in ≥ 185 days; `cohortStatus.daysToMarket` matches the realised finish.
- **Negative regression:** an under-fed herd's gain is still feed-limited (0.4 kg/tick feed gain with a 0.25 ceiling below it only when the ceiling is the smaller term); a 2 kg feed reserve still produces proportional gain.

---

## FF-05 (Low) — FCR readouts disagree with the Night tick

- **Prompt lead:** "FL-03 — FCR readouts disagree with the Night tick". Confirmed open.
- **Where:** the Night tick uses `calibratedFeedConversionRatio('feedlot') = 6` (`src/farmbench/engine/livestock-tick.ts:1528-1533`; `calibrated-livestock.ts:270`; `SPECIES_LIFECYCLE_BASELINES.beef_feedlot.feedConversionRatio = 6`). `cohortStatus` and `get_herd_status` report 6. `manage_livestock action=growth_curve` → `speciesStageReport` (`src/farmbench/engine/livestock-growth.ts:369-402`) reports `feedConversionAtWeight('feedlot', weight)` = 6.20 at 380 kg and 7.2 at 650 kg.
- **Why it matters:** an agent planning feed needs from the growth readout gets 6.2–7.2 kg feed/kg gain while the tick actually converts at 6.0 — a 3–20% mismatch that worsens as the animal finishes. The prompt's named helper `feedConversionAtWeight` is **not** a live feedlot growth input at all (it is only used by broiler grade helpers and readouts).
- **Fix:** pick one authority. Either (a) make the Night tick use `feedConversionAtWeight(herd.speciesId, startingWeightKg)` so weight-dependent FCR is real (and add it to `cohortGrowthPotentialKg`), or (b) make `speciesStageReport` and any weight-based readout report `calibratedFeedConversionRatio`. In either case `growth_curve` and `get_herd_status` must agree.
- **Positive regression:** for the same feedlot state, `growth_curve.feedConversionRatio === cohortStatus.feedConversionRatio ===` the FCR used by `finalizeHerdTick` (assert via a pure helper test rather than a dispatcher probe).
- **Negative regression:** a 650 kg pen does not report a lower FCR than a 380 kg pen under the flat-6 authority.

---

## FF-06 (Low) — Latent feedlot wean-age / premium entries

- **Prompt lead:** "FL-04 — feedlot wean-age/premium entries remain latent". Confirmed open.
- **Where:** `src/farmbench/engine/livestock-growth.ts#WEAN_MIN_AGE_DAYS` (lines 256-262) includes `feedlot: 180`; `weanedHeadPremiumCents` (lines 356-363) computes `curve.weanWeightKg * head * 20 = 5,000·head` for `feedlot` if `herd.weanedHead` is set. `weanEligibility` (287-323) explicitly rejects `feedlot`, and `weanFollowup` rejects it with `WEAN_NOT_READY`; `weanedSaleProductId('feedlot')` returns null.
- **Why it matters:** the wean-premium path is not reachable through the weaning tool today, but `weanedHeadPremiumCents` and `totalWeanedHeadPremiumCents` would pay a phantom 5,000 c/head onto NAV and `sellLivestockProduct` if any future path (or a loaded/legacy seam) sets `weanedHead` on a feedlot. The one `WEAN_MIN_AGE_DAYS.feedlot` entry is also overloaded as the purchase-age floor in `buyLivestock`, which is why the age/curve mismatch in FF-01 exists.
- **Fix:** remove `feedlot` from the wean-premium/eligibility tables (keep a dedicated `FEEDLOT_PLACEMENT_AGE_DAYS = 180` constant used by `buyLivestock` and the growth curve), or make `weanedHeadPremiumCents` return 0 for `feedlot`. Add an invariant that a `feedlot` herd cannot carry `weanedHead > 0`.
- **Positive regression:** `weanedHeadPremiumCents('feedlot', 10) === 0`; `WEAN_MIN_AGE_DAYS` has no feedlot entry; a feedlot purchase still stamps age 180.
- **Negative regression:** `weanedHeadPremiumCents('beef_cow_calf', 10)` is unchanged; a `feedlot` herd with a forged `weanedHead: 10` is rejected by the invariant.

---

## FF-07 (High) — Undocumented `processor_delivery` outlet skips readiness and pays on a live-weight basis

- **Where:**
  - `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` action `processor_delivery` (lines 513-820) — reachable because the generated `manage_livestock` schema has no action enum.
  - Payout at lines 756-760: `auctionBookValueCentsPerHead(herd) × gradeMultiplier(deliveryGrade)`, where `auctionBookValueCentsPerHead` (lines 142-168) prices **live** kg × 0.74 and a condition factor, not the carcass basis.
  - No `cullClassForHerd(...) === 'not_ready'` check (contrast `markets.ts:2046-2057` and `animal-care.ts:1344-1356`).
  - Not listed in `MANAGE_LIVESTOCK_ACTIONS` (`registry-livestock.ts:3660`) nor the `manage_livestock` description (`livestock.ts:131`).
- **Why it matters:** an agent that guesses `action: 'processor_delivery'` gets a different (higher) quote for the same animal and can deliver an unfinished feedlot: at 650 kg the 0.74 live basis pays ≈222,689 c/head against the documented `send_to_processing`/`sell_product` carcass basis of ≈186,577 c/head (+19%), and at 380 kg it can be sold before the 0.62-dressing/carcass readiness gate would permit. This is an economically exploitable outlet divergence.
- **Fix:** either route `processor_delivery` through the same `livestockProductLotAmounts` (carcass lb via `dressingShareFor`) and `cullClassForHerd` readiness gate as `send_to_processing`, or delete the action. If kept, add it to `MANAGE_LIVESTOCK_ACTIONS` and the tool description so it is discoverable and testable.
- **Positive regression:** for a 650 kg, complete-ration, healthy feedlot herd, `processor_delivery` and `send_to_processing` return the same per-head payout (± rounding) at the same grade.
- **Negative regression:** a 400 kg feedlot returns `NOT_READY` on `processor_delivery` with no head/cash change, exactly as on `send_to_processing`.

---

## FF-08 (High) — Finished-carcass outlet pays less than the live cull outlet

- **Where:**
  - `src/farmbench/engine/livestock-breeding.ts#DEFAULT_CULL_PRICE_CENTS_PER_KG.feedlot = 463` (line 132), `defaultCullPriceCentsPerHead` (149-168), `cullValueCents` (87-107, condition factor 0.8 at default condition 3).
  - `src/farmbench/engine/livestock-processing.ts#MEAT_DRESSING_SHARE.feedlot = 0.62` (line 53) and the `graded-carcass` catalog base price `210 c/lb` (`src/farmbench/catalog/data/products/livestock.json`).
  - `manage_livestock action=sell` → `sellLivestock` (registry-livestock.ts:2770-3045) uses the live cull price with no maturity gate.
- **Why it matters (source-derived arithmetic):** at 650 kg, live sale = `650 × 463 × 0.8 = 240,760` cents gross → after 2% commission and 3% standard transport shrink ≈ **228,867** c/head. Graded carcass = `650 × 0.62 × 2.20462 × 210 = 186,577` cents (prime, before welfare/procedure multipliers). A finishing strategy that "sells at weight" through the advertised carcass route is dominated by simply selling the live animal — by ≈23%. An agent optimising the run learns to bypass the finishing outlet entirely.
- **Fix:** rebalance the two published prices at their source (raise the `graded-carcass` base price and/or lower the feedlot live cull price) so the carcass outlet is at least equal to the live cull value on a finished animal, then add a methodology check relating a finished carcass payout to the live basis (mirroring `METHODOLOGY_CHECKS` in `src/farmbench/validity/methodology.ts`).
- **Positive regression:** at 650 kg, prime, healthy, `send_to_processing`/`sell_product` net ≥ `manage_livestock action=sell` net; a 400 kg pen is still cheaper live than a 650 kg pen.
- **Negative regression:** a 350 kg feeder sold live still receives the lighter live value, and carcass price does not exceed live price at early weights.

---

## FF-09 (Low) — Movement certificate reused across a restocked consignment

- **Where:** `src/farmbench/engine/livestock-movements.ts#certificateForHerd` (lines 439-478) returns the latest movement with any non-empty `certificateId`, regardless of whether it was issued for the latest purchase. `sellLivestock` leaves a zero-head herd row, so a restock appends a new `purchase` movement next to the old certificate.
- **Why it matters:** after a full sale and re-buy, the new consignment passes `CERTIFICATE_REQUIRED` on the strength of the previous consignment's certificate. The standstill is still enforced (a fresh purchase movement is appended), so the compliance gap is bounded, but the certificate no longer proves movement paperwork for the current animals.
- **Fix:** require a certificate issued at or after the latest `purchase` movement's ordinal (and ideally scoped to the movement's head), or reset `herd.movements` certification history when a batch is fully replaced by pruning/minting a new herd id.
- **Positive regression:** after a full sale and restock, the sale gate returns `CERTIFICATE_REQUIRED` even though an old certificate exists; issuing a new movement clears it.
- **Negative regression:** a single batch that obtained its certificate after purchase is unaffected.

---

## FF-10 (Medium) — Ration opt-in argument is advertised by the rejection but not schema-admitted

- **Where:** `src/farmbench/tools/livestock/registry-livestock.ts` feed handler reads `rationPolicy`/`ration_policy` (653-654), `allowIncompleteRation`/`allow_incomplete_ration` (654-656), `allowHazard` (663, 733, 753), and returns `optInArg: 'allowIncompleteRation'` in the `RATION_INCOMPLETE` rejection (line 677). None of these keys appear in `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` / `COMMON_TOOL_ARG_KEYS` or in `src/farmbench/tools/registry.ts#VALIDATION_ARG_KEYS` (676-691).
- **Why it matters:** the `manage_livestock` validation schema is closed (`additionalProperties: false`). An agent that follows the rejection ("opt in to accept the output haircut" with `allowIncompleteRation: true`) receives `VALIDATION_ERROR` instead of a successful feed. The only way through the strict-ration path is to not use it. Similarly `rationPolicy: 'strict'` and `allowHazard` cannot be expressed, so the documented strict-ration and hazard-opt-in behaviour is unreachable through the public schema.
- **Fix:** add `allowIncompleteRation`, `allow_incomplete_ration`, `rationPolicy`, `ration_policy`, `allowHazard`, `allow_hazard` to the per-tool key table (`TOOL_ARG_KEYS_BY_NAME['manage_livestock']` or `COMMON_TOOL_ARG_KEYS`) so both the exported schema and the closed validation schema admit them; re-run the schema-parity check.
- **Positive regression:** `validateToolArgs(manage_livestock, { action: 'feed', allowIncompleteRation: true, ... })` returns `ok: true`, and the handler returns `OK` with the output haircut.
- **Negative regression:** an unrelated unknown key on `manage_livestock` is still rejected with `VALIDATION_ERROR` (`additionalProperties:false` retained).

---

## FF-11 (Low) — `buy_livestock` description advertises an unresolved `beef_feedlot` alias

- **Where:** `src/farmbench/tools/livestock/livestock.ts:150` describes the species as "`feedlot` or alias `beef_feedlot`", but `SPECIES_ID_ALIASES` in `src/farmbench/engine/calibrated-livestock.ts` (lines 128-149) has `feeder`, `feeder_cattle`, `feedlot_cattle` and no `beef_feedlot`. The exported schema's `species` union is `ANIMAL_IDS` (which contains `feedlot`, not `beef_feedlot`), so a schema-driven provider cannot even send it.
- **Why it matters:** a provider that reads the prose will attempt `beef_feedlot`, receive a validation rejection from the union (or `UNKNOWN_SPECIES` from a permissive path), and may conclude the feedlot enterprise is unavailable.
- **Fix:** add `beef_feedlot: 'feedlot'` to `SPECIES_ID_ALIASES` (and cover it in the schema-union/alias test), or delete the alias claim from the description.
- **Positive regression:** `canonicalSpeciesId('beef_feedlot') === 'feedlot'`; the buy tool description and the alias map agree.
- **Negative regression:** `canonicalSpeciesId('beef_dairy')` still returns the unknown key and `buyLivestock` returns `UNKNOWN_SPECIES` with state unchanged.

---

## Severity summary

| ID | Severity | Subject | Stage |
|---|---|---|---|
| FF-02 | **Critical** | Restock inherits finished weight (repeatable money mint) | 5 |
| FF-07 | High | `processor_delivery` basis + missing readiness gate | 4 |
| FF-08 | High | Live cull outlet out-pays graded-carcass finishing outlet | 4 |
| FF-01 | Medium | Cow-calf age curve mislabels feedlot phases; `phase` omitted bypasses | 2 |
| FF-03 | Medium | Caller `transitionDays` suppresses switch acidosis | 3 |
| FF-04 | Medium | Daily gain ceiling applied per day to a per-tick gain | 2 |
| FF-10 | Medium | Ration opt-in argument not schema-admitted | 3 |
| FF-05 | Low | FCR readouts disagree with the Night tick | 2 |
| FF-06 | Low | Latent feedlot wean-age / premium entries | 5 |
| FF-09 | Low | Movement certificate reused across consignments | 4 |
| FF-11 | Low | `beef_feedlot` alias advertised but unresolved | 1 |

---

# Implementation status

Implemented on 2026-12-31 against the current tree. Every finding FF-01..FF-11 is now **Implemented and verified**.

| ID | Severity | Status | Files and symbols changed | Test / probe evidence | Intentional behavior change |
|---|---|---|---|---|---|
| FF-01 | Medium | **Implemented and verified** | `src/farmbench/engine/livestock-ration.ts#FEEDLOT_PLACEMENT_AGE_DAYS`, `#FEEDLOT_PHASES`, `#feedlotPhaseForDaysOnFeed`, `#cattlePhaseForHerd`, `#cattleDeclaredPhase`; `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`; `src/farmbench/tools/livestock/registry-livestock.ts` feed handler; `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd`; `src/farmbench/engine/livestock-sale-gate.ts` | `tests/unit/entity-readiness/animals-feedlot-cattle.test.ts` ("FL-03 nightly phase discipline" positive/negative/omit-phase tests) | Feedlot phase is measured in days on feed, not age from birth; omitting `phase` no longer bypasses the nightly phase check. |
| FF-02 | Critical | **Implemented and verified** | `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` (restock branch resets weight/age/ration/condition/health/second-batch individual fields); `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` (clears per-batch lifecycle fields when remaining head reaches 0) | `tests/unit/agent-readiness-v6-feedlot-finishing-farmer.test.ts` FF-02 positive and negative tests | A full sale followed by a restock starts at 380 kg / 180 days with no inherited ration seam; a top-up on a live batch keeps the existing weight/age. |
| FF-03 | Medium | **Implemented and verified** | `src/farmbench/tools/livestock/registry-livestock.ts` feed handler: `abrupt = rationChanged`; `transitionDays`/`transition_days` echoed in `ignoredArgs` | new FF-03 positive/negative tests; `tests/unit/engine/livestock-nutrition-water.test.ts` ("caller transitionDays claim does not suppress it"); `tests/unit/engine/livestock-husbandry-rewards.test.ts` | `transitionDays` is accepted for compatibility but ignored; any actual ration change stamps the 7-day acidosis clock from persisted state. |
| FF-04 | Medium | **Implemented and verified** | `src/farmbench/engine/livestock-tick.ts#finalizeHerdTick` (tick gain ceiling scaled by `/4`) | new FF-04 test: full-ration 380 kg pen gains 0.3646 kg/tick ≤ 1.4585/4 and reaches the published daily ceiling | Realised daily gain now respects the published 1.4585 kg/day feedlot ceiling; finish time lengthens to the documented ~185 days. |
| FF-05 | Low | **Implemented and verified** | `src/farmbench/engine/livestock-growth.ts#speciesStageReport` (uses `calibratedFeedConversionRatio`, fallback `feedConversionAtWeight`); `src/farmbench/engine/livestock-health.ts#cohortStatus` already used the calibrated ratio | new FF-05 test: `speciesStageReport('feedlot', 240, 380).feedConversionRatio === 6 === cohortStatus(...).feedConversionRatio`; `animals-feedlot-cattle.test.ts` cohort FCR test | `growth_curve`/`get_herd_status` now agree on the flat calibrated feedlot FCR of 6 instead of the weight-scaled 6.2/7.2 readout. |
| FF-06 | Low | **Implemented and verified** | `src/farmbench/engine/livestock-growth.ts#FEEDLOT_PLACEMENT_AGE_DAYS` (new dedicated constant), `#WEAN_MIN_AGE_DAYS` (feedlot entry removed), `#weanedHeadPremiumCents` (returns 0 for feedlot); `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` (rejects feedlot `weanedHead > 0`); callers updated (`registry-livestock-sales.ts`, `livestock-sale-gate.ts`, `livestock-cohorts.ts`, `livestock-ration.ts`) | new FF-06 positive/negative tests | Feedlot stock has no weaning age/table entry, earns no weaned-head premium, and a forged `weanedHead` fails the invariant. |
| FF-07 | High | **Implemented and verified** | `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` action `processor_delivery` (adds feedlot `NOT_READY` gate and shares `carcassLotCents`/`livestockProductLotAmounts` basis); action advertised in `MANAGE_LIVESTOCK_ACTIONS` and the `manage_livestock` description | `tests/unit/entity-readiness/animals-feedlot-cattle.test.ts` ("FL-02 carcass outlet parity" positive/negative) | `processor_delivery` now refuses unfinished feedlot pens and pays the same carcass basis as `send_to_processing`. |
| FF-08 | High | **Implemented and verified** | `src/farmbench/engine/livestock-breeding.ts#DEFAULT_CULL_PRICE_CENTS_PER_KG.feedlot` rebalanced 463 → 345 c/kg; `src/farmbench/validity/methodology.ts#finishedCarcassOutlet` added to `METHODOLOGY_CHECKS` | new FF-08 positive (650 kg prime carcass ≥ live net), negative (350 kg live > standard carcass) and methodology-check tests | Feedlot live cull price is lower; at a finished 650 kg prime pen the graded-carcass outlet now out-pays live, while a light pen still prefers the live outlet. |
| FF-09 | Low | **Implemented and verified** | `src/farmbench/engine/livestock-movements.ts#certificateForHerd` requires a certificate issued at or after the latest `purchase` movement ordinal | new FF-09 positive/negative tests | A restocked consignment cannot reuse the previous batch's movement certificate; issuing a new movement after the purchase clears the gate. |
| FF-10 | Medium | **Implemented and verified** | `src/farmbench/tools/input-schema-fallbacks.ts` (documented feed opt-ins in the per-tool key table and source handler audit) | new FF-10 positive/negative tests; `tests/unit/engine/agent-sales-readiness-v2-milk-scc.test.ts` F-09 | `allowIncompleteRation`/`rationPolicy`/`allowHazard` (and snake_case aliases) are schema-admitted while unknown keys remain rejected. |
| FF-11 | Low | **Implemented and verified** | `src/farmbench/engine/calibrated-livestock.ts#SPECIES_ID_ALIASES` (`beef_feedlot: 'feedlot'`) | new FF-11 positive/negative tests; `animals-feedlot-cattle.test.ts` alias test | `beef_feedlot` resolves to `feedlot`; unknown species still returns `UNKNOWN_SPECIES` without state change. |

## Verification commands and results

- `bun test tests/unit/agent-readiness-v6-feedlot-finishing-farmer.test.ts` — **17 pass, 0 fail**
- `bun test tests/unit/entity-readiness/animals-feedlot-cattle.test.ts tests/unit/v6-livestock-sales.test.ts` — **54 pass, 1 fail** (pre-existing unrelated failure: "forged vet clearance cannot shed a retired herd quarantine"; the active herd fixture never carries `quarantineUntilDay: 100`)
- `bun test tests/unit/w2-sale-gates.test.ts tests/unit/entity-readiness/animals-feedlot-cattle.test.ts` — **42 pass, 0 fail**
- `bun test tests/unit/engine/livestock-nutrition-water.test.ts tests/unit/engine/livestock-husbandry-rewards.test.ts` — **31 pass, 2 fail** (both pre-existing unrelated failures: "cattle mineral fed to sheep books the dose and poisons on a curve"; "cold brooders smother chicks; correct brooders hold the batch")
- `bun test tests/unit/entity-readiness/animals-feedlot-cattle-consequences.test.ts` — **14 pass, 0 fail**
- `bunx biome check <all touched files>` — **exit 0** (warnings only)

No `lat.md` file was modified, so `lat check` was not run. No golden/reference artifacts were regenerated; the feedlot catalogue base price for `graded-carcass` is unchanged, so no reference artifact is stale.
