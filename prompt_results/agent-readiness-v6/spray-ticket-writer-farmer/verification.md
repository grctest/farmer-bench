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
