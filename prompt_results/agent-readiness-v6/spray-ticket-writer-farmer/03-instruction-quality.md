# Stage 3 — Instruction quality

**Question:** how are `instructionText`/`instruction` scored, persisted, audited and consumed by spray settlement, and which of ticket completeness vs wording quality actually changes drift odds, rework, efficacy or cost?

**Outcome: Not functional (consumption).** Wording is scored and persisted as an audit flag, but no spray settlement, verification or pricing path reads it. The *completeness* of the ticket (precision fields) does change drift odds in the one settlement path that runs, not the wording. Rework hours are never charged.

## Trace

| Element | Where | Live consumers |
|---|---|---|
| Input read | `registry-work-orders.ts:1285-1293`: `instructionText` then `instruction`, trimmed; length bounded by `FOUNDATION_EFFECT_WHITELISTS.maxInstructionTextLength` | booking only |
| Persist | `createOperationWorkOrder` writes `order.instructionText` + `order.instructionAuditId` (L1347-1356) and appends `instructionAudits` row with `vagueFlag: scoreWorkInstruction(raw).quality === 'vague'` (L1354-1364) | `scheduler/capacity.ts:366-378` (today's vague share scales crew clarity), `observe-alerts.ts:512-514` (receipt id) |
| Checker | `scoreWorkInstruction` → `scoreTaskInstruction({text, targetId:'work-order', kind:'water_round'})` (`task-assignments.ts:410-418`) — non-critical kind, so only word-count/length | — |
| Ticket scorer | `scoreSprayTicketInstruction` (`spray-ticket-terms.ts:132`) → `scoreTaskInstruction({ ..., kind:'spray_guard' })` (critical, so requires a stop rule) | strict booking gate (`registry-work-orders.ts:2182-2201`) and `sprayTicketDriftMultiplier` L167-184 |
| Completeness | `sprayTicketCompleteness` (`spray-ticket-terms.ts:64-95`) over `SPRAY_TICKET_PRECISION_FIELDS` = `mapRef, bufferM, stopRule, rateCardId, readBack` | drift multiplier; strict gate; `sprayTicketsForAudit` (dead, ST-05) |
| Drift multiplier | `sprayTicketDriftMultiplier` (`spray-ticket-terms.ts:167-184`): complete+readBack → 0.5; complete → 0.75; specific wording → 0.75; vague wording → 1.5; else 1 | `applySprayWorkOrderCore` (`crop-operations.ts:1269-1272`) **without** `instructionText` |
| Rework | `sprayTicketReworkHours` (`spray-ticket-terms.ts:220-237`) | **no production caller** (ST-11) |
| Drift term helper | `applySprayTicketDriftTerm` (`spray-ticket-terms.ts:186-218`) | **no production caller** (ST-11) |
| Audit lift | `sprayTicketAuditLift` via `compileInspectionPacket` (`labour-management.ts:438`) | called with no `sprayTickets` (ST-05) |

## What changes what

| Lever | Drift odds | Rework hours | Efficacy | Cost |
|---|---|---|---|---|
| Ticket completeness (all 5 fields + read-back) | 0.5× on the unzoned settlement path | 0 | no | 0 |
| Completeness without read-back | 0.75× | 0 | no | 0 |
| Partial ticket | 1.5× (falls to vague because no `instructionText` is passed) | 0 | no | 0 |
| Blank ticket | 1.5× | 0 | no | 0 |
| Wording quality (`instructionText`) | no effect — not passed to the multiplier | no effect (helper dead) | no effect | no effect |
| Setup fields (`nozzleId`, `pressurePsi`, `boomHeightM`, `waterVolumeLPerAc`) | no | no | yes via `sprayerCoverageFactor` (`application-constraints.ts:1249`) on the unzoned path only | no |
| Stop rule (`windKphMax`, `rainRisk`) | via `applySprayDriftComplaints` on breach | 0 | no | 3,000 c rebook when breached |

## Evidence matrix

| Claim | Class | Anchor |
|---|---|---|
| `instructionText` is persisted on the order and in an audit row | source-verified | `registry-work-orders.ts:1347-1364`; `instructionAudits` type `state/types.ts:566` |
| `instructionText` never reaches settlement | source-verified | `applySprayWorkOrderCore` call at `crop-operations.ts:1269-1272` omits it; `rg "scoreSprayTicketInstruction\|instructionText" src/farmbench/engine/crop-operations.ts` → none |
| Settlement multiplier has only three reachable states (0.5, 0.75, 1.5) | source-derived | `sprayTicketDriftMultiplier` L167-184 with `instructionText` always undefined at settlement → `quality === 'vague'` |
| Vague-ticket rework hours have no consumer | source-verified | `rg sprayTicketReworkHours src/` → only declaration |
| `applySprayTicketDriftTerm` has no consumer | source-verified | `rg applySprayTicketDriftTerm src/` → only declaration |
| Audit lift is always zero | source-verified | `labour.ts:1924` calls `compileInspectionPacket` without `sprayTickets`; `sprayTicketsForAudit` has no `src/` caller |
| Vague wording does reduce crew capacity that day | source-verified | `scheduler/capacity.ts:366-378` (`clarityFactor`) |
| Verification ignores ticket wording | source-verified | `verification.ts:354-390` (`spray_card`) and `:519-545` (`coverage_check`) read setup fields only |

## Verdict detail

- **Ticket completeness** is the only graded lever that reaches a live settlement effect, and only on the unzoned path (ST-01 bypasses it on the shipped zoned opening).
- **Wording quality** is recorded and published but is a stored grade with no spray consumer (ST-02).
- **Rework** is a documented cost that never posts (ST-11).
