# Findings and fixes — spray-ticket writer farmer (v6)

Severity-ranked, re-derived against current source only. No runtime probe was run; every finding is **source-verified, runtime not re-probed** (reference figures are **committed-artifact**). Prior v3/v4 IDs were used only as leads. Several v4 items are visibly closed in current source and are not re-listed as open.

## Status summary

| ID | Severity | Stage | Status | One-line change |
|---|---|---|---|---|
| S-01 | High | 2/3 | still-open | Three ticket helpers have no live caller. |
| S-02 | High | 6 | still-open | Applicator skill absent from spray efficacy. |
| S-06 | High | 7 | not verifiable | No ticket profit lever; seed 1 negative. |
| S-03 | Medium | 4 | still-open | Ticket buffer not used in drift geometry. |
| S-04 | Medium | 1 | still-open | No consolidated ticket brief in observation. |
| S-05 | Medium | 5 | still-open | No mid-execution stop action. |

## Severity-ranked table

| ID | Sev | Stage | Grounded finding | Current source path / symbol | Proposed fix | Positive regression (proposed) | Negative regression (proposed) | Plan |
|---|---|---|---|---|---|---|---|---|
| S-01 | High | 2/3 | `applySprayTicketDriftTerm`, `sprayTicketReworkHours`, `sprayTicketsForAudit` are single-file/dead; grade changes odds only. | `src/farmbench/engine/spray-ticket-terms.ts#applySprayTicketDriftTerm` (`:167`), `#sprayTicketReworkHours` (`:201`), `#sprayTicketsForAudit` (`:331`) | Call `applySprayTicketDriftTerm` with real base complaint probability at settlement, post `sprayTicketReworkHours` for vague tickets, and pass `sprayTicketsForAudit` into `compileInspectionPacket`. | Vague ticket posts a rework debit and appears in the audit packet. | Complete ticket posts no rework and passes inspection. | — |
| S-02 | High | 6 | `workerSkillFactor` is not read by spray completion. | `src/farmbench/engine/workforce.ts#workerSkillFactor` (`:534`), `src/farmbench/engine/crop-interventions.ts#sprayCoverageEfficacy` (`:188`) | Feed `workerSkillFactor(state, order.operatorId)` into `sprayCoverageEfficacy` inputs at `crop-operations.ts:629` and publish the factor in the completion result. | High-skill applicator yields higher efficacy/outcome. | Low-skill applicator yields lower efficacy without a validation error. | — |
| S-06 | High | 7 | No ticket profit lever; seed 1 reference negative. | `docs/reference/scripted-year-baseline.json`, `src/farmbench/engine/scoring.ts#scoreFarmRun` | After S-01/S-03 land, add a fixed-seed ticket-lever counterfactual; keep higher floor calibration external. | Complete-ticket run has higher NAV than vague under fixed seed. | Breached pass has a posted rebook debit in the same seed. | — |
| S-03 | Medium | 4 | Drift geometry uses label buffer, not ticket buffer. | `src/farmbench/engine/crop-operations.ts` (`:588`), `src/farmbench/engine/crop-interventions.ts` (`:240`) | Use `effectData.bufferM ?? label.bufferM ?? 0` at both sites. | A wider ticket buffer increases setback and shifts deposition target. | A blank ticket falls back to the label buffer. | — |
| S-04 | Medium | 1 | No ticket brief in observation or tools. | `src/farmbench/engine/observe.ts#buildObservation` | Add `sprayTicketInputs` to observation and a `get_spray_ticket_brief` read composing field/weather/neighbour/label inputs and completeness. | Agent reads one brief with next enabling tool. | Invalid product yields `UNKNOWN_ID`, not a fabricated brief. | — |
| S-05 | Medium | 5 | Stop breach priced at completion only. | `src/farmbench/engine/spray-ticket-terms.ts#priceSprayStopBreach` (`:266`), `src/farmbench/engine/crop-operations.ts` (`:765`) | Add a public stop/rebook action or a pre-activation cutoff check that refuses booking when the stop rule is already breached. | A wind breach before activation refuses with `SPRAY_STOP_BREACH`. | A clear-weather booking activates and completes without a breach debit. | — |

## Note on closed v4 findings

Visibly fixed in current source and not open here: full ticket schema keys (`input-schema-fallbacks.ts`), stop-breach pricing and `get_spray_stop_status` (`observability.ts:1327`, `crop-operations.ts:765`), fractional-rate integer rounding (`crop-operations.ts:474`), `plantBackKnown` guard and standard legal mirror (`work-order-label-checks.ts:330`, `registry-work-orders.ts:1103`), and binding/violation settlement.
