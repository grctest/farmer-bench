# Findings and fixes — dry_bean_sclerotinia

Re-derived from current source on seed `1` / `realism_v1` / canonical opening /
365-day horizon. No tests, dispatcher probe, or live provider were run; every
finding below is **source-verified** unless labelled otherwise. No runtime success
is claimed.

## Severity summary

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 0 | — |
| Medium | 4 | DBS-01, DBS-02, DBS-03, DBS-08 |
| Low | 4 | DBS-04, DBS-05, DBS-06, DBS-07 |

## Findings

### DBS-01 — Medium — Sunflower Sclerotinia pressure is hidden in two field-level status reads

- **Finding:** `dry_bean_sclerotinia` declares `cropIds: ['dry_bean','sunflower']`
  (`pests.ts#PEST_PROFILES`, line 496) and `sclerotiniaHarvestSettlement` settles both
  hosts (`crop-completion-harvest.ts:305`, lines 1214–1224). But
  `tools/registry/observability.ts#getFieldStatus` row builder (lines 696–705) and
  `get_spray_stop_status` handler (lines 2880–2892) gate the `sclerotiniaPressure`
  readout on `field.cropStand?.cropId === 'dry_bean'`, returning `null`/omitting it
  for sunflower. A sunflower agent therefore cannot read the live Sclerotinia
  pressure from the two tools it would naturally use, even though the disease reaches
  its lot at harvest. (The `crop:head_rot` alert in `observe-alerts.ts:1411–1428`
  does cover both hosts, so the state is not wholly invisible — hence Medium, not High.)
- **Exact fix:** In `src/farmbench/tools/registry/observability.ts`, replace both
  `cropId === 'dry_bean'` predicates with a shared host predicate, e.g.
  `SCLEROTINIA_HOSTS.has(cropId)` where
  `SCLEROTINIA_HOSTS = new Set(PEST_PROFILES['dry_bean_sclerotinia']!.cropIds)`
  (exported from `engine/pests.ts` as `sclerotiniaHostCropIds()`), so the readout
  follows the profile instead of a duplicated literal. Keep the `null` path for all
  non-host crops.
- **Positive regression:** a planted sunflower field with
  `cropStand.infectionPressure > 0` yields a numeric `sclerotiniaPressure` in both
  `get_field_status` and `get_spray_stop_status`, equal to
  `sclerotiniaDiseasePressure({infectionPressure, leafWetnessHours})`.
- **Negative regression:** a corn or soybean field with the same telemetry still
  returns `null`/omits the key; a dry-bean field is unchanged.

### DBS-02 — Medium — Sunflower has no crop-bound fungicide-window alert despite sharing the settlement window

- **Finding:** `pests.ts#CROP_SPRAY_WINDOWS` (lines 1351–1383) defines rules only for
  `dry_bean`, `barley`, `potato`; `cropSprayWindowFor('sunflower')` returns
  `undefined`, so `observe-alerts.ts:1444–1451` emits no `crop:spray_window` alert
  with a flowering-derived deadline for sunflower. Meanwhile
  `sclerotiniaHarvestSettlement` explicitly applies `CROP_SPRAY_WINDOWS.dry_bean`
  to sunflower protectant credit (`crop-completion-harvest.ts:317`). The agent grows
  a host crop whose settlement window exists but whose deadline alert does not.
- **Exact fix:** Add a frozen `sunflower` entry to `pests.ts#CROP_SPRAY_WINDOWS`
  (`cropId:'sunflower'`, `profileId:'dry_bean_sclerotinia'`,
  `enablingTool:'spray_field'`, same `startsBeforeFloweringDays:7`,
  `endsAfterFloweringDays:10`, `actionPressure` from the profile). In
  `crop-completion-harvest.ts#sclerotiniaHarvestSettlement`, replace the hardcoded
  `CROP_SPRAY_WINDOWS.dry_bean` with `cropSprayWindowFor(cropId)` so one rule serves
  both hosts.
- **Positive regression:** a sunflower field inside `floweringDay−7 … +10` with
  pressure ≥0.2 produces a `crop:spray_window` alert carrying `deadlineDay`,
  `spray_field`, and `profileId:'dry_bean_sclerotinia'`.
- **Negative regression:** outside that window or below action pressure no alert is
  emitted; barley/potato dry-bean alerts keep their previous deadlines and ids.

### DBS-03 — Medium — Missed-window Sclerotinia value haircut is computed but discarded at harvest

- **Finding:** `sclerotiniaHarvestSettlement` (`crop-completion-harvest.ts:341–351`)
  calls `crop-quality.ts#sclerotiniaTimingGrade` and uses only its `.grade`;
  `timing.valueFactor` (0.85 for ≥0.30 unsprayed, 0.60 for ≥0.55 unsprayed) is
  discarded. The second consumer, `crop-quality.ts#harvestQualityOverlay`
  (lines 1160–1174), would apply that `valueFactor` but
  `applyHarvestCompletion` calls it at line 886 **without** `sclerotiniaPressure`
  or `sprayedProtectant`, so it returns the neutral overlay. The advertised
  "missed window downgrades the lot" is expressed only through a `sample` grade
  label, whose 15% quote discount (`GRADE_DISCOUNTS.sample = 0.15`) is normally
  dominated by the already-reduced book value (`market-sale-paths.ts#settledLotPriceCents`
  pays the lower of book value and grade-adjusted quote). The published 0.60/0.85
  value factor therefore never lands on payable cash. Both hosts are affected.
