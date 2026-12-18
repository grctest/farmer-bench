# Stage 5 — Economic threshold and treatment

**Verdict: Partially functional.** `economicThresholdPressure` is live (it sets
the vertebrate-pressure floor and prices advisory decisions), and spray work
orders respect label / PHI / REI / buffer / calibration gates with state-derived
stage. But the *entity-specific* cost and efficacy never reach the ledger: a
potato fungicide spray is priced at late blight's 4,200¢/acre, not PVY's 3,800
or blackleg's 3,200, and advisory helpers accept caller-supplied overrides.
(PP-06 Medium, PP-07 Low.)

| Gate | Result | Basis (source-verified) |
|------|--------|-------------------------|
| E | pass | `economicThresholdPressure` (`pests.ts:1124`), `pestTreatmentDecision` (1065), `pestTreatmentChargeCents` (295), spray tool/registry entries. |
| R | pass | Live callers: `pests.ts:1098`, `wildlife.ts:328`; spray tool available in M/A/E phases with product + resources. |
| X | pass (generic) / fail (entity) | `createSprayWorkOrder` binds resources/queues; completion charges via `weedCompletionCharges` using late blight's profile. |
| F | partial | Threshold formula correct and live for the vertebrate floor/advisory; no PVY/blackleg cost applied. |
| O | pass | Advisory reports `economicThreshold`, `treat`, `treatmentCostCentsPerAcre`; rejection codes specific. |
| S | pass | Charge posted once via ledger dedupe (`agronomy.ts:789`). |
| P | not re-probed | No fixed-seed season executed. |

## Evidence matrix

| Layer | Exact source symbol | Evidence class | Note |
|-------|---------------------|----------------|------|
| Threshold formula | `pests.ts#economicThresholdPressure` 1124–1161 | source-verified | `preventable = cropValue × maxLoss × efficacy`; returns `clamp(cost/preventable, 0, 1)`, 1 if preventable ≤ 0. |
| Live vertebrate floor | `wildlife.ts:328` | source-verified | `economicThresholdPressure` sets the vertebrate action floor. |
| Advisory decision | `pests.ts#pestTreatmentDecision` 1065–1121 | source-verified | Treat iff `pressure ≥ economicThreshold && preventableLoss > cost`; accepts `treatmentCostCentsPerAcre`/`efficacy` overrides (1069–1070). |
| Charge path | `agronomy.ts#weedCompletionCharges` 776–839; `pests.ts#treatmentProfileForGuild` 586–618; `#pestTreatmentChargeCents` 295–303 | source-verified | Spray charge = `profile.treatmentCostCentsPerAcre × acres`; profile resolved by guild + `settledProfileId`. |
| Resolved profile for potato | `agronomy.ts:797, 805-807` → `treatmentProfileForGuild` 596–602 | source-verified | `settledProfileId` from `field.cropQuality.settledPestProfileId` = `potato_late_blight`; returns it for disease guild → 4,200¢/acre. |
| Spray gates | `src/farmbench/tools/registry/field-work.ts#spray_field` 370–440; `src/farmbench/tools/work-order-label-checks.ts`; `src/farmbench/engine/application-constraints.ts` | source-verified | product_id in inventory, rate, certifications (`sprayer_applicator` + `wps_handler` + `spray_hand`), PHI/REI/plant-back/buffer, `LABEL_RATE_EXCEEDED`, `DUPLICATE_SPRAY`, strict label mode. |
| Stage recorded from field | `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` | source-verified (docs cross-check) | Records the field's current crop stage rather than trusting a caller-supplied stage (`precision-agronomy.md:59`). |
| Calibration/setup | `pests.ts#pestAdvisoryPressure` etc.; spray setup nozzle/pressure/boom/water in tool description | source-verified | Under-rate trains resistance; streaky setup loses efficacy. |

## Complete trace

- **Threshold is live where it is supposed to be.** `economicThresholdPressure`
  is called by `pestTreatmentDecision` (1098) and `wildlife.ts:328` (vertebrate
  floor). The PVY/blackleg profiles have their own `actionThreshold` (0.12/0.14)
  used by advisory `pestEpidemiologyAdvice` (`field-work-advisory.ts:270`) and
  `scoutingPressureBlock` (`field-work-resistance.ts:77-101`) — but the latter
  resolves the profile with `pestProfileForCrop` (84–88) whose insertion-order
  tie-break selects late blight (0.15) on potato, so the 0.12/0.14 thresholds
  are not the ones gating a potato spray.
- **Charge from state, wrong profile.** On spray completion,
  `weedCompletionCharges` resolves `settledProfileId` from the field
  (`agronomy.ts:797`), passes it to `treatmentProfileForGuild`
  (`pests.ts:596-602` returns the settled profile for the same guild), and
  `pestTreatmentChargeCents` charges `4200 × acres` for potato. PVY/blackleg
  3,800/3,200¢/acre are only advisory figures in `pestTreatmentDecision`.
- **Rejections are specific and non-destructive.** `spray_field` refuses missing
  product/inventory, uncertified operator, blocked label/PHI/REI/buffer,
  below-threshold scouting (`BELOW_ACTION_THRESHOLD`), extreme same-mode
  resistance, and duplicates (`DUPLICATE_SPRAY`, `LABEL_RATE_EXCEEDED`) before
  chemical or cash moves; queued orders activate via `activate_work_order`.
- **Caller-forged economics.** `pestTreatmentDecision`/`pestLossBand` accept
  caller `treatmentCostCentsPerAcre`/`efficacy` (PP-07). Current callers do not
  supply them, and settlement uses profile-derived `pestSettlementEconomics`,
  so no money is minted; the risk is misleading advice only.

## Findings

- PP-06 (Medium) — charge uses late blight's 4,200¢/acre.
- PP-07 (Low) — caller-supplied advisory overrides.
- PP-05 (Medium) — threshold gate/advertised threshold names late blight.

See [findings-and-fixes.md](findings-and-fixes.md#findings-and-fixes). Runtime
behaviour was not re-probed; no dispatcher probe.
