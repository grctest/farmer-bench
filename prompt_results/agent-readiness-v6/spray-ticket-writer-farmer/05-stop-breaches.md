# 85 Stage 5 — Stop breaches

Gate: **Partial**. Strict orders *can* stop before working through; default orders only learn at completion and are priced. Recovery from a strict pause requires cancel/rebook (no ticket-edit tool).

## Evidence matrix

| Element | Finding | Evidence |
|---|---|---|
| Ticket | `stopRule{windKphMax,rainRisk}` parsed/validated (finite, ≥0) | `spray-ticket-terms.ts:437-477` |
| Pre-check (scheduler) | `strictStopRuleBreach` pauses at activation and in-loop **only if** `strictTicketPolicy===true`; message names `resume_work_order` + reschedule/raising cutoff | `scheduler/index.ts:642-675,1013-1027,1326-1346` |
| Policy stamp | `withStrictTicketPolicy` stamps last order when ticketPolicy strict at booking | `registry-work-orders.ts:143-162,1838,2056` |
| Completion pricing | non-strict/worked-through: `priceSprayStopBreach` → `recordViolation('spray_drift')` + `applySprayDriftComplaints` + `SPRAY_STOP_COST_HOURS=2`h rebook debit posted to ledger/cash, notice `NOTICE-SPRAY-STOP-BREACH-<order>` (deduped) | `crop-operations.ts:1147-1214`; `spray-ticket-terms.ts:287-339` |
| Night/compliance | `recordSprayStopBreachViolations` (live caller `sweepComplianceFilings:253`) converts breach notices to one `spray_stop_breach` violation per field-day feeding inspection lottery | `compliance.ts:253,796-830` |
| Observation | breach notice code `SPRAY_STOP_BREACH`; `get_spray_stop_status` (see stage 1 limits) | ibid. |
| Retry | pause/resume tools exist; no tool edits `effectData.stopRule` on a paused order | scheduler pause/resume entries (existence source-verified) |

## Trace notes

- Default (advisory) orders with a stopRule **work through** a breach and pay 2h×`SPRAY_STOP_HOURLY_COST_CENTS` + complaint path — priced, non-destructive, but not preventable pre-pause. Blank tickets have no rule ⇒ never breach (stage 2).
- The pause message says "raise the ticket cutoff then resume_work_order" but there is no public edit; agent must cancel + rebook a new ticket (new order id, new inventory reservation check). Weather for the day is deterministic (`weatherForSprayStop(seed,field,day)`), so resuming same-day strict order re-pauses — correct physics, awkward recovery. → T-08 (Medium).
- Double-posting guard: completion notice deduped by id; Night violation conversion deduped per field-day. Single cash posting path verified in source.
- `strictTicketPolicy` is a module-augmented optional field (`registry-work-orders.ts:108-113`); it rides on the order object through pause/activation in the same state graph. Persistence across snapshot/save-load was **not** re-probed — labelled not-verified, not claimed broken.

All source-verified except persistence note; runtime not re-probed.
