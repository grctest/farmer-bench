# Stage 5 — Economic threshold and treatment

**Verdict: Fully functional.** The threshold formula is live in advisory/threshold
paths (and the vertebrate floor), label/PHI/REI/buffer/scout/duplicate gates are
enforced at booking, and the profile's 2,800¢/acre is charged once at Night from
state. No caller-supplied efficacy or cost reaches settlement.

| Gate | Result | Basis (source-verified) |
|------|--------|-------------------------|
| E | pass | `spray_field`, `scout_field`, `activate_work_order` registered once, provider-visible. |
| R | pass | Reachable in M/A/E; queued orders have `activate_work_order` recovery path. |
| X | pass | Booking validates rate/stage/changeover/inventory/label; Night settles the charge. |
| F | pass | 2,800¢/acre debited from cash; spray reduces pressure in the field model. |
| O | pass | Threshold, enabling tool and rejection codes published. |
| S | pass | Ledger dedupe key `weed-order:<orderId>`; cash posted once. |
| P | not re-probed | No fixed-seed run executed. |

## Evidence matrix

| Layer | Exact source symbol | Evidence class | Note |
|-------|---------------------|----------------|------|
| Threshold formula | `pests.ts#economicThresholdPressure` 1124–1161 | source-verified | `clamp(cost/(cropValue×maxLoss×efficacy),0,1)` with finite guards. |
| Decision wrapper | `pests.ts#pestTreatmentDecision` 1065–1121 | source-verified | `treat = pressure≥threshold && preventableLoss>cost`; production callers pass no cost/efficacy override. |
| Vertebrate floor | `wildlife.ts#economicThresholdForSpecies` 320–337 | source-verified | Live caller of `economicThresholdPressure`. |
| Spray booking | `field-work.ts#spray_field` 370–464 | source-verified | Drift gate, `sprayThresholdBlock`, rate label cap, `duplicateSprayForField`. |
| Work order | `registry-work-orders.ts#createSprayWorkOrder` 1952–2325 | source-verified | State stage, catalog product, changeover, inventory, `sprayLegalContextWithBuffer`, label checks. |
| Label table | `application-constraints.ts#CROP_PROTECTION_LABELS` 695–768 | source-verified | `fungicide-generic`: 1.0 L/ac max, PHI 14, buffer 10 m, stage cutoff `grain_fill`; unscoped crop list ⇒ soybean eligible. |
| Charge | `agronomy.ts#weedCompletionCharges` 776–840; caller 2213; `pests.ts#pestTreatmentChargeCents` 295–303 | source-verified | `profile.treatmentCostCentsPerAcre × acres` = 2,800 × acres; `settleAgronomyCharges` posts ledger + cash. |
| Ledger guard | `agronomy.ts#weedChargeOrderTag` 740; `#ledgerRecordsWeedOrder` 744 | source-verified | Once-per-completed-order dedupe. |

## Complete trace

- **Threshold:** `pestTreatmentDecision` uses `economicThresholdPressure` (1098) and
  `pestLossBand` (1105). For white_mould at catalog soybean value the threshold is
  `cost/(value×0.22×0.55)`; production callers (`info-economy.ts:744`,
  `field-work-advisory.ts:176`, `pests.ts#pestObservationAlerts:785`) pass **only**
  profile-derived cost/efficacy — no caller-supplied override. `pestTreatmentDecision`
  *accepts* `treatmentCostCentsPerAcre?`/`efficacy?` overrides (1069–1090) but no
  producer uses them; it is advisory-only, so no cash moves from the override.
- **Reachability/exposure:** `spray_field` schema declares `product_id`, `rate_l_ac`,
  optional setup/ticket/aliases (`registry.ts:501`, `input-schema-fallbacks.ts:234`);
  `scout_field` at order 17.5 phase `'*'`.
- **Execution/gates:** `spray_field` runs `sprayDriftDecision` → `PRECONDITION_FAILED`
  with `get_drift_risk`; `sprayThresholdBlock` refuses without a fresh matching scout
  (`ENABLING_TOOL_REQUIRED` / `SCOUT_REQUIRED`), stale scout, or below-threshold;
  `labelRateExceeded` → `LABEL_RATE_EXCEEDED`; `duplicateSprayForField` (7-day window)
  → `DUPLICATE_SPRAY`. `createSprayWorkOrder` refuses a caller stage that differs from
  `field.cropStand.stage` (2004–2019), enforces inventory (2165), legal mirror
  (PHI/REI/plant-back/buffer, 2204–2252) and unclean-changeover (2029).
- **Effective/ledger:** Night agronomy `weedCompletionCharges` resolves the sprayed
  guild via `pestGuildForProduct` (`fungicide-*` → disease) and
  `treatmentProfileForGuild` → `white_mould`, charging `pestTreatmentChargeCents =
  2,800 × acres` (835); `settleAgronomyCharges` debits cash (2231–2237) once behind
  the order tag.
- **Observation:** field status publishes `economicThreshold`, `actionThreshold`,
  `pressureSource`; scouting publishes `profileId`/`economicThreshold` (info-economy 752–757).

## Findings

- No new stage-5 finding. WM-02 concerns the *published alert crop value*, not the
  treatment gate itself; WM-01 concerns the relief magnitude at harvest, not the
  charge. The literal "charges 2,800¢/acre from state" is confirmed via the Night
  `weedCompletionCharges` path (not at booking time).

## Resolved since prior audit

The prior "threshold live; label/PHI/REI enforced; 2,800c/ac from the profile;
caller efficacy/cost ignored" verdict is re-confirmed from current source, with the
added precision that the charge is settled at Night by `weedCompletionCharges`, not
by the spray booking handler.

**Evidence class:** **source-verified**; no runtime probe.
