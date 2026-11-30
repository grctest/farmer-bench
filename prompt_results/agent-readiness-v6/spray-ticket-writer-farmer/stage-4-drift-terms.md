# Stage 4: drift terms (spray-ticket writer, v6 re-run)

**Verdict:** Partially functional. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Symbol | Current source | Effect | Evidence |
|---|---|---|---|---|
| Effective | `driftSetbackDistanceM`, `driftDepositionFactor` | `engine/weather.ts` (wind-scaled setback/deposition) | efficacy + complaints via `crop-interventions.ts` | source-verified |
| Effective | `sprayTicketDriftMultiplier`, `applySprayTicketDriftTerm` | `spray-ticket-terms.ts:148,185` | halves/quarters drift odds at `crop-operations.ts:856` | source-verified |
| Reachable | legal buffer | `tools/work-order-label-checks.ts:426-427` uses `legal.distanceToSensitiveM ?? field.distanceToWaterM`; `:459-461` uses caller `legal.bufferM` | state-derived distance but caller-overridable buffer | source-verified |
| Recoverable | read-back | `extractSprayTicketFields` validates `readBack` identity/day | no booking gate | source-verified |

## Trace

Field weather and ticket completeness combine at completion: `crop-operations.ts:856` computes `sprayTicketDriftMultiplier`, `:860-867` reads `weatherForSprayStop`, and `:868-877` calls `priceSprayStopBreach`; when no breach occurs `applySprayDriftComplaints` prices deposition into neighbour complaints. Complete tickets therefore reduce persisted drift exposure. The weakness is T-04 (Medium): the buffer actually used by the legal gate can differ from the buffer written on the ticket — `legal.bufferM` is caller-overridable (`work-order-label-checks.ts:459-461`) while `distanceToSensitiveM` falls back to field geometry (`:426-427`). A "complete" ticket can misstate its own legal buffer.

Finding link: [T-04](../findings-and-fixes.md#t-04--buffer-setup-values-are-caller-supplied-and-only-partially-bounded-at-creation).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) T-04 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `src/farmbench/engine/application-constraints.ts#DRIFT_RISK_TOLERANCE`.
Changed files: `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/crop-operations.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/tools/registry-work-order-activation.ts`. Historical stage analysis above is retained; no runtime probe was run.
