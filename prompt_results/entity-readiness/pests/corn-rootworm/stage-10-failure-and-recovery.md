# Stage 10 — Failure modes and recovery

**Verdict: Fully functional (static/source evidence only; runtime behaviour not re-probed).** All enumerated rejections are specific, non-destructive and carry actionable enabling tools. No lot or cash is minted on a rejected path.

## Enumerated failure modes (source-verified)

| Failure | Rejection code / data | Exact source | Recovery |
|---|---|---|---|
| Out-of-stage pest / caller stage | spray booking refuses a `growthStageAtApplication` that does not equal `field.cropStand.stage`: `VALIDATION_ERROR` with `actualStage` | `registry-work-orders.ts#createSprayWorkOrder:1999–2019`; `field-work.ts#sprayField` | Re-book with the state-derived stage; no state change |
| Insufficient cash for treatment | Work-order charge posts once at completion; generic ledger/covenants handle cash shortfall (`postUncoveredObligation`, `covenantsNight`). The spray tool itself checks `windowBlock`, `sprayThresholdBlock`, label/duplicate before reserving inventory | `field-work.ts:385–449`; `agronomy.ts#weedCompletionCharges:776–841`; `finance-night.md` | Borrow via `borrow_operating_line`; queued activation path via `activate_work_order` |
| Blocked label / PHI / REI / buffer | `LABEL_VIOLATION` with per-zone/whole-field `blocks` from `sprayLegalContextWithBuffer`, `checkZoneSprayBlocks`, `checkStandardSprayBlocks`; rate over label → `LABEL_RATE_EXCEEDED` | `registry-work-orders.ts:2204–2252`; `field-work.ts:423–439` | Wait for the state stamp to clear or reduce rate; re-book |
| Weather-washed / drift spray | `PRECONDITION_FAILED` with `code: drift.code`, `risk`, `tolerance`, `enablingTool: 'get_drift_risk'`; work-window closed → `WORK_WINDOW_CLOSED` | `field-work.ts:385–415`; `work-windows.ts#workWindowGate` | Re-scout and re-book inside the window |
| Untreated outbreak / no scouting | `ENABLING_TOOL_REQUIRED` tagged `SCOUT_REQUIRED`, `enablingTool: 'scout_field'`; stale scouting same code with `scoutAgeDays`; below-threshold `BELOW_ACTION_THRESHOLD` | `field-work-resistance.ts#sprayThresholdBlock:165–218` | Run `scout_field`, then retry; history kept (non-destructive) |
| Caller-forged efficacy / cost | No settlement path reads caller `efficacy`/`cost`; `pestSettlementEconomics` and `weedCompletionCharges` use profile cost/efficacy | `pests.ts#pestSettlementEconomics:820`; `agronomy.ts:832–835` | N/A — caller keys cannot reach settlement |
| Duplicate treatment | `duplicateSprayForField` → `DUPLICATE_SPRAY` before any chemical is consumed | `field-work.ts:440–449`; `application-constraints.ts#duplicateSprayForField:1162` | Wait for the label window; no double charge |
| Unknown field / product / zone | `UNKNOWN_FIELD`, `UNKNOWN_ID`, `ZONE_NOT_FOUND`, `NO_CROP` | `field-work.ts:712, 727, 731`; `registry-work-orders.ts:1960–1968` | Supply a valid id; no state change |

## Complete trace

- **Public tool/action + schema.** `spray_field`, `scout_field`, `manage_work_order`/`activate_work_order`, `borrow_operating_line`, `manage_sprayer`. `[S]`
- **Registration / availability.** One entry per name; rejection codes are registered and classified (`lat.md` "result codes" wave, CHANGELOG). `[S]`
- **Handler.** `invokeTool` routes to the handler; `validateToolArgs`/`normalizeToolArgKeys` accept snake/camel aliases without forging economics (`registry.ts`, `registry-types.ts#normalizeToolArgKeys`). `[S]`
- **Engine mutation.** Rejections return the caller's `state` unchanged (`code !== 'OK'` paths above); only successful orders reserve inventory and post charges at completion. `[S]`
- **Scheduler / Night.** Queued orders activate via `activate_work_order` once machine/operator/cash are available; settlement failures on terminal orders are recorded as `settlementFailedReason` + deduped `CROP_SETTLEMENT_FAILED` notice (`finance-night.md:55`). `[S]`
- **Persisted state / invariants.** `assertStateInvariants` runs every day-phase (`tick.ts:109–118`), plus `assertSummaryInvariants`; work-order id/acres/ticks validated at `state/invariants.ts:1403–1443, 1625–1630`. `[S]`
- **Observation / alert.** Each rejection returns `code`, `reason`/`code` detail and `enablingTool` in `data`; batch calls apply independently in order (CHANGELOG). `[S]`
- **Ledger / NAV.** No posting on a rejected path; charges once per order id via `weedCompletionCharges` tags. `[S]`

## Evidence matrix

| Gate | Evidence | Class | Result |
|---|---|---|---|
| Specific rejection codes | `registry-work-orders.ts`, `field-work.ts`, `field-work-resistance.ts` (table above) | S | Pass |
| Non-destructive | handlers return original `state` on `code !== 'OK'` | S | Pass |
| Actionable enabling tool | `enablingTool` in each rejection `data` | S | Pass |
| No minted lot/cash | charge keyed by order id; `harvestToInventory` is the single lot-mint choke point | S | Pass |
| Recovery paths | `activate_work_order`, `scout_field`, `borrow_operating_line`, `manage_sprayer` all registered | S | Pass |
| Runtime confirmation | none | — | Not re-probed |

## Regression scenarios

- **Positive:** a blocked label window rejects with `LABEL_VIOLATION`, cash and work orders unchanged; after the stamp clears the same call succeeds and charges once.
- **Negative:** a duplicate spray returns `DUPLICATE_SPRAY` with no second charge; a forged `treatmentCostCentsPerAcre` argument is ignored by settlement.