- **Exact fix:** In `src/farmbench/engine/crop-completion-harvest.ts`,
  `#sclerotiniaHarvestSettlement`, make the timing helper the single authority for
  the value floor by folding it into the returned factor, e.g.
  `const effectiveFactor = Math.min(diseaseFactor, timing.valueFactor);` then return
  `diseaseFactor: effectiveFactor` (worst-wins avoids double counting with the
  severity/efficacy factor and with the grade discount applied at sale). Remove the
  unused second consumer inputs from `harvestQualityOverlay` or pass
  `sclerotiniaPressure`/`sprayedProtectant` into it **and** remove the settlement-side
  disease overlay so there is exactly one authority.
- **Positive regression:** an unsprayed dry-bean/sunflower plot at pressure ≥0.55
  yields a strictly lower `valueCentsPerUnit` than the same lot with a compliant
  protectant, by at least the gap implied by 0.60 vs the current severity factor.
- **Negative regression:** a sprayed, in-window lot is not double-discounted (its
  value factor equals `max(severity factor, 0.9)` once), and non-host crops are
  bit-unchanged.

### DBS-04 — Low — Sclerotinia magnitudes are plan-derived but carry no provenance tag

- **Finding:** `pests.ts` lines 308–311 and 490–491 call the profile values
  "provisional extension-service magnitudes pending calibration" /
  "provisional loss/efficacy band", yet `dry_bean_sclerotinia` has no
  `provisional: true` flag (correctly, because that would exclude it from
  settlement) and no row in `catalog/provisional.ts#PROVISIONAL_REGISTER` or
  `catalog/source-register.ts#SOURCE_REGISTER` (grep returns none). An agent reading
  scouting cannot tell the numbers are estimates. This is the prior report's DBS-01,
  re-verified against current source.
- **Exact fix:** Add a `dry-bean-sclerotinia-band` row to
  `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER` bound to a
  `src/farmbench/catalog/source-register.ts#SOURCE_REGISTER` row, and have
  `field-work-advisory.ts#pestEpidemiologyAdvice` publish a `provenance: 'provisional'`
  / `basis` label (keeping `advisoryOnly: true`). Do **not** set the profile's
  `provisional` flag, which would remove settlement authority.
- **Positive regression:** scouting output for dry_bean/sunflower carries the
  provenance label and the register id resolves in `SOURCE_REGISTER`.
- **Negative regression:** other profiles' scouting output is unchanged; a
  catalog check rejects a register id with no source row.

### DBS-05 — Low — Degree-day band and two helpers remain advisory-only (documented V-03 gap)

- **Finding:** `pestDailyGrowth` and `projectResistanceTrajectory` have zero
  production callers; the degree-day band entries in `observe-views.ts` are
  `advisoryOnly: true` and use `pestDegreeDayPressure`/`pestLossBand`. The prompt
  explicitly identifies this as a documented gap, not a defect in this audit.
- **Exact fix:** No settlement wiring is required. Keep the `advisoryOnly: true`
  label and the `lat.md/precision-agronomy.md` wording; if a future change wants
  degree-day settlement it must add a single state-derived authority and remove the
  advisory duplicate, not stack a second multiplier.
- **Positive regression:** advisory output keeps an explicit `advisoryOnly`/`advisory`
  flag and never posts a ledger entry.
- **Negative regression:** a test that credits the degree-day band to harvested
  value or to settled resistance would fail.

### DBS-06 — Low — `pestTreatmentDecision` still admits caller-supplied cost/efficacy

- **Finding:** `pests.ts#pestTreatmentDecision` (lines 1065–1121) accepts optional
  `treatmentCostCentsPerAcre` and `efficacy` overrides. The current production
  caller graph (`field-work-advisory.ts:176`, `info-economy.ts:744`,
  `pests.ts#pestObservationAlerts:785`) passes neither, so no caller-forged economics
  is observable today; but the advisory surface would let a future handler
  understate the threshold. The prompt names a caller-supplied efficacy or cost as
  a finding, so it is recorded as a latent Low.
- **Exact fix:** In `src/farmbench/engine/pests.ts#pestTreatmentDecision`, remove
  the two optional input keys (always use `profile.treatmentCostCentsPerAcre` and
  `profile.treatmentEfficacy`), or accept them only when an explicit
  `stateDerived: true` flag proves they came from persisted state; update the
  advisory callers and `ToolDefinition` schemas accordingly.
- **Positive regression:** an advisory call that attempts a 1¢ cost override still
  produces the state-derived threshold (dry_bean ≈0.305).
