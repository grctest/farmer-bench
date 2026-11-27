# Stage 9 — Interaction with fields, herds, machines and staff

**Stage verdict: Partially functional.** Verification is read-mostly with respect to production: the completed verify work order is a no-op in crop completion, no new production work order or labour capacity is bound by the check itself, and bin-probe/spay-card/feed-audit effects act on existing inventory, neighbour and log state. But bin-probe moisture and feed-audit ration counts come from the caller, not the actual stored grain or ration records, and the skill gate reads a caller-chosen staff member rather than the worker who performed the inspected work. Runtime was not re-probed.

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | Single tool (source-verified). |
| Reachable | Pass | Requires a real prior work order/field/machine/operator (source-verified). |
| Executed | Pass | Handler runs and applies bounded cross-domain effects (source-verified). |
| Effective | Partial | Reads persisted effect data, inventory and neighbours; moisture/ration/skill are caller inputs (source-verified). |
| Observable+recoverable | Pass | Cross-domain changes reported in result/notice (source-verified). |
| Settled+durable | Partial | NAV credit not cash (stage 10) (source-verified). |
| Repeatable+economical | Pass | Bounded effects, no crop/livestock mutation (source-verified). |

## Evidence matrix

| Claim | Evidence class | Exact source symbol (file:line) | Result |
|---|---|---|---|
| Verify work order cannot mutate crop state | source-verified | `src/farmbench/engine/crop-completion.ts:1428-1430` (`verify_field` returns state unchanged) | Pass |
| Verify order bound to the prior order's field | source-verified | `src/farmbench/tools/registry/scheduler.ts:660-685` (`fieldId: prior.fieldId`) | Pass |
| No production work order or labour capacity created by a passing check | source-verified | `scheduler.ts:674-695` creates only the verify order; replant only on stand_count ISSUE at `774-795` | Pass |
| Bin-probe docks real inventory lot value | source-verified | `scheduler.ts:848-870` (5% per lot matching `cropId`) | Partial |
| Bin-probe moisture gate uses caller reading, not `moisturePct` on the lot | source-verified | `scheduler.ts:628-632`, `653-655`; `verification.ts:317-324`; persisted lot field at `src/farmbench/engine/state/storage-state.ts:40` | Partial |
| Feed-audit counts caller numbers, not `rationSpecs` | source-verified | `verification.ts:259-287`; `src/farmbench/engine/state/types.ts:469` | Partial |
| Spray-card reads actual spray effect data and files neighbour drift record | source-verified | `scheduler.ts:796-819`; `verification.ts:221-257` | Pass |
| Skill gate reads caller-chosen staff member | source-verified | `scheduler.ts:582-607`, `637` | Partial |
| Zone scoping is read-only validation | source-verified | `scheduler.ts:533-549` | Pass |
| Operator fatigue/wages charged to chosen staff | source-verified | `scheduler.ts:718-741` | Pass |

## Full operational trace

- **Public tool/action + exact schema.** `verify_field` with `workOrderId`, `zoneId`, `machineId`, `operatorId`, readings keys (stage 1). No argument for a persisted moisture or ration record id (source-verified).
- **Registration / availability predicate.** As stage 1; no domain prerequisite, so verification is available without a herd or a field enterprise beyond the referenced work order.
- **Handler.** `scheduler.ts:520-948`; cross-domain effects at `753-900`; persistence at `901-921`.
- **Engine mutation.** Inventory dock (`848-870`), neighbour standing/complaints (`805-818`), ledger costs (`823-839`, `874-898`), wages/fatigue (`718-741`), operations-log auto records (`920` via `operations-log.ts:136-141`), verification outcome (`921`). No direct crop or livestock state mutation (crop completion no-op at `crop-completion.ts:1428-1430`).
- **Scheduler/Night caller.** Verify order completes synchronously; replant follow-up uses the normal activation/scheduler path. No Night system reads verification state.
- **Persisted state + invariants.** Verify effect invariants (`invariants.ts:478-491`, `invariants-foundation.ts:803`); inventory value stays >0 because dock is `Math.max(1, ...)` capped at value (`scheduler.ts:856-865`). No invariant binds readings to persisted lot/ration truth.
- **Observation/alert.** Result fields `spoilageDockedCents`, `downstreamCode`, `reasons` (`scheduler.ts:937-943`); ISSUE notice (`904-917`).
- **Ledger/NAV settlement.** Ration/recalibration/missing-record costs post to ledger and resync cash (`scheduler.ts:823-839,874-898`; `scheduler-verification.ts:38-46`); inventory dock changes book inventory value directly, not through a ledger posting; standing delta feeds NAV via `scoring.ts:366-377`.
- **Exact source symbols.** `scheduler.ts#verify_field.invoke` (520), `#bin_probe branch` (848), `#spray_card branch` (796), `#feed_audit branch` (820), `#pay` (718); `crop-completion.ts` verify no-op (1428); `verification.ts#evaluateVerificationCheck` (144); `operations-log.ts#withAutoRecordedWorkOrders` (136); `storage-state.ts#InventoryLotState.moisturePct` (40); `scoring.ts#environmentalQualityBreakdown` (311).
- **Evidence class.** All **source-verified**. `lat.md/state-seams.md:9-23` and `lat.md/crop-operations.md:19-35` are **committed-artifact**. No **runtime-probed** evidence.

## Findings raised

- **FVI-02 (High)** — bin probe respects a caller-reported moisture, not the stored grain; feed audit counts caller numbers, not ration records.
- **FVI-03 (High)** — staff skill gate uses the inspector, not the work's operator.
- **FVI-12 (Low)** — pass-side standing is neutral, while failed spray-card moves neighbour standing.
