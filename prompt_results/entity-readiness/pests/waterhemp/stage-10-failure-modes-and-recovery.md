# Stage 10 — Failure modes and recovery (`waterhemp`)

**Verdict: partially functional.** Gates: **E** pass, **R** pass, **X** pass, **F** pass, **O** **partial** (insufficient-cash case, **WH-02**), **S** pass, **P** n/a.
Evidence class: **source-verified**; no runtime probe.

## Rejection census

| Failure mode | Rejection / behavior | Evidence class | Exact symbol |
|---|---|---|---|
| Out-of-stage pest | `pestPressureComponents` returns 0 outside `susceptibleStages`; `pestEpidemiologyAdvice.stageSusceptible=false` sets `treat:false` | source-verified | `agronomy.ts:974–984`; `pests.ts#pestTreatmentDecision` (1092–1094); `field-work-advisory.ts:173–181` |
| Insufficient cash for treatment | **No specific rejection**: work order books and the charge posts to cash, which can go negative and is handled by Night lending/overdraft | source-verified | `field-work.ts:382–465`, `registry/scheduler.ts:368–382`, `agronomy-charges.ts:83–107` → **WH-02** |
| Blocked label/PHI window | `LABEL_VIOLATION` with reasons `PHI`, `REI`, `PLANT_BACK`, `BUFFER`, `CROP_UNLABELED`; `WORK_WINDOW_CLOSED`; `PRECONDITION_FAILED/PLANT_BACK_RESIDUE` at planting | source-verified | `registry-work-orders.ts:2204–2252`; `application-constraints.ts#checkApplicationLabel` (519–646); `field-work.ts:343–359` |
| Weather-washed spray | Default policy books with a priced violation + efficacy cut; strict mode hard-blocks with `RAINFAST`/wind/inversion reasons | source-verified | `application-constraints.ts:538–543`; `lat.md/tool-domains.md:45`; `field-work.ts#spray_field.invoke` (403–415 drift hold) |
| Untreated outbreak | `pest_outbreak` active event lowers `pestQualityFloor` by 0.25 and lowers the controlled ceiling to 0.85; alert from scouting | source-verified | `pests.ts#pestQualityFloor` (287–293); `agronomy.ts:1076–1088`, `1702–1706` |
| Caller-forged efficacy | No production caller passes overrides; settlement reads profile fields only | source-verified | census stages 3/5; `pests.ts#pestSettlementEconomics` (820–847) |
| Duplicate treatment | `DUPLICATE_SPRAY` when a completed pass used the same product on the field within 7 days | source-verified | `application-constraints.ts#DUPLICATE_SPRAY` (1138–1140); `field-work.ts:440–459` |
| Below-threshold / no scouting | `ENABLING_TOOL_REQUIRED` tagged `SCOUT_REQUIRED`, or `BELOW_ACTION_THRESHOLD`, both naming `scout_field` | source-verified | `field-work-resistance.ts#sprayThresholdBlock` (118–218) |
| Extreme resistance | `sprayResistanceDecision` blocks at ≥0.9, names `scout_field` | source-verified | `field-work-resistance.ts:24–34` |

## Complete trace

- **Public tool/action and schema**: `spray_field`, `start_work_order`, `activate_work_order`, `scout_field`, `advance_one_day`, `borrow_operating_line`. [source-verified]
- **Registration and availability predicate**: all single, provider-visible, non-placeholder; `borrow_operating_line` is in the finance group. [source-verified]
- **Handler**: refusals return the original `state` (`return {state, code, data}`), so a rejected call is non-destructive; `invokeTool` guards idempotency before handlers (`lat.md/tools.md:21–23`). [source-verified]
- **Engine mutation**: only successful calls mutate state; the 1,800¢/acre charge is deduped by `weed-pass-order:<id>` tag. [source-verified]
- **Scheduler/Night caller**: `activate_work_order` re-checks legal context and capability; Night `agronomy.ts#weedCompletionCharges` settles charges. [source-verified]
- **Persisted state and invariants**: no lot or cash is minted by a rejection; `assertStateInvariants` runs each tick. [source-verified]
- **Observation/alert**: enabling tools and reason codes are on every refusal path above; `lat.md/tool-domains.md:37` registers the emitted codes (`SCOUT_REQUIRED`, `WEED_*`, `DUPLICATE_SPRAY`, etc.). [source-verified]
- **Ledger/NAV settlement**: no posting on rejection; on success the charge is a balanced `crop_protection`/`cash` pair. [source-verified]

## Finding detail — WH-02 (Medium)

Unlike `soil_test`/`install_tile` (`field-work.ts:1232,1450` return `INSUFFICIENT_FUNDS`), a weed/spray booking has no affordability preflight. An agent with 0 cash can create and complete an herbicide pass; the 1,800¢/acre debit pushes cash negative and is only reconciled later by the lending tail (`lat.md/finance-night.md:45–48`). This is agent friction and obscures the economic decision the persona is meant to make. Fix and regression scenarios: `findings-and-fixes.md#WH-02`.

No other stage-10 finding; all other enumerated rejections are specific, non-destructive and have a named recovery tool (source-verified).
