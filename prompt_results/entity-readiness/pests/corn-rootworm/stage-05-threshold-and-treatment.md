# Stage 5 — Economic threshold and treatment

**Verdict: Partially functional.** The threshold formula, cost authority, label/PHI/REI/buffer gates and scouting requirement are all live and state-derived. The 2,600¢/acre rootworm treatment is charged, but its efficacy is not applied to persisted crop quality (CRW-03), so the paid treatment is economically inert.

## Complete trace

- **Public tool/action + schema.** `spray_field` (`field-work.ts#fieldWorkToolEntries`, order 15, domain `field_work`, phase `M/A/E`) with declared args `field_id`, `product_id`, `rate_l_ac`, optional `growth_stage_at_application`, setup/ticket keys; `manage_work_order`/`activate_work_order` (`scheduler.ts`) bind resources. `[S]`
- **Registration / availability.** Single registration; `availableToolsForState` filters phase/domain. `spray_field` is not livestock-gated, so a corn agent sees it in morning/afternoon/evening. `[S]`
- **Handler.** `field-work.ts:382–449+`: closed work-window check (`closedWindowBlock`), `sprayDriftDecision` risk hold, `sprayThresholdBlock` (scout freshness / below-threshold / resistance), `LABEL_RATE_EXCEEDED` (rate vs catalog label max), `duplicateSprayForField`, then `createSprayWorkOrder`. `[S]`
- **Engine mutation.** `createSprayWorkOrder` (`registry-work-orders.ts#createSprayWorkOrder:1952+`) validates product category/price unit, positive rate, caller stage must equal `field.cropStand.stage` (2003–2020), sprayer changeover (2026–2035), zone-scope legal cuts (`checkZoneSprayBlocks`) and whole-field legal cuts (`checkStandardSprayBlocks`) → `LABEL_VIOLATION` (2204–2252). Charge is reserved at completion, not forging cost. `[S]`
- **Scheduler / Night.** Completed sprays settle via `agronomy.ts#weedCompletionCharges:776–841`: for `operation === 'spray'` with `effectData.kind === 'spray_field'` and positive rate, `guild = pestGuildForProduct(productId)` → `treatmentProfileForGuild({cropId, guild, stage, settledProfileId})` → `pestTreatmentChargeCents(profile, acres)`. An `insecticide-*` product on corn resolves to `corn_rootworm` → exactly `2,600 × acres` cents. Posting is once per order id via `settleAgronomyCharges` and `withWeedOrderTags` (`agronomy.ts:2213–2226`). `[S]`
- **Persisted state / invariants.** Work order `effectData` (product, rate, stage), `lastProgressTick`, ledger postings keyed by order id. `[S]`
- **Observation / alert.** `pestObservationAlerts` threshold alert names `spray_field` as the enabling tool; `get_crop_protection_label` (`w3-read-tools.ts`) publishes the label table; `fieldDecisionProjection` publishes persisted same-mode resistance. `[S]`
- **Ledger / NAV.** Charge debits `crop_input`/cash via the ledger once per completed order; no caller-supplied cost/efficacy reaches this path (`pestTreatmentDecision`'s optional `treatmentCostCentsPerAcre`/`efficacy` are advisory-only callers). `[S]`
- **Exact source symbols.** `pests.ts#economicThresholdPressure` (1124–1161), `#pestTreatmentDecision` (1065–1121), `#treatmentProfileForGuild` (586–618), `#pestGuildForProduct` (572–578), `#pestTreatmentChargeCents` (295–303); `field-work.ts#sprayThresholdBlock` usage (418); `registry-work-orders.ts#createSprayWorkOrder`. `[S]`

## Threshold verification

`economicThresholdPressure = clamp(cost / (cropValue × maxLoss × efficacy), 0, 1)` — implemented exactly (`pests.ts:1152–1160`). It is live in two places:
1. `wildlife.ts#economicThresholdForSpecies:328` — the vertebrate pressure floor (prompt requirement).
2. `pests.ts#pestTreatmentDecision:1098` — feeding the threshold alert and advisory treatment decision. `[S]`

For rootworm with the fallback alert crop value 100,000¢/acre: threshold = `2600/(100000 × 0.25 × 0.75) = 0.1387`. The alert fires when accumulated scouting pressure ≥ ~0.139 and preventable loss > 2,600¢/acre. `[S]`

## Label / gate verification

- PHI/REI/plant-back/buffer derived from persisted field state via `sprayLegalContextWithBuffer` and `checkStandardSprayBlocks` / `checkZoneSprayBlocks` → `LABEL_VIOLATION`. `[S]`
- Work-window smoke/lightning/trafficability: `closedWindowBlock` → `WORK_WINDOW_CLOSED`. `[S]`
- Drift: `sprayDriftDecision` → `PRECONDITION_FAILED` with `enablingTool: 'get_drift_risk'`. `[S]`
- Duplicate: `application-constraints.ts#duplicateSprayForField` → `DUPLICATE_SPRAY`. `[S]`
- Certification: operator `sprayer_applicator` + `wps_handler` + `spray_hand` specialty enforced at activation (tool description, lines 375). `[S]`
- Caller-forged efficacy/cost: rejected — settlement uses `profile.treatmentEfficacy`/`treatmentCostCentsPerAcre` via `pestTreatmentChargeCents`; caller keys only reach advisory `pestTreatmentDecision`. `[S]`

## Evidence matrix

| Gate | Evidence | Class | Result |
|---|---|---|---|
| Exposed/reachable `spray_field` | `field-work.ts:370–381`; `registry.ts:1054` | S | Pass |
| Executed — gates | `field-work.ts:382–449`; `registry-work-orders.ts:1952–2252` | S | Pass (specific, non-destructive) |
| Effective — cost 2,600¢ charged | `agronomy.ts:832–835`, `treatmentProfileForGuild` | S | Pass |
| Effective — loss reduced | `agronomy.ts#fieldPestQuality:1691–1755` | S | **Fail (CRW-03)** — insect guild never resets quality |
| Caller-forged economics | `pests.ts#pestSettlementEconomics:820` profile-derived | S | Pass |
| Observable threshold | `pests.ts#pestObservationAlerts:784–797` | S | Pass |

## Regression scenarios

- **Positive:** an insecticide spray on a high-pressure corn field lowers persisted `pestQ`/lot loss and pays for itself when preventable loss > 2,600¢/acre.
- **Negative (current):** the same spray is charged 2,600¢/acre but `fieldPestQuality` still uses `recentTargetedSpray = sprayControlRecently(...,'weed') = false`, so quality is unchanged — a silent money drain.
