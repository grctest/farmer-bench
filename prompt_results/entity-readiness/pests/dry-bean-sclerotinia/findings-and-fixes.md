# Findings and fixes - dry bean sclerotinia

Severity counts: Critical 0, High 0, Medium 2, Low 3. All findings are
**source-verified** with the fixed setup (seed 42, current ruleset, standard
diversified farm, 365 days); runtime was not re-probed.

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

---

## S-04 - Harvest pest economics is skipped at mature stage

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
