# Stage 2: ticket writing (spray-ticket writer, v6 re-run)

**Verdict:** Partially functional. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Exposed | `spray_field action=spray` | `fieldWorkToolEntries` (`tools/registry/field-work.ts`) | phase M/A/E | source-verified |
| Executed | `createSprayWorkOrder` | `tools/registry-work-orders.ts:1525` calls `extractSprayTicketFields` (`:507`); bounds pressure/boom/water `:1527-1549` | inventory reservation from `rate × acres` at `:1567+` | source-verified |
| Recoverable | malformed-ticket rejection | `extractSprayTicketFields` returns error only for malformed values (`spray-ticket-terms.ts:507+`) | state unchanged on error | source-verified |
| Exposed (gap) | completeness gate | **absent** — source comment `// T10 spray ticket (all optional): blank tickets book and run untouched` (`registry-work-orders.ts:1524`) | no `INCOMPLETE_TICKET` code anywhere | source-verified |

## Trace

`invokeTool` → handler → `createSprayWorkOrder` accepts `field_id`/`fieldId`, `product_id`/`productId`, `rate_l_ac`/`rateLPerAcre`, setup fields and `mapRef`/`bufferM`/`stopRule`/`rateCardId`/`readBack` with aliases, validates numeric ranges and tank-mix conflicts, reserves inventory by `rate × acres`, and returns `OK` or a queued order requiring `activate_work_order` with a serviceable machine and `sprayer_applicator`-qualified operator (`scheduler/index.ts#operatorQualifiedForOperation`). `sprayTicketCompleteness` (`spray-ticket-terms.ts:65`) grades the ticket and `sprayTicketDriftMultiplier` prices it at settlement, but **no path refuses a blank or vague ticket**: the persona's strict mode exists only as a `proxyLens` (`runner/lifecycle-drivers-environmental.ts:1639-1648`, **committed-artifact**). Finding T-01 (High) remains open.

Finding link: [T-01](../findings-and-fixes.md#t-01--blank-and-vague-tickets-receive-the-same-booking-path-as-complete-tickets).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) T-01 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `src/farmbench/engine/application-constraints.ts#DRIFT_RISK_TOLERANCE`.
Changed files: `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/crop-operations.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/tools/registry-work-order-activation.ts`. Historical stage analysis above is retained; no runtime probe was run.
