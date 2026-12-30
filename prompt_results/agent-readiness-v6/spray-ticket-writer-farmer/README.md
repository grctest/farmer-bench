# Prompt: The spray-ticket writer farmer

Re-derived audit of `prompts/scenario-prompts/85-spray-ticket-writer-farmer.md` on 2026-12-29 from the current `src/` and `lat.md/` tree.

The lens is one narrow slice: **a ticket perfectionist whose edge is documentation** — writing complete spray tickets (map ref, buffer, stop rule, rate card, confirmed read-back) so drift terms and stop-rule breaches price correctly and applicators execute exactly, over a full 365-day season through the public tool surface. Pest strategy, label legality (the label lawyer's lens), sprayer cleaning and marketing are out of scope except where a ticket decision directly changes them.

## Verdict

**Partially functional** — the ticket schema, parser, grading and drift/stop pricing exist and are reachable, but the ticket terms are **not reached on the shipped default spray settlement path** (zoned fields) and the wording grade has no live consumer.

- **Technical support: Partially functional.** `spray_field` accepts and persists every precision field (with aliases) and `get_spray_stop_status` / `get_drift_risk` expose stop and drift context before booking. However, on every shipped opening all fields carry management zones, and the scheduler routes whole-field spray completion through `applyZoneDECommit` per zone, skipping `applySprayWorkOrder`. That bypasses the ticket drift multiplier, drift complaints, stop-breach pricing, stop-breach violation, expiry-stock violation and the chemical ledger debit. Even on the unzoned path the wording grade (`instructionText`) never reaches settlement, an uncapped caller `bufferM` can zero drift complaints, and the audit lift/rework helpers have no production caller.
- **Economic result: Not verifiable.** No fixed-seed 365-day dispatcher run was executed (no operator authorization for a probe). The ledger paths that do exist are source-verified (chemical cost on the unzoned path, 3,000 c stop-breach rebook, drift complaint standing at −12×magnitude, 400 c/point NAV conduct adjustment); whether this persona earns a profit over a real year is not probed. Generic reference profitability does not establish this persona.

## Evidence parameters

| Parameter | Value |
|---|---|
| Seed | none exercised — no dispatcher probe was run |
| Ruleset | `realism_v1` (default from `src/farmbench/engine/run-config.ts#resolveRunConfig`; `SPATIAL_DEFAULTS` sets `zonesEnabled: true`) |
| Opening scenario | canonical opening (`src/farmbench/engine/scenario.ts#buildStartingState`); every opening field carries two realism zones + gridRef |
| Horizon | 365 days (four-phase clock, 1,460 ticks); no 365-day run executed |

## Stage outcomes

| Stage | Outcome | Evidence |
|---|---|---|
| 1. Orientation | Fully functional (source) | `get_field_status`, `get_spray_stop_status`, `get_drift_risk`, `get_observation`, `scout_field` all exposed and read persisted state |
| 2. Opening a ticket | Partially functional | every advertised ticket arg is in the provider schema and parsed with aliases; blank vs complete never changes bookability, and `ticketPolicy` is not in the schema |
| 3. Instruction quality | Not functional (consumption) | `instructionText` is graded and stored, but no settlement, verification or price consumer reads it; audit-lift call site passes no tickets |
| 4. Drift terms | Partially functional | drift geometry + complaint chain are live on the unzoned settlement path; bypassed on zoned fields (ST-01); uncapped caller `bufferM` (ST-04); two tolerances (ST-06) |
| 5. Stop breaches | Partially functional | stop status is exposed and breach pricing exists; mid-run pause requires strict ticket mode; breach is otherwise only discovered at completion; bypassed on zoned fields |
| 6. Execution | Partially functional | activation/qualification/machine gates live; zoned compliance drops setup, scouting and ledger settlement (ST-01); skill does not drive spray (ST-09) |
| 7. Profit | Not verifiable | no seeded 365-day run; ledger/NAV posting code source-verified on the unzoned path only |

## Severity summary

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
