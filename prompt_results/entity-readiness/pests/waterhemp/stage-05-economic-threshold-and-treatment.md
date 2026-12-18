# Stage 5 — Economic threshold and treatment (`waterhemp`)

**Verdict: partially functional.** Gates: **E** pass, **R** pass, **X** pass, **F** pass, **O** pass, **S** pass for the charge itself but **partial** for affordability handling (**WH-02**), **P** n/a.
Evidence class: **source-verified**; no runtime probe.

## Evidence matrix

| # | Material claim | Evidence class | Exact source symbol |
|---|---|---|---|
| 5.1 | `economicThresholdPressure = clamp(cost/(cropValue×maxLoss×efficacy))` is live as the vertebrate pressure floor | source-verified | `pests.ts#economicThresholdPressure` (1124–1161); `wildlife.ts#economicThresholdForSpecies` (320–337), callers at 379 and 522 |
| 5.2 | A spray booking requires fresh weed-focused scouting, an above-threshold decision, and passes resistance/label gates | source-verified | `field-work.ts#spray_field.invoke` (382–463); `field-work-resistance.ts#sprayThresholdBlock` (118–218), `#sprayResistanceDecision` (31–34) |
| 5.3 | Chemical treatment is charged 1,800¢/acre from the profile, not a caller value | source-verified | `agronomy.ts#weedCompletionCharges` (810–838) → `pests.ts#pestTreatmentChargeCents` (295–303) → `treatmentProfileForGuild('weed')` resolves waterhemp (`pests.ts:586–618`) |
| 5.4 | Mechanical ladder cost is `weedPassChargeCents` (weeder 800 / hoe 1,400 / herbicide 2,800¢/acre) | source-verified | `application-constraints.ts#WEED_TOOL_ECONOMICS` (1600–1610), `#weedPassChargeCents` (1696–1707); `agronomy.ts:825` |
| 5.5 | Posting is deduped by order tag, once per completed order | source-verified | `agronomy.ts#weedChargeOrderTag` (740–742), `#ledgerRecordsWeedOrder` (744–752), `#withWeedOrderTags` (754–769), call at 2213–2226 |
| 5.6 | No production caller supplies `treatmentCostCentsPerAcre` or `efficacy` overrides to `pestTreatmentDecision`; settlement uses profile-derived values only | source-verified | census: `field-work-advisory.ts:176`, `info-economy.ts:744`, `pests.ts:785` pass neither override; `pests.ts#pestSettlementEconomics` (820–847) |
| 5.7 | Stage tag from the caller is rejected unless it matches the stand; PHI/REI/plant-back/buffer/rainfast are state-derived gates | source-verified | `registry-work-orders.ts:1999–2020`, `2204–2252`; `application-constraints.ts#checkApplicationLabel` (519–646) |
| 5.8 | No `INSUFFICIENT_FUNDS` preflight exists on `spray_field` or `start_work_order (operation:'weed')`; the charge can drive cash negative | source-verified | `field-work.ts#spray_field.invoke` (382–465), `registry/scheduler.ts#start_work_order.invoke` (368–382), `agronomy-charges.ts#settleAgronomyCharges` (26–108) → **WH-02** |

## Complete trace

- **Public tool/action and schema**: `spray_field` — `product_id`, `rate_l_ac`, optional `growth_stage` aliases, `tank_mix_ids`, ticket fields; `start_work_order` — `operation`, `field_id`, `acres`, `tool`, `machine_id`; both schemas admit the handler keys (fallback JSON `start_work_order` array includes `operation`, `tool`, `fieldId`, `acres`, `machineId`). [source-verified]
- **Registration and availability predicate**: single registrations at `field-work.ts:370` and `registry/scheduler.ts:342`, M/A/E, no domain gate. [source-verified]
- **Handler**: `spray_field.invoke` checks work window → drift → scouting threshold → rate ceiling → duplicate → `createSprayWorkOrder` → `withRecordedSprayMode`; `start_work_order.invoke` dispatches `operation` to `createOperationWorkOrder`, whose `resolveOperationSeams` resolves the owned implement for `weed` (736–789). [source-verified]
- **Engine mutation**: work order appended (status `QUEUED` or runnable); label violations stamped on the flagged state at completion (`registry-work-orders.ts:2255–2272`); resistance stamped into the effect's `modeOfAction` (37–70). [source-verified]
- **Scheduler/Night caller**: `activate_work_order` binds resources and re-checks spray legal context; Night `agronomy.ts:2213` settles weed/spray charges once per order. [source-verified]
- **Persisted state and invariants**: ledger postings with `orderIds: ['weed-pass-order:<id>']`; cash reduced by `totalChargeCents`; `assertFieldChemicalState` keeps carryover/seedbank bounded. [source-verified]
- **Observation/alert**: refusal codes `LABEL_VIOLATION`, `LABEL_RATE_EXCEEDED`, `DUPLICATE_SPRAY`, `ENABLING_TOOL_REQUIRED`/`SCOUT_REQUIRED`, `BELOW_ACTION_THRESHOLD`, `PRECONDITION_FAILED`, each with `enablingTool` (field-work.ts 403–459; field-work-resistance.ts 165–218). [source-verified]
- **Ledger/NAV settlement**: `crop_protection` debit / `cash` credit at published cost (agronomy-charges.ts 90–106); idempotent by order tag. [source-verified]

## Caller-forgery check (source-verified)

- `pestTreatmentDecision` accepts optional `treatmentCostCentsPerAcre`/`efficacy`, but **none** of its three production callers passes them; settlement (`pestSettlementEconomics`, `weedCompletionCharges`) reads `PestProfile` fields directly. A caller-forged efficacy/cost is therefore **not** a live vector in the current tree. [source-verified]
- Caller `growthStageAtApplication` is refused unless it matches `field.cropStand.stage` (`registry-work-orders.ts:1999–2020`), so it cannot waive the stage window. [source-verified]

Finding WH-02 detail (affordability gate) is in `findings-and-fixes.md`.