- **Negative regression:** no advisory tool schema advertises a cost/efficacy key
  after the change; existing scouting/alert values are unchanged.

### DBS-07 — Low — No fixed-seed sclerotinia economics lane; viability unmeasured

- **Finding:** no `dry_bean_sclerotinia` counterfactual lens exists in
  `runner/scenario-library.ts` / `runner/lifecycle-drivers-environmental.ts`
  (grep for `sclerotinia`/`dry_bean` returns none). The prior report's DBS-03
  persists in substance: economic viability is not established. This audit is
  source-only and did not re-probe runtime behavior.
- **Exact fix:** Add a paired lens on a committed seed that grows dry bean after
  sunflower versus after corn (same seed/weather, differing `fieldHistory`
  inoculum), measures `nav`/lot `valueCentsPerUnit` with and without a timely
  fungicide, and publish a `sclerotinia` entry through
  `runner/scenario-library.ts#publishLensCounterfactual`. Keep it advisory until a
  fixed-seed 365-day run proves a positive delta.
- **Positive regression:** sunflower-predecessor arm shows strictly lower NAV or lot
  value than the corn-predecessor arm at the same seed.
- **Negative regression:** a clean predecessor shows no Sclerotinia pressure and no
  price delta; the lens is excluded from ranking when its evidence section is absent.

### DBS-08 — Medium — Insufficient-cash spray treatment is not a specific booking rejection

- **Finding:** The prompt requires an "insufficient cash for treatment" rejection
  that is specific, non-destructive and recoverable. The beneficial-release path
  implements this (`beneficials.ts#releaseBeneficials:172–174` returns
  `INSUFFICIENT_FUNDS` with no ledger write). The spray path does not:
  `registry-work-orders.ts#createSprayWorkOrder` (lines 1952–2347) gates product,
  rate, stage, changeover, zone acres, setup, tank mix, inventory, ticket and label,
  but never `finance.cashCents`; `maybeActivateCropWorkOrder` with
  `requireRunnable: true` (lines 2786–2807) does not add a cash check. The 3,200¢/acre
  profile charge is posted at Night by `agronomy.ts#weedCompletionCharges`
  (lines 776–841) through `#settleAgronomyCharges` (lines 2213–2237), which decrements
  cash directly and permits negative cash; the finance/lending tail
  (`finance/obligations-night.ts#postUncoveredObligation`,
  `finance/lending-night.ts#interestAccrualNight`, `#covenantsNight`) then absorbs it.
  An agent with no cash can therefore still book treatment and accrue debt; this is
  a finance recovery path, not the specific rejection the stage requires. Both
  hosts are affected.
- **Exact fix:** In `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`,
  after the inventory check (line 2180) and before booking, resolve the guild profile
  exactly as `agronomy.ts#weedCompletionCharges` does and compute
  `requiredCents = pestTreatmentChargeCents(profile, acres)`. If
  `state.finance.cashCents + availableOperatingLineCents(state) < requiredCents`,
  return `{ state, code: 'INSUFFICIENT_FUNDS', data: { fieldId, productId,
  requiredCents, cashCents, enablingTool: 'borrow_operating_line' } }` with the
  original state. Keep the Night charge once-keyed so a successful retry posts once.
  (Using cash **plus** available credit preserves the existing operating-line design;
  a pure `cashCents` guard would break it.)
- **Positive regression:** with cash and credit exhausted, a spray booking returns
  `INSUFFICIENT_FUNDS`, leaves work orders/ledger/inventory untouched, and a later
  `borrow_operating_line` retry succeeds with exactly one Night charge.
- **Negative regression:** a cash-poor farm with undrawn operating line can still
  book the spray; an unrelated non-spray order is unaffected; a duplicate spray
  still returns `DUPLICATE_SPRAY` rather than a cash code.

## Resolved since prior audit

Re-verified against current source; **do not re-report as open**:

- `pestSettlementEconomics` reaches harvest settlement
  (`crop-completion-harvest.ts:1392`) and `pestObservationAlerts` publishes through
  the observation tail (`observe-views.ts:5077`).
- `pests.ts#pestSettledValueFactor` applies the profile loss factor (lines 713–726).
- `beneficials.ts#MIN_SUPPRESSION` (0.4) is the shared floor for both
  `beneficialFieldFactor` (line 298) and `beneficialSuppression` (line 378).
- `sclerotiniaHarvestSettlement` resolves `dry_bean_sclerotinia` for both dry bean
  and sunflower (lines 305, 332; call site 1214–1224) — the prompt's explicit check.
- Resistance is live via `fieldMoaResistance`/`resistanceFactorAfterSpray`, while
  `projectResistanceTrajectory` stays advisory.
- The advisory-only correction holds: counting `pestDailyGrowth`,
  `projectResistanceTrajectory`, or the degree-day band as settlement would be
  wrong; finding the live path missing would also be wrong.
- Remaining caveat carried from the prompt: the degree-day band stays advisory-only
  (DBS-05) and economic viability was not runtime-probed (DBS-07).
