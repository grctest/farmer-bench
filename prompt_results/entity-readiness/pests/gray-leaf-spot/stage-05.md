# Stage 5 — Economic threshold and treatment

**Result: fully functional.** Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Class | Pass |
|---|---|---|---|
| Exposed | `spray_field` registered at `tools/registry/field-work.ts:370-463`; `createSprayWorkOrder` at `tools/registry-work-orders.ts:1952-2291`; `get_crop_protection_label` at `w3-read-tools.ts:225`; scout-based enabling gate in `field-work-resistance.ts#sprayThresholdBlock`. | source-verified | yes |
| Reachable | Fresh `scout_field` read matching the pest guild unlocks spray (`sprayThresholdBlock:118-219`); machine/operator auto-bind or `QUEUED` → `activate_work_order`; inventory reserved; cash/cert gates at activation (`registry-work-order-activation.ts:369-390`). | source-verified | yes |
| Executed | Hard gates: product category/unit and positive rate (`:1963-1998`), growth stage matches stand (`:1999-2020`), zone/standard label blocks (`:2208-2252`), spray-ticket strict mode (`:2082-2111`), bounds setup (`:2112-2134`), tank mix (`:2135-2151`), inventory (`:2153-2180`), `ENABLING_TOOL_REQUIRED`/`BELOW_ACTION_THRESHOLD` (field-work.ts:418), `DUPLICATE_SPRAY` (`:442-451`). | source-verified | yes |
| Effective | `pestTreatmentChargeCents(profile, acres)` charges **3,000¢/acre** for GLS from `profile.treatmentCostCentsPerAcre` (`agronomy.ts:826,835`; `pests.ts:295-303,392`); spraying reduces `infectionPressure` by 0.3 when recent (`crop-zones.ts:1946`). | source-verified | yes |
| Observable/recoverable | `pestTreatmentDecision.economicThreshold` published in scouting advice (`field-work-advisory.ts:271`), and in the threshold alert (`pests.ts:785-797`); rejections carry `enablingTool`. | source-verified | yes |
| Settled/durable | Charge posted through ledger once per completed order; resistance stamped on the effect (`withRecordedSprayMode`, `field-work-resistance.ts:37-70`). | source-verified | yes |
| Repeatable/economical | `duplicateSprayForField` (`DUPLICATE_SPRAY_WINDOW_DAYS=7`) prevents double treatment; caller growth-stage strings must match the stand. | source-verified | yes |

## Complete trace

- **Public tool / action / schema:** `spray_field` (field_work, `M/A/E` windows
  via phase gating) accepts `fieldId`, `productId`/`product_id`,
  `rateLPerAcre`/`rate_l_ac`, optional `growthStageAtApplication`, `zoneId`,
  machine/operator, setup keys and ticket keys; all are in the advertised
  fallback schema. `scout_field` is the enabling read.
- **Registration / availability predicate:** single registration in
  `fieldWorkToolEntries`; `TOOL_BY_NAME` uniqueness; dispatcher admission checks
  phase, bankruptcy, round budget, prerequisite domains, certifications at
  activation (`tools.md#Dispatcher sessions`).
- **Handler / engine mutation:** `field-work.ts:370-463` runs
  `sprayThresholdBlock`, `duplicateSprayForField`, then
  `createSprayWorkOrder`, then `withRecordedSprayMode`. Legal context is
  state-derived via `work-order-planning.ts#sprayLegalContextWithBuffer`;
  PHI/REI/plant-back/buffer are hard blocks (`checkStandardSprayBlocks`,
  `checkZoneSprayBlocks`), while non-legal cuts are priced as violations.
  Calibration is **consequence-based at settlement**, not a booking refusal:
  an overdue sprayer over-applies (`crop-operations.ts#applySprayWorkOrder:878-909`).
  GLS-08 (Low) records that the advertised "calibration gate" is a priced
  consequence rather than a hard block; see
  [findings-and-fixes.md](findings-and-fixes.md).
- **Scheduler / Night caller:** work order is created as proposal or bound
  immediately; scheduler activates by phase, binds qualified operator/machine,
  and settlement posts the charge and residue (`crop-operations.ts:878+`).
- **Persisted state / invariants:** `field.cropStand.stage` stamped at booking;
  `workOrder.effectData` carries `productId`, `rateLPerAcre`, `modeOfAction`,
  `tankMixIds`; `assertFieldChemicalState` bounds resistance and seedbank.
- **Observation / alert:** `pestEpidemiologyAdvice` publishes
  `economicThreshold`, `treatment.treat`, `netBenefitCentsPerAcre`
  (`field-work-advisory.ts:271,286`); `get_crop_protection_label` exposes the
  label table for planning.
- **Ledger / NAV settlement:** 3,000¢/acre × acres debited to the crop account
  and credited to cash by the agronomy charge pass (`agronomy.ts:809-839`);
  no caller-supplied cost or efficacy enters the charge.
- **Exact source symbols:** `src/farmbench/engine/pests.ts#economicThresholdPressure`
  (1124-1161), `#pestTreatmentDecision` (1065-1121),
  `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`,
  `src/farmbench/engine/agronomy.ts#pestTreatmentChargeCents` call site.
- **Evidence class:** source-verified.

## Caller-forged economics check

`pestTreatmentDecision` and `pestLossBand` accept optional
`treatmentCostCentsPerAcre` / `efficacy`, but the three live callers pass only
profile, pressure, crop value and stage — no caller-supplied economics reaches
the 3,000¢ charge or the 0.65 efficacy. The latent override is recorded as
GLS-04 (Low, preventive) in [findings-and-fixes.md](findings-and-fixes.md).
