# Verification

## Fixed setup

Seed 42 · current ruleset · opening scenario "standard diversified farm" · horizon 365 days · runtime **not re-probed**.

## What was verified (source-verified)

- Ticket parsing covers all documented fields and aliases and refuses malformed values.
- Blank/vague tickets are not gated by default (`ticketPolicy` advisory).
- The ticket drift multiplier is live at completion (`crop-operations.ts:1163-1198`).
- Stop breach is compared to the same weather read as `get_spray_stop_status` and priced with a rebook debit.
- `sprayTicketReworkHours` has no caller.
- Read-back scoring uses only the `confirmed` boolean.

## What was not verified

- No runtime behavior: no dispatcher probe, `bun test`, check chain, model provider or lat CLI.
- Profitability, NAV or a 365-day terminal state.
- Whether operator skill (`workerSkillFactor`) actually changes spray execution.
- Complete scheduler/Night settlement trace for every spray consequence.

## Search queries used

- `sprayTicketDriftMultiplier|priceSprayStopBreach|sprayTicketReworkHours|scoreSprayTicketInstruction|sprayTicketCompleteness|sprayTicketsForAudit|sprayTicketAuditLift`
- `get_spray_stop_status|spray_stop_status`
- `export function (postWorkOrderCosts|sprayEfficacyForField|communityComplaintsNight|workerSkillFactor|operatorQualifiedForOperation|...)`
- `runScheduler`
- `name: '(pause_work_order|resume_work_order|cancel_work_order|set_labour_reserve|resolve_night_emergency)'`

## Evidence summary

| Class | Count |
| --- | --- |
| source-verified | all findings and stage facts |
| committed-artifact | none used |
| runtime-probed | 0 |
| historical | prior T-01 lead only |

## Limits

Source-only: a defect or impossibility can be proven; runtime success and profitability cannot.

## Enhancement pass

Re-verified against the current tree (source-verified only; runtime not
re-probed):

- `src/farmbench/engine/spray-ticket-terms.ts` in full: completeness
  (`:66-103`), read-back (`:106-108`, `:480-521`), instruction score
  (`:134-161`), drift multiplier (`:169-185`), rework hours (`:222-238`),
  stop breach (`:247-339`), extraction (`:528-571`).
- `src/farmbench/tools/registry-work-orders.ts:100-174` (`strictPolicyFromInput`,
  `withStrictTicketPolicy`) and `:1789-1949` (`createSprayWorkOrder` ticket
  gate); call site `src/farmbench/tools/registry/field-work.ts:349-448`.
- `src/farmbench/engine/crop-operations.ts:1140-1229` (drift multiplier,
  stop pricing, complaint routing, rebook ledger).
- `src/farmbench/engine/crop-interventions.ts:240-390` (spray geometry,
  `applySprayDriftComplaints`, buffer authority).
- `src/farmbench/engine/weather.ts:1580-1616` (`driftDepositionFactor`).
- `src/farmbench/engine/certifications.ts:290-329` (second consumer of
  `bufferM`/`readBack.confirmed`).
- `src/farmbench/engine/scheduler/index.ts:590-700`, `:975-1019`,
  `:1290-1324` (strict stop-rule pause while active and at activation).
- `src/farmbench/engine/agronomy-spray-efficacy.ts` (efficacy read path).
- Design docs read: `lat.md/compliance-trade.md#Application label checks`,
  `#Sprayer hygiene and changeover` (`:37-105`), `lat.md/events-markets.md`
  supply-shock quote context.

What could not be re-verified: runtime behaviour of any dispatcher path,
365-day profitability and NAV. Read/grep queries used:
`sprayTicketReworkHours`, `strictPolicyFromInput|ticketPolicy|strictTicketPolicy`,
`createSprayWorkOrder`, `readBack\.(day|operatorId)|\.readBack`,
`sprayStopBreach|priceSprayStopBreach|weatherForSprayStop`,
`sprayTicketDriftMultiplier|applySprayDriftComplaints|bufferM`.

Evidence-class summary: 5 findings (4 original + 1 new), all source-verified;
0 committed-artifact, 0 runtime-probed, 0 historical.
