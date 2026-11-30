# Stage 5: stop breaches (spray-ticket writer, v6 re-run)

**Verdict:** Not functional for proactive stop; consequences settle at completion. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Observable pre-breach | `get_spray_stop_status` | `tools/registry/observability.ts:2554-2556` | read-only | source-verified |
| Executed | scheduler carry-over | `engine/scheduler/work-orders.ts:186` carries `readonly stopRule?: SprayStopRule` as effect data only | no re-evaluation during advance | source-verified |
| Effective (post) | `priceSprayStopBreach` | `engine/crop-operations.ts:868-880`; `spray-ticket-terms.ts:266-290` | stop cost hours × `SPRAY_STOP_HOURLY_COST_CENTS` + rebook debit | source-verified |
| Effective (new) | `recordSprayStopBreachViolations` | `engine/compliance.ts:785`, live at `:251`; notice code `:773`; dedup by field/day `:786-804` | one inspection violation per field/day | source-verified |

## Trace

The cutoff is observable before booking and again at completion, but the scheduler does not re-check it mid-pass: `stopRule` is effect data (`scheduler/work-orders.ts:186`), and the breach is priced only after acres, chemical and labour are consumed (`crop-operations.ts:846-885`). An agent cannot reliably stop or rebook mid-pass from the public tool surface. Current source **strengthens** the consequence: the completed pass emits `SPRAY_STOP_BREACH` notices that `recordSprayStopBreachViolations` converts into deduplicated inspection violations (`compliance.ts:785`, called at `:251`). That is a larger post-hoc penalty, not a proactive stop capability — T-02 (High) remains open.

Finding link: [T-02](../findings-and-fixes.md#t-02--stop-breach-consequences-are-discovered-at-completion-rather-than-before-execution).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) T-02 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `src/farmbench/engine/application-constraints.ts#DRIFT_RISK_TOLERANCE`.
Changed files: `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/crop-operations.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/tools/registry-work-order-activation.ts`. Historical stage analysis above is retained; no runtime probe was run.
