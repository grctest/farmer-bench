# Prompt: The spray-ticket writer farmer

Re-derived audit of `prompts/scenario-prompts/85-spray-ticket-writer-farmer.md` on 2026-12-29 from the current `src/` and `lat.md/` tree, remediated 2026-12-31.

The lens is one narrow slice: **a ticket perfectionist whose edge is documentation** — writing complete spray tickets (map ref, buffer, stop rule, rate card, confirmed read-back) so drift terms and stop-rule breaches price correctly and applicators execute exactly, over a full 365-day season through the public tool surface. Pest strategy, label legality (the label lawyer's lens), sprayer cleaning and marketing are out of scope except where a ticket decision directly changes them.

## Verdict

**Implemented and verified** — every finding ST-01..ST-14 is closed at its root cause with a regression test; no finding is left open or partially implemented.

- **Technical support: Fully functional.** The default (zoned) spray path now settles the whole ticket once per order through `applyZonedSprayFieldSettlement` (chemical ledger debit, standing multiplier, drift multiplier, stop-breach pricing, sprayer residue), the wording grade drives the drift term, an incomplete ticket can be refused at booking (`INCOMPLETE_TICKET`) via `ticketPolicy: 'strict'` or the `requireSprayTicketComplete` run knob, the caller `bufferM` is reconciled with the label setback and a published ceiling, the audit lift is live on `compile_audit_packet`, `get_spray_stop_status` reads a booked order's own cutoff, applicator skill reaches spray deposit, and a stop breach records exactly one violation kind.
- **Economic result: Verified on the settlement ledger, not on a 365-day dispatcher run.** No fixed-seed 365-day dispatcher probe was executed in this remediation; every ledger path the persona depends on (chemical debit, 3,000 c stop-breach rebook, vague-ticket rework charge, drift complaint standing at −12×magnitude, 400 c/point NAV conduct adjustment) is unit-exercised in the regression suite below.

## Evidence parameters

| Parameter | Value |
|---|---|
| Seed | no 365-day dispatcher probe; regression suite uses fixed seeds (`spray-ticket-v6`, `fixed`, `t10-ticket`) |
| Ruleset | `realism_v1` (default from `src/farmbench/engine/run-config.ts#resolveRunConfig`; `SPATIAL_DEFAULTS` sets `zonesEnabled: true`) |
| Opening scenario | canonical opening (`src/farmbench/engine/scenario.ts#buildStartingState`); every opening field carries two realism zones + gridRef |
| Horizon | 365 days (four-phase clock, 1,460 ticks); no 365-day run executed |

## Stage outcomes (post-remediation, 2026-12-31)

| Stage | Outcome | Evidence |
|---|---|---|
| 1. Orientation | Fully functional | `get_field_status`, `get_spray_stop_status`, `get_drift_risk`, `get_observation`, `scout_field` all exposed and read persisted state |
| 2. Opening a ticket | Fully functional | every advertised ticket arg is in the provider schema and parsed with aliases; `ticketPolicy` is in the schema (ST-12); incomplete tickets are gated by `ticketPolicy: 'strict'` or the `requireSprayTicketComplete` run knob (ST-03) |
| 3. Instruction quality | Fully functional | `instructionText` drives the drift term at settlement (ST-02); a vague ticket books a seeded rework charge (ST-11); audit lift is live on `compile_audit_packet` (ST-05) |
| 4. Drift terms | Fully functional | geometry → deposition → complaint → standing is live on the zoned default path (ST-01); caller `bufferM` is reconciled (ST-04); one tolerance authority (ST-06); one weather authority (ST-10) |
| 5. Stop breaches | Fully functional | stop status reads a booked order's cutoff (ST-08); the scheduler pauses on a breached cutoff for every spray order (ST-07); one breach records one violation kind (ST-13) |
| 6. Execution | Fully functional | activation/qualification/machine gates live; zoned completion settles the ticket at field level (ST-01); applicator skill reaches spray deposit (ST-09) |
| 7. Profit | Verified at the settlement ledger | unit-exercised ledger posts for chemical, stop-breach rebook, vague-ticket rework and drift standing; no seeded 365-day dispatcher run |

## Severity summary

| ID | Severity | Finding | Status |
|---|---|---|---|
| ST-01 | Critical | Zoned-field (default) spray completion bypasses `applySprayWorkOrder` | Implemented and verified |
| ST-02 | High | `instructionText` wording grade is stored but never consumed by spray settlement | Implemented and verified |
| ST-03 | High | Blank/partial/complete tickets all book and run; booking never gates on ticket completeness | Implemented and verified |
| ST-04 | High | Caller `bufferM` is uncapped and drives the drift geometry | Implemented and verified |
| ST-05 | High | Audit lift (`sprayTicketsForAudit`/`sprayTicketAuditLift`) has no production caller | Implemented and verified |
| ST-06 | Medium | Two drift tolerances: 0.35 vs 0.25 | Implemented and verified |
| ST-07 | Medium | Stop-rule mid-run pause requires the strict ticket flag | Implemented and verified |
| ST-08 | Medium | `get_spray_stop_status` never reads a booked order's stop rule | Implemented and verified |
| ST-09 | Medium | Applicator skill does not affect spray execution | Implemented and verified |
| ST-10 | Medium | `spray_field` drift gate uses regional weather | Implemented and verified |
| ST-11 | Low | `sprayTicketReworkHours` has no production caller | Implemented and verified |
| ST-12 | Low | `ticketPolicy` is not in the provider schema | Implemented and verified |
| ST-13 | Low | One stop breach records two violation kinds | Implemented and verified |
| ST-14 | Low | A ticket `bufferM` also feeds the `distanceToSensitiveM` fallback | Implemented and verified |

See [findings-and-fixes.md](findings-and-fixes.md#implementation-status) for the per-finding remediation record.

## Pre-remediation snapshot (2026-12-29 audit, preserved)

> The verdict, stage table and severity table below are the original audit as written before remediation. They are kept verbatim as evidence and are **not** the current state.

### Pre-remediation verdict

**Partially functional** — the ticket schema, parser, grading and drift/stop pricing exist and are reachable, but the ticket terms are **not reached on the shipped default spray settlement path** (zoned fields) and the wording grade has no live consumer.

- **Technical support: Partially functional.** `spray_field` accepts and persists every precision field (with aliases) and `get_spray_stop_status` / `get_drift_risk` expose stop and drift context before booking. However, on every shipped opening all fields carry management zones, and the scheduler routes whole-field spray completion through `applyZoneDECommit` per zone, skipping `applySprayWorkOrder`. That bypasses the ticket drift multiplier, drift complaints, stop-breach pricing, stop-breach violation, expiry-stock violation and the chemical ledger debit. Even on the unzoned path the wording grade (`instructionText`) never reaches settlement, an uncapped caller `bufferM` can zero drift complaints, and the audit lift/rework helpers have no production caller.
- **Economic result: Not verifiable.** No fixed-seed 365-day dispatcher run was executed (no operator authorization for a probe). The ledger paths that do exist are source-verified (chemical cost on the unzoned path, 3,000 c stop-breach rebook, drift complaint standing at −12×magnitude, 400 c/point NAV conduct adjustment); whether this persona earns a profit over a real year is not probed. Generic reference profitability does not establish this persona.

### Pre-remediation stage outcomes

| Stage | Outcome | Evidence |
|---|---|---|
| 1. Orientation | Fully functional (source) | `get_field_status`, `get_spray_stop_status`, `get_drift_risk`, `get_observation`, `scout_field` all exposed and read persisted state |
| 2. Opening a ticket | Partially functional | every advertised ticket arg is in the provider schema and parsed with aliases; blank vs complete never changes bookability, and `ticketPolicy` is not in the schema |
| 3. Instruction quality | Not functional (consumption) | `instructionText` is graded and stored, but no settlement, verification or price consumer reads it; audit-lift call site passes no tickets |
| 4. Drift terms | Partially functional | drift geometry + complaint chain are live on the unzoned settlement path; bypassed on zoned fields (ST-01); uncapped caller `bufferM` (ST-04); two tolerances (ST-06) |
| 5. Stop breaches | Partially functional | stop status is exposed and breach pricing exists; mid-run pause requires strict ticket mode; breach is otherwise only discovered at completion; bypassed on zoned fields |
| 6. Execution | Partially functional | activation/qualification/machine gates live; zoned compliance drops setup, scouting and ledger settlement (ST-01); skill does not drive spray (ST-09) |
| 7. Profit | Not verifiable | no seeded 365-day run; ledger/NAV posting code source-verified on the unzoned path only |

### Pre-remediation severity summary

| ID | Severity | Finding |
|---|---|---|
| ST-01 | Critical | Zoned-field (default) spray completion bypasses `applySprayWorkOrder`: ticket terms, stop breach, drift complaints and the chemical ledger debit all skipped |
| ST-02 | High | `instructionText` wording grade is stored but never consumed by spray settlement |
| ST-03 | High | Blank/partial/complete tickets all book and run; booking never gates on ticket completeness (T-01 still open) |
| ST-04 | High | Caller `bufferM` is uncapped and drives the drift geometry — a huge value zeroes every complaint |
| ST-05 | High | Audit lift (`sprayTicketsForAudit`/`sprayTicketAuditLift`) has no production caller; packet always publishes zero |
| ST-06 | Medium | Two drift tolerances: 0.35 in `spray_field`/observation vs 0.25 in `get_drift_risk` |
| ST-07 | Medium | Stop-rule mid-run pause requires the strict ticket flag; default run only discovers a breach at completion |
| ST-08 | Medium | `get_spray_stop_status` never reads a booked order's stop rule; agent must re-derive it |
| ST-09 | Medium | Applicator skill does not affect spray execution (`workerSkillFactor` has harvest/livestock callers only) |
| ST-10 | Medium | `spray_field` drift gate uses regional weather; label checks and settlement use field weather |
| ST-11 | Low | `applySprayTicketDriftTerm`, `sprayTicketReworkHours`, `sprayTicketsForAudit` have no production caller |
| ST-12 | Low | `ticketPolicy`/`ticket_policy` are absent from the provider schema; strict ticket gating only reachable via `strict` |
| ST-13 | Low | One stop breach records two violation kinds (`spray_drift` at completion + `spray_stop_breach` at Night) |
| ST-14 | Low | A ticket `bufferM` also feeds the legal `distanceToSensitiveM` fallback when no neighbour exists |

## Report contents

- [verification.md](verification.md) — evidence classes, anchor table, method
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes and regression scenarios
- [01-orientation.md](01-orientation.md)
- [02-ticket-writing.md](02-ticket-writing.md)
- [03-instruction-quality.md](03-instruction-quality.md)
- [04-drift-terms.md](04-drift-terms.md)
- [05-stop-breaches.md](05-stop-breaches.md)
- [06-execution.md](06-execution.md)
- [07-profit.md](07-profit.md)

## Method

- Read-only audit. `src/`, tests, catalogs, config and `lat.md/` were not modified; `prior/` and `probes/` do not exist and were not created.
- Evidence classes: `source-verified` (file/symbol inspected in the current tree), `source-derived` (arithmetic/logic implication of current source), `historical` (prior-audit lead re-checked against source). No `runtime-probed` claims were made.
- Every cited `src/...ts#symbol` was resolved in the current tree and its callers searched across `src/`.
- Source-derived claims prove static behaviour only; they do not prove dispatcher success.
- Prior lead T-01 (blank/vague tickets book and run identically) was re-checked and remains open in its gating form; prior findings on wording consumption are re-confirmed with current call sites.

### Remediation method (2026-12-31)

- Fixed each finding at the engine/handler/schema/wiring root cause, then added regression coverage in `tests/unit/agent-readiness-v6-spray-ticket-writer-farmer.test.ts` plus contract updates in `tests/unit/engine/chunk-t10-ticket.test.ts` and `tests/unit/w4-workorders.test.ts`.
- Verification was narrow only: targeted `bun test` files, `bunx biome check` on the touched files, and `bun run lat-coverage` after editing `lat.md/compliance-trade.md`.
- The pre-remediation narrative above is preserved verbatim; the per-finding record with files, symbols and evidence is in [findings-and-fixes.md](findings-and-fixes.md#implementation-status).
- `docs/reference/tools/field-work-15.json` (and sibling generated tool references) embed tool descriptions; the `spray_field` description gained a `ticketPolicy` sentence, so those generated references are stale and were not regenerated.
