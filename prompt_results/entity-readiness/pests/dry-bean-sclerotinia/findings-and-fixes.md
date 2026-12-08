# Findings and fixes - dry bean sclerotinia

Severity counts (original): Critical 0, High 0, Medium 2, Low 3. All findings are
**source-verified** with the fixed setup (seed 42, current ruleset, standard
diversified farm, 365 days); runtime was not re-probed.

Severity counts after the enhancement pass: Critical 0, High 0, Medium 2,
Low 3 (S-04 invalidated as already fixed, NEW-01 added; see
[Enhancement pass summary](#enhancement-pass-summary)).

---

## S-01 - Persisted infection pressure and leaf wetness never decay

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/agronomy.ts:1973-1975`
  (`infectionPressure`/`leafWetnessHours` included only when pressure > 0),
  `src/farmbench/engine/crop-zones.ts:1533-1545` (`withStandTelemetry` writes
  only defined fields).
- **Why it matters:** once a wet day infects a stand, `stand.infectionPressure`
  keeps the season peak and `stand.leafWetnessHours` keeps the last wet reading
  even through a long dry spell. Harvest (`crop-completion-harvest.ts:1049-1052`)
  and the head-rot alert (`observe-alerts.ts:1263-1266`) consume those sticky
  values, so a late-season dry-down cannot reduce the booked loss and a spray
  after the fact is credited against an old peak.
- **Exact fix:** write the telemetry every tick (including zero) or persist a
  decayed cumulative severity (e.g. `infectionPressure = max(0, prior * decay
  + today)`) and use that at harvest.
- **Positive regression scenario:** infect a dry-bean stand during flowering,
  then run 20 dry days; assert the harvest pressure is lower than the peak and
  the head-rot alert clears.
- **Negative regression scenario:** keep continuous wetness; assert the
  harvest pressure remains high and the settled loss is unchanged.
- **Re-verified:** `agronomy.ts:1973-1975`, `crop-zones.ts:1534-1545`,
  `crop-completion-harvest.ts:1049-1052`, `observe-alerts.ts:1263-1266`
  (source-verified). The merge still copies only defined keys, and the tick
  still omits both fields when infection pressure is zero.
- **Fix assessment:** valid as written. Decay at the write site so harvest, the
  head-rot alert and the spray-window pressure all read the same decayed value.

---

## S-02 - Published 3,200¢/acre control cost is never charged from state

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/agronomy.ts:770-812`
  (`weedCompletionCharges` skips non-weed orders),
  `src/farmbench/engine/pests.ts:304-312` (`pestTreatmentChargeCents`).
- **Why it matters:** the profile advertises a per-acre treatment cost used by
  scouting economics and alerts, but a dry-bean fungicide is a `spray` order, so
  the cost is never debited. An agent budgeting from the advisory will
  overestimate the cost of a pass relative to the ledger.
- **Exact fix:** charge `pestTreatmentChargeCents(profile, acres)` once per
  completed spray whose settled profile is `dry_bean_sclerotinia`, deduped by
  order id, or remove the cost field from advisory-only reporting.
- **Positive regression scenario:** complete one dry-bean fungicide pass;
  assert exactly one ledger debit of `3_200 * acres` tagged to the order.
- **Negative regression scenario:** replay settlement; assert no second debit,
  and assert a non-sclerotinia spray is not charged this profile's price.
- **Re-verified:** `agronomy.ts:770-812`, `pests.ts:304-312`
  (source-verified). A fungicide pass is a `spray` work order
  (`engine/scheduler/work-orders.ts:70-100`), and `weedCompletionCharges`
  iterates only `operation === 'weed'` orders, so the profile's 3,200¢/acre cost
  is still never debited for it.
- **Fix assessment:** valid as written. Collides with `gray-leaf-spot/GLS-L4`
  and the stage-5 findings of the fusarium and potato-late-blight reports - the
  same root cause (profile treatment cost is advisory only). Fix once in a
  shared spray-charge authority instead of per entity.

---

## S-03 - Sunflower reuses the dry-bean spray window and profile naming

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/crop-completion-harvest.ts:1029-1053`
  (`CROP_SPRAY_WINDOWS.dry_bean` and `PEST_PROFILES['dry_bean_sclerotinia']` used
  for both crops); `src/farmbench/engine/pests.ts:1250-1262`.
- **Why it matters:** `CROP_SPRAY_WINDOWS` is keyed by crop and has no
  sunflower entry, so sunflower's protectant window is the dry-bean window.
  This is intentional (shared pathogen) but is invisible to an agent reading
  per-crop windows, and a future dry-bean-only change would silently move
  sunflower.
- **Exact fix:** add an explicit `sunflower` window rule (same profile, its own
  dates) or document the shared-host aliasing in the tool catalog.
- **Positive regression scenario:** query the spray window for sunflower; assert
  it resolves a rule naming `dry_bean_sclerotinia` and `spray_field`.
- **Negative regression scenario:** change the dry-bean window in a test; assert
  sunflower behavior is either unchanged (if aliased deliberately) or fails
  loudly.
- **Re-verified:** `crop-completion-harvest.ts:1029-1053`,
  `pests.ts:1237-1282` (source-verified). `CROP_SPRAY_WINDOWS` is typed and
  keyed by `'dry_bean' | 'barley' | 'potato'`, so `cropSprayWindowFor('sunflower')`
  returns `undefined`: sunflower gets no spray-window alert at all while its
  harvest still uses the dry-bean window.
- **Fix assessment:** valid; prefer the explicit `sunflower` rule since the
  harvest path already treats sunflower as a host.

---

## [INVALIDATED] S-04 - Harvest pest economics is skipped at mature stage

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/crop-completion-harvest.ts:1235-1289`
  (`settlementProfile` stage-gated by `profileForCropState`),
  `src/farmbench/engine/pests.ts:547-553`.
- **Why it matters:** at harvest the stage is `mature`, outside
  `dry_bean_sclerotinia.susceptibleStages`, so `settlementProfile` is undefined
  and `pestSettlementEconomics` is never booked. The loss still applies through
  `diseaseFactor`, so this is a bookkeeping gap (no per-profile economics
  record), not a lost loss.
- **Exact fix:** pass the persisted `settledPestProfileId` (already honored by
  `profileForCropState`) or omit the stage gate for settlement selection.
- **Positive regression scenario:** harvest an infected dry-bean stand; assert a
  `PestSettlementEconomics` record is produced with
  `profileId: 'dry_bean_sclerotinia'`.
- **Negative regression scenario:** harvest a clean stand; assert no pest
  economics record is fabricated.
- **Invalidation:** already fixed. `crop-completion-harvest.ts:1235-1244` now
  passes `field.cropQuality.settledPestProfileId` into `profileForCropState`,
  and `pests.ts:539-543` returns that persisted profile before applying the
  stage gate; `agronomy.ts:2059-2073` stamps it every Night during
  flowering/grain_fill. An infected dry-bean stand therefore does produce the
  pest-economics record.

---

## S-05 - Missing leaf wetness is treated as full wetness

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/pests.ts:581-588`
  (`wetnessShare = 1` when `leafWetnessHours` is not a finite number).
- **Why it matters:** when infection pressure is known but leaf wetness was
  never persisted, the profile applies the full pressure rather than an unknown
  or conservative share, overstating the loss.
- **Exact fix:** return a conservative share (or the profile threshold ratio)
  when wetness is unknown, and surface `wetnessSource: 'unknown'` in the alert.
- **Positive regression scenario:** call `sclerotiniaDiseasePressure` with a
  finite infection pressure and `leafWetnessHours: null`; assert the result is
  below the full-pressure value.
- **Negative regression scenario:** supply 12+ wetness hours; assert the result
  equals the infection pressure (unchanged).
- **Re-verified:** `pests.ts:569-590` (fallback at `:581-588`)
  (source-verified). Note the live tick writes `infectionPressure` and
  `leafWetnessHours` together (`agronomy.ts:1973-1974`), so the full-wetness
  fallback mainly affects legacy or hand-authored state; Low stands.
- **Fix assessment:** valid as written.

---

## New findings (enhancement pass)

## NEW-01 - Sunflower sclerotinia pressure is never published to the agent

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/tools/registry/observability.ts:658-667`
  and `:2818-2830` (readout gated on `cropStand.cropId === 'dry_bean'`);
  settlement for both hosts at
  `src/farmbench/engine/crop-completion-harvest.ts:1029-1052`.
- **Why it matters:** `dry_bean_sclerotinia` is a shared-host profile
  (`cropIds: ['dry_bean','sunflower']`, `pests.ts:493`) and both crops settle
  the same pressure, but the field-status and spray-stop readouts publish
  `sclerotiniaPressure` only for dry bean. A sunflower agent cannot see the
  number that will price its lot or judge head-rot risk.
- **Exact fix:** derive the gate from the profile's hosts
  (`PEST_PROFILES['dry_bean_sclerotinia'].cropIds.includes(cropId)`) in both
  readouts instead of hard-coding `'dry_bean'`.
- **Positive regression scenario:** `get_field_status` on a sunflower stand
  with infection pressure returns a non-null `sclerotiniaPressure`.
- **Negative regression scenario:** a corn field still returns no
  `sclerotiniaPressure` key.

---

## Enhancement pass summary

| Finding | Disposition | Basis |
|---|---|---|
| S-01 | Confirmed (Medium) | `agronomy.ts:1973-1975`, `crop-zones.ts:1534-1545` |
| S-02 | Confirmed (Medium) | `agronomy.ts:770-812`; sprays are `operation: 'spray'` |
| S-03 | Confirmed (Low) | `pests.ts:1237-1282`; no sunflower window rule |
| S-04 | Invalidated | persisted profile threaded at `crop-completion-harvest.ts:1240-1242` |
| S-05 | Confirmed (Low) | `pests.ts:569-590` |
| NEW-01 | New (Low) | sunflower pressure readout missing |

Counts: confirmed 4, corrected 0, invalidated 1, new 1 (superseded 0,
needs-runtime 0). Runtime was not re-probed.
